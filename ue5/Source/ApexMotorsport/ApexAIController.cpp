// APEX Motorsport — AI vezérlő implementáció.
#include "ApexAIController.h"
#include "ApexTrackSpline.h"
#include "ApexVehiclePawn.h"
#include "EngineUtils.h"
#include "Kismet/KismetMathLibrary.h"

AApexAIController::AApexAIController()
{
	// Tick kell a folyamatos spline-követéshez.
	PrimaryActorTick.bCanEverTick = true;
}

void AApexAIController::BeginPlay()
{
	Super::BeginPlay();

	// Ha nincs kézzel beállított spline, megkeressük a pályán lévőt.
	if (!PalyaSpline)
	{
		for (TActorIterator<AApexTrackSpline> It(GetWorld()); It; ++It)
		{
			PalyaSpline = *It;
			break;
		}
	}

	if (!PalyaSpline)
	{
		UE_LOG(LogTemp, Warning, TEXT("APEX AI: nincs pályaspline a szinten, az AI nem tud vezetni!"));
	}
}

void AApexAIController::OnPossess(APawn* InPawn)
{
	Super::OnPossess(InPawn);

	SajatAuto = Cast<AApexVehiclePawn>(InPawn);
	// AI nehézségi hangolás a tananyag módszere alapján: MaxTorque/MaxRPM
	// skálázása az ügyesség szerint (játékosautóra a pawn nem engedi).
	// Megjegyzés: ha a pawn osztálypresetje ezután töltődik újra
	// (BeginPlay), a pawn a hangolást osztályváltáskor is megtartja.
	if (SajatAuto)
	{
		SajatAuto->AlkalmazAIHangolas(Ugyesseg);
	}
	// Rajt előtt kézifékkel tartjuk az autót.
	if (SajatAuto && !bRajtEngedelyezve)
	{
		SajatAuto->SetKezifek(true);
	}
}

void AApexAIController::SetRajtEngedelyezve(bool bEngedelyezve)
{
	bRajtEngedelyezve = bEngedelyezve;
	if (SajatAuto)
	{
		SajatAuto->SetKezifek(!bEngedelyezve);
		if (!bEngedelyezve)
		{
			SajatAuto->SetGaz(0.0f);
			SajatAuto->SetFek(1.0f);
		}
	}
}

void AApexAIController::OnUnPossess()
{
	Super::OnUnPossess();
	SajatAuto = nullptr;
}

void AApexAIController::SetCelbaErt(bool bUjCelbaErt)
{
	bCelbaErt = bUjCelbaErt;
}

float AApexAIController::SzamolLookaheadCm() const
{
	if (!SajatAuto)
	{
		return AlapLookaheadCm;
	}
	const float SebessegCmS = FMath::Abs(SajatAuto->GetSebessegKmh()) / 0.036f;
	return FMath::Clamp(AlapLookaheadCm + SebessegCmS * LookaheadSebessegSzoro,
		AlapLookaheadCm, FMath::Max(MaxLookaheadCm, AlapLookaheadCm));
}

float AApexAIController::FollowTrackSpline(float LookaheadCm, float OldalOffsetCm) const
{
	if (!SajatAuto || !PalyaSpline)
	{
		return 0.0f;
	}
	const FVector AutoPozicio = SajatAuto->GetActorLocation();

	// 1-3) Célpont a tananyag receptje szerint (tangent x lookahead,
	// visszavetítve a spline-ra, APEX oldaloffsettel).
	const FVector CelPont = PalyaSpline->GetLookaheadCelPont(AutoPozicio, LookaheadCm, OldalOffsetCm);

	// 4) Find Look At Rotation: kívánt irány a célpont felé.
	const FRotator CelRotacio = UKismetMathLibrary::FindLookAtRotation(AutoPozicio, CelPont);

	// 5) Delta Rotator: RELATÍV szög. Enélkül az abszolút világirány
	// kerülne a Map Range-be, és az autó körbe-körbe menne (tananyag 15:21).
	const FRotator DeltaRotacio = UKismetMathLibrary::NormalizedDeltaRotator(
		CelRotacio, SajatAuto->GetActorRotation());

	// 6) Map Range Clamped: Yaw -90..90 fok -> kormány -1..1 (tananyag 10:48).
	return FMath::GetMappedRangeValueClamped(
		FVector2D(-90.0f, 90.0f), FVector2D(-1.0f, 1.0f), DeltaRotacio.Yaw);
}

