// APEX Motorsport — verseny GameMode implementáció.
#include "ApexRaceGameMode.h"
#include "ApexAIController.h"
#include "ApexCheckpoint.h"
#include "ApexTrackSpline.h"
#include "ApexVehiclePawn.h"
#include "Components/PrimitiveComponent.h"
#include "EngineUtils.h"

AApexRaceGameMode::AApexRaceGameMode()
{
	// Tick kell a visszaszámláláshoz és a pozíciószámításhoz.
	PrimaryActorTick.bCanEverTick = true;

	// Alapértelmezett pawn és AI vezérlő: Blueprintben felülírható
	// a BP_Car / BP_CarAI változatokra (tananyag: játékosautó duplikálása AI-nak).
	DefaultPawnClass = AApexVehiclePawn::StaticClass();
}

void AApexRaceGameMode::BeginPlay()
{
	Super::BeginPlay();

	FedezdFelPalyat();
	InditsVisszaszamlalast();
}

void AApexRaceGameMode::FedezdFelPalyat()
{
	// 1) Pályaspline megkeresése.
	for (TActorIterator<AApexTrackSpline> It(GetWorld()); It; ++It)
	{
		PalyaSpline = *It;
		break;
	}
	if (!PalyaSpline)
	{
		UE_LOG(LogTemp, Error, TEXT("APEX: nincs pályaspline a szinten, a verseny nem indulhat!"));
	}

	// 2) Checkpointok összegyűjtése és feliratkozás az áthaladási eseményre.
	TArray<AApexCheckpoint*> OsszesCheckpoint;
	for (TActorIterator<AApexCheckpoint> It(GetWorld()); It; ++It)
	{
		AApexCheckpoint* Checkpoint = *It;
		OsszesCheckpoint.Add(Checkpoint);
		Checkpoint->OnJarmuAthaladt.AddDynamic(this, &AApexRaceGameMode::OnCheckpointAthaladas);
		if (Checkpoint->bRajtCelVonal)
		{
			if (RajtCelCheckpoint)
			{
				UE_LOG(LogTemp, Error,
					TEXT("APEX: több rajt/cél checkpoint van a szinten! Csak egy kapun lehet bRajtCelVonal."));
			}
			RajtCelCheckpoint = Checkpoint;
		}
	}
	bCheckpointLancRendben = EllenorizdCheckpointLanc(OsszesCheckpoint);

	// 3) A szinten elhelyezett autók regisztrálása versenyzőként.
	for (TActorIterator<AApexVehiclePawn> It(GetWorld()); It; ++It)
	{
		RegisterRacer(*It);
	}

	// Kezdő pozíciók a rajtrács alapján (visszaszámlálás alatt is látszik a HUD-on).
	FrissitPoziciok();

	UE_LOG(LogTemp, Log, TEXT("APEX verseny: %d versenyző, %d kör, %d checkpoint (lánc %s)."),
		Versenyzok.Num(), OsszesKor, EllenorzottCheckpointSzam,
		bCheckpointLancRendben ? TEXT("rendben") : TEXT("HIBÁS, lásd fent"));
	if (!JatekosAuto)
	{
		UE_LOG(LogTemp, Warning,
			TEXT("APEX: nincs játékosautó (bJatekosAuto / Player Controller)! A HUD üres lesz."));
	}
}