void AApexAIController::Tick(float DeltaSeconds)
{
	Super::Tick(DeltaSeconds);

	if (!SajatAuto)
	{
		return;
	}

	// Ha a spline BeginPlay után került a szintre, másodpercenként újrakeressük.
	if (!PalyaSpline)
	{
		SplineKeresesIdozito -= DeltaSeconds;
		if (SplineKeresesIdozito <= 0.0f)
		{
			SplineKeresesIdozito = 1.0f;
			for (TActorIterator<AApexTrackSpline> It(GetWorld()); It; ++It)
			{
				PalyaSpline = *It;
				break;
			}
		}
		if (!PalyaSpline)
		{
			return;
		}
	}

	// Visszaszámlálás alatt állunk: gáz nélkül, fékkel.
	if (!bRajtEngedelyezve)
	{
		SajatAuto->SetGaz(0.0f);
		SajatAuto->SetFek(1.0f);
		SajatAuto->SetKormany(0.0f);
		return;
	}

	// Tananyag-tesztmód (03:00): állandó gáz + állandó kormány.
	if (!bSplineKovetesAktiv)
	{
		SajatAuto->SetGaz(TesztGaz);
		SajatAuto->SetFek(0.0f);
		SajatAuto->SetKormany(TesztKormany);
		return;
	}

	KovessSpline(DeltaSeconds);
}

float AApexAIController::SzamolCelSebessegKmh(float SplineTavolsagCm, float SebessegKmh) const
{
	// Görbület mérése sebességfüggő előretekintéssel:
	// gyorsabban haladva messzebbre nézünk, hogy időben fékezzünk.
	const float EloreNezesCm = 1500.0f + SebessegKmh * 30.0f;
	// Szakaszonkénti maximum: S-kanyarban az egyszeri iránykülönbség
	// alulbecsülné a görbületet, és az AI későn fékezne.
	const float GorbulesFok = PalyaSpline->GetMaxGorbulesFok(SplineTavolsagCm, EloreNezesCm, 1000.0f);

	// Görbület -> célsebesség: egyenesben végsebesség, szűk kanyarban lassú.
	// Az ügyesség skálázza, mennyire merész az AI a kanyarokban.
	const float MaxSebessegKmh = 340.0f;
	const float MinKanyarSebessegKmh = 55.0f + Ugyesseg * 45.0f;
	const float CelSebesseg = FMath::GetMappedRangeValueClamped(
		FVector2D(0.0f, 70.0f),
		FVector2D(MaxSebessegKmh, MinKanyarSebessegKmh),
		GorbulesFok);
	return CelSebesseg;
}

float AApexAIController::MerjAutoElottunk(float HatoTavolsagCm, AApexVehiclePawn*& TalaltAuto) const
{
	TalaltAuto = nullptr;
	if (!SajatAuto)
	{
		return -1.0f;
	}

	// Raycast az autó elejéből menetirányban. Objektumtípusra keresünk,
	// nem ECC_Pawn csatornára: a Chaos járműmesh ütközési típusa
	// jellemzően Vehicle, csatorna-alapú trace azt nem találná meg.
	const FVector Kezdet = SajatAuto->GetActorLocation()
		+ SajatAuto->GetActorForwardVector() * 250.0f
		+ FVector(0.0f, 0.0f, 50.0f);
	const FVector Vege = Kezdet + SajatAuto->GetActorForwardVector() * HatoTavolsagCm;

	FCollisionQueryParams Parameterek;
	Parameterek.AddIgnoredActor(SajatAuto);
	FCollisionObjectQueryParams ObjektumParameterek;
	ObjektumParameterek.AddObjectTypesToQuery(ECC_Pawn);
	ObjektumParameterek.AddObjectTypesToQuery(ECC_Vehicle);

	FHitResult Talalat;
	if (GetWorld()->LineTraceSingleByObjectType(Talalat, Kezdet, Vege, ObjektumParameterek, Parameterek))
	{
		if (AApexVehiclePawn* Masik = Cast<AApexVehiclePawn>(Talalat.GetActor()))
		{
			TalaltAuto = Masik;
			return Talalat.Distance;
		}
	}
	return -1.0f;
}