bool AApexRaceGameMode::EllenorizdCheckpointLanc(const TArray<AApexCheckpoint*>& OsszesCheckpoint)
{
	EllenorzottCheckpointSzam = 0;
	if (!RajtCelCheckpoint)
	{
		UE_LOG(LogTemp, Error,
			TEXT("APEX: nincs rajt/cél checkpoint a szinten! Körszámlálás nem működik."));
		return false;
	}

	// A zárt lánc bejárása a rajt/céltól, amíg vissza nem érünk oda.
	TSet<AApexCheckpoint*> Latott;
	TSet<int32> LatottSorszamok;
	bool bRendben = true;
	AApexCheckpoint* Aktualis = RajtCelCheckpoint;
	while (Aktualis && !Latott.Contains(Aktualis))
	{
		Latott.Add(Aktualis);
		if (LatottSorszamok.Contains(Aktualis->Sorszam))
		{
			UE_LOG(LogTemp, Error,
				TEXT("APEX: duplikált checkpoint sorszám: %d! A delta-számítás sorszám alapján dolgozik."),
				Aktualis->Sorszam);
			bRendben = false;
		}
		LatottSorszamok.Add(Aktualis->Sorszam);
		Aktualis = Aktualis->NextMarker.Get();
	}

	if (Aktualis != RajtCelCheckpoint.Get())
	{
		// Üres Next Marker vagy idegen ciklus szakítja meg a láncot.
		UE_LOG(LogTemp, Error,
			TEXT("APEX: a checkpoint-lánc nem záródik vissza a rajt/célra! Üres Next Marker vagy rossz irányú láncolás (mindig az előző kapun állítsd a következőt)."));
		bRendben = false;
	}

	EllenorzottCheckpointSzam = Latott.Num();
	if (Latott.Num() != OsszesCheckpoint.Num())
	{
		UE_LOG(LogTemp, Warning,
			TEXT("APEX: %d checkpoint van a szinten, de csak %d érhető el a láncon (árva kapu)."),
			OsszesCheckpoint.Num(), Latott.Num());
		bRendben = false;
	}
	return bRendben;
}

void AApexRaceGameMode::RegisterRacer(AApexVehiclePawn* Jarmu)
{
	if (!Jarmu || KeresVersenyzot(Jarmu))
	{
		return;
	}

	FApexVersenyzoAllapot Allapot;
	Allapot.Jarmu = Jarmu;
	Allapot.Kor = 1;
	// Az első elvárt kapu a rajt/cél utáni következő (a rajtrácson állva
	// a rajtvonal áthaladása még nem kör).
	Allapot.KovetkezoCheckpoint = RajtCelCheckpoint ? RajtCelCheckpoint->NextMarker.Get() : nullptr;
	Allapot.SzektorIdok.Init(0.0f, 3);
	Allapot.UtolsoKorSzektorIdok.Init(0.0f, 3);

	// Haladás inicializálása előjelesen a rajtvonalhoz képest: a vonal
	// mögött álló autó negatív értéket kap, nem ~pályahossznyit.
	if (PalyaSpline && PalyaSpline->GetPalyaHosszCm() > 0.0f)
	{
		const float PalyaHosszCm = PalyaSpline->GetPalyaHosszCm();
		Allapot.ElozoSplineTavolsagCm =
			PalyaSpline->GetSplineTavolsagPoziciohoz(Jarmu->GetActorLocation());
		const float RelativCm = PalyaSpline->GetRelativTavolsagRajtTol(Jarmu->GetActorLocation());
		Allapot.OsszesHaladasCm = (RelativCm > PalyaHosszCm * 0.5f)
			? RelativCm - PalyaHosszCm
			: RelativCm;
		Allapot.bHaladasInicializalva = true;
		// A vonal előtt elhelyezett autó körórája rajttól indul;
		// a mögötte állóé a vonal átlépésekor (lásd OnCheckpointAthaladas).
		Allapot.bRajtVonalAtlepve = Allapot.OsszesHaladasCm >= 0.0f;
	}
	Versenyzok.Add(Allapot);

	// Játékosautó: jelölés vagy Player Controller alapján.
	if (Jarmu->bJatekosAuto || Jarmu->IsPlayerControlled())
	{
		JatekosAuto = Jarmu;
		Jarmu->bJatekosAuto = true;
	}

	// Reset-kérés fogadása.
	Jarmu->OnResetKeres.AddDynamic(this, &AApexRaceGameMode::OnResetKeres);

	// Későn regisztrált autó visszaszámlálás alatt is rögzítve indul.
	if (VersenyAllapot == EApexRaceState::Visszaszamlalas)
	{
		Jarmu->SetGaz(0.0f);
		Jarmu->SetFek(1.0f);
		Jarmu->SetKezifek(true);
		Jarmu->SetVezetesTiltva(true);
		if (AApexAIController* AI = Cast<AApexAIController>(Jarmu->GetController()))
		{
			AI->SetRajtEngedelyezve(false);
		}
	}
}

void AApexRaceGameMode::SzinkronizaldHaladast(AApexVehiclePawn* Jarmu)
{
	FApexVersenyzoAllapot* Versenyzo = KeresVersenyzot(Jarmu);
	if (!Versenyzo || !Jarmu || !PalyaSpline)
	{
		return;
	}
	// Csak a viszonyítási pontot frissítjük, az összes haladást nem:
	// így a teleport távolsága nem számít bele a pozícióba.
	Versenyzo->ElozoSplineTavolsagCm =
		PalyaSpline->GetSplineTavolsagPoziciohoz(Jarmu->GetActorLocation());
	Versenyzo->bHaladasInicializalva = true;
}

void AApexRaceGameMode::OnResetKeres(AApexVehiclePawn* Jarmu)
{
	ResetJarmuAPalyara(Jarmu);
}

void AApexRaceGameMode::ResetJarmuAPalyara(AApexVehiclePawn* Jarmu)
{
	if (!Jarmu || !PalyaSpline)
	{
		return;
	}
	const float SplineTavolsagCm =
		PalyaSpline->GetSplineTavolsagPoziciohoz(Jarmu->GetActorLocation());
	FVector CelPozicio = PalyaSpline->GetRacingLinePozicio(SplineTavolsagCm, 0.0f);
	CelPozicio.Z += 100.0f;
	const FRotator CelRotacio = PalyaSpline->GetIranyTavolsagnal(SplineTavolsagCm).Rotation();

	Jarmu->SetActorLocationAndRotation(CelPozicio, CelRotacio, false, nullptr,
		ETeleportType::TeleportPhysics);
	if (UPrimitiveComponent* Mesh = Jarmu->GetMesh())
	{
		Mesh->SetPhysicsLinearVelocity(FVector::ZeroVector);
		Mesh->SetPhysicsAngularVelocityInDegrees(FVector::ZeroVector);
	}
	Jarmu->SetGaz(0.0f);
	Jarmu->SetFek(0.0f);
	SzinkronizaldHaladast(Jarmu);
}

void AApexRaceGameMode::InditsVisszaszamlalast()
{
	VersenyAllapot = EApexRaceState::Visszaszamlalas;
	VisszaszamlalasHatravan = VisszaszamlalasMasodperc;
	UtolsoVisszaszamlalasErtek = -1;
	bKoraiRajtNaplozva = false;

	// Minden autó rögzítése a visszaszámlálás idejére (fair rajt).
	for (const FApexVersenyzoAllapot& Versenyzo : Versenyzok)
	{
		if (!Versenyzo.Jarmu)
		{
			continue;
		}
		Versenyzo.Jarmu->SetGaz(0.0f);
		Versenyzo.Jarmu->SetFek(1.0f);
		Versenyzo.Jarmu->SetKezifek(true);
		// Játékos input tiltása is: enélkül a gázpedál a Tickben
		// rögzített értékeket felülírná két frame között.
		Versenyzo.Jarmu->SetVezetesTiltva(true);

		// AI vezérlő értesítése, hogy még ne induljon.
		if (AApexAIController* AI = Cast<AApexAIController>(Versenyzo.Jarmu->GetController()))
		{
			AI->SetRajtEngedelyezve(false);
		}
	}
}