float AApexAIController::SzamolElkerulesiOffset() const
{
	if (!SajatAuto)
	{
		return 0.0f;
	}

	// Két ferde raycast balra és jobbra előre: ha fal/autó van közel,
	// az ellenkező irányba toljuk a célpontot.
	const FVector Kozep = SajatAuto->GetActorLocation() + FVector(0.0f, 0.0f, 50.0f);
	const FVector Elore = SajatAuto->GetActorForwardVector();
	const FVector Jobbra = SajatAuto->GetActorRightVector();
	const float HatoTavolsagCm = 1200.0f;

	FCollisionQueryParams Parameterek;
	Parameterek.AddIgnoredActor(SajatAuto);

	// Objektumtípusok: fal/padka (WorldStatic), mozgó akadály és autók.
	// Csak ECC_WorldDynamic csatornával a statikus falakat nem látnánk.
	FCollisionObjectQueryParams ObjektumParameterek;
	ObjektumParameterek.AddObjectTypesToQuery(ECC_WorldStatic);
	ObjektumParameterek.AddObjectTypesToQuery(ECC_WorldDynamic);
	ObjektumParameterek.AddObjectTypesToQuery(ECC_Pawn);
	ObjektumParameterek.AddObjectTypesToQuery(ECC_Vehicle);

	FHitResult BalTalalat, JobbTalalat;
	const bool bBalAkadaly = GetWorld()->LineTraceSingleByObjectType(
		BalTalalat, Kozep, Kozep + (Elore - Jobbra * 0.5f).GetSafeNormal() * HatoTavolsagCm,
		ObjektumParameterek, Parameterek);
	const bool bJobbAkadaly = GetWorld()->LineTraceSingleByObjectType(
		JobbTalalat, Kozep, Kozep + (Elore + Jobbra * 0.5f).GetSafeNormal() * HatoTavolsagCm,
		ObjektumParameterek, Parameterek);

	// Csak közeli akadályra reagálunk, az erősség a közelséggel nő.
	float Korrekcio = 0.0f;
	if (bBalAkadaly && BalTalalat.Distance < 700.0f)
	{
		Korrekcio += (700.0f - BalTalalat.Distance) * 0.6f; // bal akadály -> jobbra
	}
	if (bJobbAkadaly && JobbTalalat.Distance < 700.0f)
	{
		Korrekcio -= (700.0f - JobbTalalat.Distance) * 0.6f; // jobb akadály -> balra
	}
	return Korrekcio;
}