void AApexRaceGameMode::Rajt()
{
	VersenyAllapot = EApexRaceState::Fut;
	VersenyIdo = 0.0f;

	// Autók felszabadítása, körórák indítása.
	for (FApexVersenyzoAllapot& Versenyzo : Versenyzok)
	{
		Versenyzo.KorKezdete = 0.0f;
		Versenyzo.SzektorKezdete = 0.0f;
		if (!Versenyzo.Jarmu)
		{
			continue;
		}
		Versenyzo.Jarmu->SetKezifek(false);
		Versenyzo.Jarmu->SetFek(0.0f);
		Versenyzo.Jarmu->SetVezetesTiltva(false);

		if (AApexAIController* AI = Cast<AApexAIController>(Versenyzo.Jarmu->GetController()))
		{
			AI->SetRajtEngedelyezve(true);
		}
	}

	OnRajt.Broadcast();
	UE_LOG(LogTemp, Log, TEXT("APEX: RAJT!"));
}

void AApexRaceGameMode::Tick(float DeltaSeconds)
{
	Super::Tick(DeltaSeconds);

	if (VersenyAllapot == EApexRaceState::Visszaszamlalas)
	{
		VisszaszamlalasHatravan -= DeltaSeconds;

		// Egész másodpercenként esemény a HUD visszaszámláló widgetnek.
		const int32 EgeszMasodperc = FMath::CeilToInt(VisszaszamlalasHatravan);
		if (EgeszMasodperc != UtolsoVisszaszamlalasErtek && EgeszMasodperc > 0)
		{
			UtolsoVisszaszamlalasErtek = EgeszMasodperc;
			OnVisszaszamlalas.Broadcast(EgeszMasodperc);
		}

		// Autók továbbra is rögzítve.
		for (const FApexVersenyzoAllapot& Versenyzo : Versenyzok)
		{
			if (Versenyzo.Jarmu)
			{
				Versenyzo.Jarmu->SetGaz(0.0f);
				Versenyzo.Jarmu->SetFek(1.0f);
				Versenyzo.Jarmu->SetKezifek(true);
			}
		}

		// Korai rajt jelzése (gázadás tiltás alatt), egyszer naplózva.
		if (JatekosAuto && JatekosAuto->bKoraiGazJelzes && !bKoraiRajtNaplozva)
		{
			bKoraiRajtNaplozva = true;
			UE_LOG(LogTemp, Warning, TEXT("APEX: korai rajt jelzés a játékostól (gáz a visszaszámlálás alatt)!"));
		}

		if (VisszaszamlalasHatravan <= 0.0f)
		{
			Rajt();
		}
		return;
	}

	if (VersenyAllapot == EApexRaceState::Fut)
	{
		VersenyIdo += DeltaSeconds;

		// Pozíció és DRS 0,25 mp-enként (APEX döntés): a spline-lekérdezés
		// autónként drága, frame-enként felesleges. A HUD sebessége ettől
		// még minden frame-ben friss, mert azt közvetlenül az autóból olvassuk.
		PozicioFrissitesIdozito -= DeltaSeconds;
		if (PozicioFrissitesIdozito <= 0.0f)
		{
			PozicioFrissitesIdozito = PozicioFrissitesIdokozMasodperc;
			FrissitPoziciok();
			FrissitDRS();
		}

		// Verseny vége, ha mindenki célba ért.
		bool bMindenkiCelban = Versenyzok.Num() > 0;
		for (const FApexVersenyzoAllapot& Versenyzo : Versenyzok)
		{
			if (!Versenyzo.bCelbaErt)
			{
				bMindenkiCelban = false;
				break;
			}
		}
		if (bMindenkiCelban)
		{
			VersenyAllapot = EApexRaceState::Vege;
			UE_LOG(LogTemp, Log, TEXT("APEX: verseny vége, mindenki célba ért."));
		}
	}
}

void AApexRaceGameMode::FrissitPoziciok()
{
	if (!PalyaSpline)
	{
		return;
	}
	const float PalyaHosszCm = PalyaSpline->GetPalyaHosszCm();

	// Haladás göngyölítése: a spline-távolság változását adjuk hozzá az
	// összes haladáshoz, körhatáron átfordulást kezelve. Így a rajtvonal
	// mögötti autó (spline-távolság ~pályahossz) nem kerül a mezőny élére,
	// és a visszafelé mozgás is helyesen csökkenti a haladást.
	for (FApexVersenyzoAllapot& Versenyzo : Versenyzok)
	{
		if (!Versenyzo.Jarmu || Versenyzo.bCelbaErt)
		{
			continue;
		}
		const float SplineTavolsag = PalyaSpline->GetSplineTavolsagPoziciohoz(
			Versenyzo.Jarmu->GetActorLocation());
		if (!Versenyzo.bHaladasInicializalva)
		{
			Versenyzo.ElozoSplineTavolsagCm = SplineTavolsag;
			Versenyzo.bHaladasInicializalva = true;
			continue;
		}
		float DeltaCm = SplineTavolsag - Versenyzo.ElozoSplineTavolsagCm;
		if (DeltaCm > PalyaHosszCm * 0.5f)
		{
			DeltaCm -= PalyaHosszCm;
		}
		else if (DeltaCm < -PalyaHosszCm * 0.5f)
		{
			DeltaCm += PalyaHosszCm;
		}
		Versenyzo.OsszesHaladasCm += DeltaCm;
		Versenyzo.ElozoSplineTavolsagCm = SplineTavolsag;
	}

	// Pozíció: hány versenyző van előttünk haladásban (célba értek elöl,
	// célidő szerint rendezve).
	for (FApexVersenyzoAllapot& Versenyzo : Versenyzok)
	{
		int32 ElottunkLevo = 0;
		for (const FApexVersenyzoAllapot& Masik : Versenyzok)
		{
			if (&Masik == &Versenyzo)
			{
				continue;
			}
			if (Masik.bCelbaErt && !Versenyzo.bCelbaErt)
			{
				++ElottunkLevo;
			}
			else if (Masik.bCelbaErt && Versenyzo.bCelbaErt && Masik.CelIdo < Versenyzo.CelIdo)
			{
				++ElottunkLevo;
			}
			else if (!Masik.bCelbaErt && !Versenyzo.bCelbaErt
				&& Masik.OsszesHaladasCm > Versenyzo.OsszesHaladasCm)
			{
				++ElottunkLevo;
			}
		}
		Versenyzo.Pozicio = ElottunkLevo + 1;
	}
}

void AApexRaceGameMode::FrissitDRS()
{
	// DRS akkor elérhető, ha az előttünk lévő autó DRSTavolsagCm-en belül van.
	// (Egyszerűsített szabály: zónaellenőrzést a checkpoint DRS-pontja adhat hozzá.)
	for (FApexVersenyzoAllapot& Versenyzo : Versenyzok)
	{
		if (!Versenyzo.Jarmu || Versenyzo.bCelbaErt || Versenyzo.Kor < 2)
		{
			// Első körben nincs DRS (valós F1-szabály).
			if (Versenyzo.Jarmu)
			{
				Versenyzo.Jarmu->SetDRSElerheto(false);
			}
			continue;
		}

		bool bVanAutoKozelElottunk = false;
		for (const FApexVersenyzoAllapot& Masik : Versenyzok)
		{
			if (&Masik == &Versenyzo || Masik.bCelbaErt)
			{
				continue;
			}
			const float KulonbsegCm = Masik.OsszesHaladasCm - Versenyzo.OsszesHaladasCm;
			if (KulonbsegCm > 0.0f && KulonbsegCm <= DRSTavolsagCm)
			{
				bVanAutoKozelElottunk = true;
				break;
			}
		}
		Versenyzo.Jarmu->SetDRSElerheto(bVanAutoKozelElottunk);
	}
}