void AApexAIController::KovessSpline(float DeltaSeconds)
{
	const FVector AutoPozicio = SajatAuto->GetActorLocation();
	const float SebessegKmh = SajatAuto->GetSebessegKmh();

	// 1) Legközelebbi spline-pont és spline menti távolság (görbülethez).
	const float SplineTavolsagCm = PalyaSpline->GetSplineTavolsagPoziciohoz(AutoPozicio);

	// 2) Sebességfüggő lookahead: alap 500 cm (tananyag), plafon 3500 cm.
	const float LookaheadCm = SzamolLookaheadCm();

	// --- Előzés és elkerülés: cél offset meghatározása ---
	CelOffsetCm = RacingLineOffsetCm;

	AApexVehiclePawn* ElottunkAuto = nullptr;
	const float TavolsagElottunkCm = MerjAutoElottunk(2500.0f, ElottunkAuto);
	bool bElozesAktiv = false;

	if (ElozesIdoHatravan > 0.0f)
	{
		ElozesIdoHatravan -= DeltaSeconds;
		bElozesAktiv = true;
	}

	if (bElozesEngedelyezett && ElottunkAuto && TavolsagElottunkCm > 0.0f)
	{
		// Ha gyorsabbak vagyunk az előttünk lévőnél, sávot váltunk előzéshez.
		const float SebessegKulonbsegKmh = SebessegKmh - ElottunkAuto->GetSebessegKmh();
		if (SebessegKulonbsegKmh > 5.0f && TavolsagElottunkCm < 1800.0f)
		{
			// Arra az oldalra megyünk, ahol több hely van (offset előjele).
			const float ElozesiOldal = (AktualisOffsetCm >= 0.0f) ? 1.0f : -1.0f;
			CelOffsetCm = ElozesiOldal * PalyaSpline->UtFelSzelessegCm * 0.65f;
			ElozesIdoHatravan = 3.0f;
			bElozesAktiv = true;
		}
	}

	// Ütközéselkerülés felülírja az előzési offsetet, ha akadály van közel.
	const float ElkerulesiOffset = SzamolElkerulesiOffset();
	if (!FMath::IsNearlyZero(ElkerulesiOffset))
	{
		// Az offset az autó közepe: a fél szélesség 80%-ánál tovább tolva
		// az autó széle már lelógna az útról.
		const float MaxOffsetCm = PalyaSpline->UtFelSzelessegCm * 0.8f;
		CelOffsetCm = FMath::Clamp(AktualisOffsetCm + ElkerulesiOffset, -MaxOffsetCm, MaxOffsetCm);
	}

	// Az offset simán tart a cél felé (ne rángasson a kormány).
	AktualisOffsetCm = FMath::FInterpTo(AktualisOffsetCm, CelOffsetCm, DeltaSeconds, 1.5f);

	// 3-6) Kormány a tananyag FollowTrackSpline receptjével:
	// tangent x lookahead -> célpont -> Look At -> Delta Rotator ->
	// Map Range Clamped -90..90 -> -1..1 (lásd FollowTrackSpline).
	const float Kormany = FollowTrackSpline(LookaheadCm, AktualisOffsetCm);
	SajatAuto->SetKormany(Kormany);

	// --- Görbület-alapú gáz/fék ---
	float CelSebessegKmh = SzamolCelSebessegKmh(SplineTavolsagCm, SebessegKmh);
	if (bCelbaErt)
	{
		// Lehűlő kör cél után: nem tartjuk fel a még versenyzőket tempóval,
		// de nem is állunk meg a pályán.
		CelSebessegKmh = FMath::Min(CelSebessegKmh, 120.0f);
	}

	float Gaz = 0.0f;
	float Fek = 0.0f;

	if (SebessegKmh < CelSebessegKmh - 5.0f)
	{
		// Célsebesség alatt: gáz (egyenesben az alap gáz).
		Gaz = AlapGaz;
	}
	else if (SebessegKmh > CelSebessegKmh + 8.0f)
	{
		// Túl gyors a kanyarhoz: fékezés a túllépés arányában.
		Fek = FMath::Clamp((SebessegKmh - CelSebessegKmh) / 60.0f, 0.15f, 1.0f);
	}
	else
	{
		// Célsebesség közelében: finom gáz a sebesség tartásához.
		Gaz = 0.35f;
	}

	// Követési távolság: ha autó van közvetlenül előttünk és nem előzünk,
	// nem megyünk bele — gáz elvétel, szükség esetén fék.
	if (ElottunkAuto && !bElozesAktiv && TavolsagElottunkCm > 0.0f && TavolsagElottunkCm < 900.0f)
	{
		const float SebessegKulonbsegKmh = SebessegKmh - ElottunkAuto->GetSebessegKmh();
		if (SebessegKulonbsegKmh > 0.0f)
		{
			Gaz = 0.0f;
			if (TavolsagElottunkCm < 500.0f)
			{
				Fek = FMath::Max(Fek, 0.5f);
			}
		}
	}

	// Gázplafon az AI hangolásból (ügyesség 0 = tananyag 0,5 alapgáz,
	// 0,85 alapértelmezés = 0,925, 1,0 = nincs korlát).
	Gaz = FMath::Min(Gaz, SajatAuto->GetAIHangolas().GazPlafon);

	SajatAuto->SetGaz(Gaz);
	SajatAuto->SetFek(Fek);

	// ERS/nitro egyenesben, ha van töltés és gyorsítunk (osztályfüggő:
	// ERS F1/Hypercar, nitro utcai); DRS-t a GameMode engedélyezi.
	SajatAuto->SetERSAktiv(Gaz > 0.8f && FMath::Abs(Kormany) < 0.15f);
	SajatAuto->SetNitroAktiv(Gaz > 0.8f && FMath::Abs(Kormany) < 0.15f);
	if (SajatAuto->bDRSElerheto && Gaz > 0.8f && FMath::Abs(Kormany) < 0.1f)
	{
		SajatAuto->SetDRSAktiv(true);
	}
}