void AApexRaceGameMode::OnCheckpointAthaladas(AApexCheckpoint* Checkpoint, AApexVehiclePawn* Jarmu)
{
	if (VersenyAllapot != EApexRaceState::Fut || !Checkpoint || !Jarmu)
	{
		return;
	}

	FApexVersenyzoAllapot* Versenyzo = KeresVersenyzot(Jarmu);
	if (!Versenyzo || Versenyzo->bCelbaErt)
	{
		return;
	}

	// Első kör, rajtvonal átlépése a rajtrácsról: ez még nem körzárás,
	// csak a köróra és a szektoróra indulása (különben az első köridő
	// a rajtrács-távolsággal hosszabb lenne a többinél).
	if (Checkpoint->bRajtCelVonal && !Versenyzo->bRajtVonalAtlepve)
	{
		Versenyzo->bRajtVonalAtlepve = true;
		Versenyzo->KorKezdete = VersenyIdo;
		Versenyzo->SzektorKezdete = VersenyIdo;
		Versenyzo->AktualisKorCheckpointIdok.Empty();
		return;
	}

	// Csak a lánc szerint következő kapu számít (levágás/shortcut elleni védelem).
	if (Versenyzo->KovetkezoCheckpoint != Checkpoint)
	{
		return;
	}

	// Delta a legjobb körhöz képest ennél a checkpointnál, és a
	// checkpoint köridejének rögzítése az aktuális körhöz.
	const float KorElteltIdo = VersenyIdo - Versenyzo->KorKezdete;
	if (const float* LegjobbCheckpointIdo = Versenyzo->LegjobbKorCheckpointIdok.Find(Checkpoint->Sorszam))
	{
		Versenyzo->DeltaMasodperc = KorElteltIdo - *LegjobbCheckpointIdo;
	}
	Versenyzo->AktualisKorCheckpointIdok.Add(Checkpoint->Sorszam, KorElteltIdo);

	// Szektor zárása, ha ez a kapu szektorhatár. A rajt/cél kapu
	// jellemzően a 3. szektor vége is: előbb zárjuk a szektort,
	// utána a kört, és a szektoridőket átmentjük az utolsó körhöz.
	if (Checkpoint->SzektorVege >= 1 && Checkpoint->SzektorVege <= 3)
	{
		const int32 SzektorIndex = Checkpoint->SzektorVege - 1;
		if (Versenyzo->SzektorIdok.IsValidIndex(SzektorIndex))
		{
			Versenyzo->SzektorIdok[SzektorIndex] = VersenyIdo - Versenyzo->SzektorKezdete;
		}
		Versenyzo->SzektorKezdete = VersenyIdo;
	}

	// Rajt/cél vonal: kör zárása.
	if (Checkpoint->bRajtCelVonal)
	{
		const float Korido = VersenyIdo - Versenyzo->KorKezdete;
		Versenyzo->UtolsoKorido = Korido;
		Versenyzo->UtolsoKorSzektorIdok = Versenyzo->SzektorIdok;

		const bool bUjLegjobbKor = Versenyzo->LegjobbKorido <= 0.0f || Korido < Versenyzo->LegjobbKorido;
		if (bUjLegjobbKor)
		{
			Versenyzo->LegjobbKorido = Korido;
			// A legjobb kör checkpoint-idejei adják a delta viszonyítását.
			Versenyzo->LegjobbKorCheckpointIdok = Versenyzo->AktualisKorCheckpointIdok;
		}
		OnKorTeljesitve.Broadcast(Jarmu, Korido);

		UE_LOG(LogTemp, Log, TEXT("APEX: %s körideje %s (kör %d/%d)%s"),
			*Jarmu->VersenyzoNev, *ApexHUD::KoridoSzoveg(Korido), Versenyzo->Kor, OsszesKor,
			bUjLegjobbKor ? TEXT(" - új legjobb kör") : TEXT(""));

		if (Versenyzo->Kor >= OsszesKor)
		{
			// Cél: utolsó kör teljesítve.
			Versenyzo->bCelbaErt = true;
			Versenyzo->CelIdo = VersenyIdo;
			Versenyzo->KovetkezoCheckpoint = nullptr;
			// AI lehűlő körre vált, játékos tovább vezethet.
			if (AApexAIController* AI = Cast<AApexAIController>(Jarmu->GetController()))
			{
				AI->SetCelbaErt(true);
			}
			OnCelbaErt.Broadcast(Jarmu);
			FrissitPoziciok();
			UE_LOG(LogTemp, Log, TEXT("APEX: %s célba ért! Idő: %s"),
				*Jarmu->VersenyzoNev, *ApexHUD::KoridoSzoveg(VersenyIdo));
			return;
		}

		++Versenyzo->Kor;
		Versenyzo->KorKezdete = VersenyIdo;
		Versenyzo->SzektorKezdete = VersenyIdo;
		Versenyzo->SzektorIdok.Init(0.0f, 3);
		Versenyzo->AktualisKorCheckpointIdok.Empty();
		Versenyzo->DeltaMasodperc = 0.0f;
	}

	// Lánc léptetése a következő kapura (zárt hurok: rajt/cél után
	// az első checkpoint következik újra).
	Versenyzo->KovetkezoCheckpoint = Checkpoint->NextMarker.Get();
}

FApexVersenyzoAllapot* AApexRaceGameMode::KeresVersenyzot(const AApexVehiclePawn* Jarmu)
{
	for (FApexVersenyzoAllapot& Versenyzo : Versenyzok)
	{
		if (Versenyzo.Jarmu == Jarmu)
		{
			return &Versenyzo;
		}
	}
	return nullptr;
}

const FApexVersenyzoAllapot* AApexRaceGameMode::KeresVersenyzot(const AApexVehiclePawn* Jarmu) const
{
	for (const FApexVersenyzoAllapot& Versenyzo : Versenyzok)
	{
		if (Versenyzo.Jarmu == Jarmu)
		{
			return &Versenyzo;
		}
	}
	return nullptr;
}

int32 AApexRaceGameMode::GetPozicio(const AApexVehiclePawn* Jarmu) const
{
	const FApexVersenyzoAllapot* Versenyzo = KeresVersenyzot(Jarmu);
	return Versenyzo ? Versenyzo->Pozicio : -1;
}

TArray<FApexVersenyzoAllapot> AApexRaceGameMode::GetEredmenyLista() const
{
	TArray<FApexVersenyzoAllapot> Lista = Versenyzok;
	Lista.Sort([](const FApexVersenyzoAllapot& A, const FApexVersenyzoAllapot& B)
	{
		return A.Pozicio < B.Pozicio;
	});
	return Lista;
}

FApexHUDData AApexRaceGameMode::GetJatekosHUDData() const
{
	FApexHUDData HUD;
	HUD.VersenyAllapot = VersenyAllapot;
	HUD.VisszaszamlalasHatravan = FMath::Max(VisszaszamlalasHatravan, 0.0f);
	HUD.OsszesKor = OsszesKor;
	HUD.MezonyLetszam = Versenyzok.Num();

	if (!JatekosAuto)
	{
		return HUD;
	}

	// Autóadatok.
	HUD.SebessegKmh = FMath::Abs(JatekosAuto->GetSebessegKmh());
	HUD.Fokozat = JatekosAuto->GetFokozat();
	HUD.FordulatszamRPM = JatekosAuto->GetFordulatszamRPM();
	HUD.MaxFordulatszamRPM = AApexVehiclePawn::GetOsztalyPreset(JatekosAuto->JarmuOsztaly).MaxRPM;
	HUD.Gazallas = JatekosAuto->GetGazallas();
	HUD.Fekallas = JatekosAuto->GetFekallas();
	HUD.Kormanyallas = JatekosAuto->GetKormanyallas();
	HUD.Gumikopas = JatekosAuto->Gumikopas;
	HUD.UzemanyagSzint = JatekosAuto->UzemanyagSzint;
	HUD.Serules = JatekosAuto->Serules;
	HUD.bDRSAktiv = JatekosAuto->bDRSAktiv;
	HUD.bDRSElerheto = JatekosAuto->bDRSElerheto;
	HUD.ERSToltottseg = JatekosAuto->ERSToltottseg;
	HUD.bERSAktiv = JatekosAuto->bERSAktiv;
	HUD.NitroToltottseg = JatekosAuto->NitroToltottseg;
	HUD.bNitroAktiv = JatekosAuto->bNitroAktiv;
	HUD.bBoxKiallasSzukseges =
		JatekosAuto->Gumikopas > 0.8f || JatekosAuto->UzemanyagSzint < 0.1f || JatekosAuto->Serules > 0.6f;
	HUD.VersenyzoNev = JatekosAuto->VersenyzoNev;
	HUD.PalyaNev = PalyaSpline ? PalyaSpline->PalyaNev : TEXT("");
	HUD.VersenyIdo = VersenyIdo;
	HUD.bKoraiRajt = JatekosAuto->bKoraiGazJelzes;
	HUD.bBoxbaHivas = JatekosAuto->bBoxbaHivas;
	HUD.KameraMod = JatekosAuto->KameraMod;

	// Versenyadatok.
	if (const FApexVersenyzoAllapot* Versenyzo = KeresVersenyzot(JatekosAuto.Get()))
	{
		HUD.Kor = FMath::Min(Versenyzo->Kor, OsszesKor);
		HUD.Pozicio = Versenyzo->Pozicio;
		HUD.LegjobbKorido = Versenyzo->LegjobbKorido;
		HUD.UtolsoKorido = Versenyzo->UtolsoKorido;
		HUD.AktualisKorido = (VersenyAllapot == EApexRaceState::Fut && !Versenyzo->bCelbaErt)
			? VersenyIdo - Versenyzo->KorKezdete
			: 0.0f;

		// Szektor: hány szektoridő van már kitöltve az aktuális körben.
		int32 Szektor = 1;
		for (int32 i = 0; i < Versenyzo->SzektorIdok.Num(); ++i)
		{
			if (Versenyzo->SzektorIdok[i] > 0.0f)
			{
				Szektor = FMath::Min(i + 2, 3);
			}
		}
		HUD.Szektor = Szektor;

		// Delta a legjobb körhöz képest, az utolsó checkpointnál mérve
		// (negatív = gyorsabb, zöld a HUD-on).
		HUD.DeltaMasodperc = Versenyzo->DeltaMasodperc;
		HUD.SzektorIdok = Versenyzo->SzektorIdok;
		HUD.UtolsoKorSzektorIdok = Versenyzo->UtolsoKorSzektorIdok;
		HUD.KovetkezoCheckpointSorszam = Versenyzo->KovetkezoCheckpoint
			? Versenyzo->KovetkezoCheckpoint->Sorszam : -1;
		HUD.bJatekosCelbaErt = Versenyzo->bCelbaErt;
		HUD.CelIdo = Versenyzo->CelIdo;
		if (Versenyzo->bCelbaErt && VersenyAllapot == EApexRaceState::Fut)
		{
			HUD.VersenyAllapot = EApexRaceState::CelbaErt;
		}

		// Különbség a közvetlenül előttünk / mögöttünk lévő autóhoz,
		// spline-haladás alapján (cm; -1 = nincs ilyen autó).
		float LegkozelebbiElotteCm = -1.0f;
		float LegkozelebbiMogotteCm = -1.0f;
		for (const FApexVersenyzoAllapot& Masik : Versenyzok)
		{
			if (&Masik == Versenyzo)
			{
				continue;
			}
			const float KulonbozetCm = Masik.OsszesHaladasCm - Versenyzo->OsszesHaladasCm;
			if (KulonbozetCm > 0.0f
				&& (LegkozelebbiElotteCm < 0.0f || KulonbozetCm < LegkozelebbiElotteCm))
			{
				LegkozelebbiElotteCm = KulonbozetCm;
			}
			else if (KulonbozetCm < 0.0f
				&& (LegkozelebbiMogotteCm < 0.0f || -KulonbozetCm < LegkozelebbiMogotteCm))
			{
				LegkozelebbiMogotteCm = -KulonbozetCm;
			}
		}
		HUD.KulonbozetElotteCm = LegkozelebbiElotteCm;
		HUD.KulonbozetMogotteCm = LegkozelebbiMogotteCm;
	}

	return HUD;
}
