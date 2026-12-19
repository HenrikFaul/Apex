// APEX Motorsport — pályaspline implementáció.
#include "ApexTrackSpline.h"

AApexTrackSpline::AApexTrackSpline()
{
	// A spline nem mozog játék közben, tick sem kell neki.
	PrimaryActorTick.bCanEverTick = false;

	// Spline komponens létrehozása és gyökérkomponenssé tétele.
	Spline = CreateDefaultSubobject<USplineComponent>(TEXT("Spline"));
	RootComponent = Spline;

	// Zárt hurok: az utolsó pont összekötődik az elsővel (körpálya).
	// Tananyag-hiba: ha nem zárt, az AI a spline végén elakad.
	Spline->SetClosedLoop(true);

	// A spline csak szerkesztéskor látszik, játékban nem rajzolódik ki.
	Spline->SetHiddenInGame(true);
}

void AApexTrackSpline::BeginPlay()
{
	Super::BeginPlay();

	// A zárt hurok kötelező (tananyag 16:37: nyitott spline végén az AI
	// falnak megy). Ha az editorban kikapcsolták, futásidőben visszaállítjuk,
	// de jelezzük, mert a pontok sorrendje ilyenkor is gyanús lehet.
	if (!Spline->IsClosedLoop())
	{
		UE_LOG(LogTemp, Warning,
			TEXT("APEX: A(z) %s pályaspline nem volt zárt hurok, futásidőben bezártuk. Ellenőrizd a pontok sorrendjét az editorban!"),
			*PalyaNev);
		Spline->SetClosedLoop(true);
	}

	EllenorizdSpline();
}

bool AApexTrackSpline::EllenorizdSpline() const
{
	bool bRendben = true;
	const int32 PontSzam = Spline->GetNumberOfSplinePoints();
	if (PontSzam < 4)
	{
		// 2-3 pontból matematikailag van hurok, versenypályának kevés:
		// kanyarokban levágja az ívet, az AI falnak mehet.
		UE_LOG(LogTemp, Warning,
			TEXT("APEX: A(z) %s pályaspline-nak csak %d pontja van! Alt+húzással adj hozzá pontokat, kanyarokban sűrűbben."),
			*PalyaNev, PontSzam);
		bRendben = false;
	}
	if (GetPalyaHosszCm() <= KINDA_SMALL_NUMBER)
	{
		UE_LOG(LogTemp, Error,
			TEXT("APEX: A(z) %s pályaspline hossza 0! Pozíció és AI-követés nem működik."),
			*PalyaNev);
		bRendben = false;
	}
	if (RajtTavolsagCm >= GetPalyaHosszCm() && GetPalyaHosszCm() > 0.0f)
	{
		UE_LOG(LogTemp, Warning,
			TEXT("APEX: A(z) %s RajtTavolsagCm értéke (%.0f) nem kisebb a pályahossznál (%.0f)!"),
			*PalyaNev, RajtTavolsagCm, GetPalyaHosszCm());
		bRendben = false;
	}
	return bRendben;
}

float AApexTrackSpline::GetPalyaHosszCm() const
{
	return Spline->GetSplineLength();
}

FVector AApexTrackSpline::GetLegkozelebbiPont(const FVector& VilagPozicio) const
{
	// A spline autóhoz legközelebbi pontja világkoordinátában.
	return Spline->FindLocationClosestToWorldLocation(VilagPozicio, ESplineCoordinateSpace::World);
}

float AApexTrackSpline::GetSplineTavolsagPoziciohoz(const FVector& VilagPozicio) const
{
	// 1) A legközelebbi spline-paraméter (input key) megkeresése.
	const float InputKey = Spline->FindInputKeyClosestToWorldLocation(VilagPozicio);

	// 2) Paraméterből spline menti távolság cm-ben a rajtvonaltól.
	return Spline->GetDistanceAlongSplineAtSplineInputKey(InputKey);
}

float AApexTrackSpline::NormalizaltTavolsag(float TavolsagCm) const
{
	const float Hossz = GetPalyaHosszCm();
	if (Hossz <= KINDA_SMALL_NUMBER)
	{
		return 0.0f;
	}
	// Fmod a zárt hurokra: kör vége után újra 0-ról indul, negatív érték is kezelve.
	float Eredmeny = FMath::Fmod(TavolsagCm, Hossz);
	if (Eredmeny < 0.0f)
	{
		Eredmeny += Hossz;
	}
	return Eredmeny;
}

FVector AApexTrackSpline::GetRacingLinePozicio(float TavolsagCm, float OldalOffsetCm) const
{
	const float Normalizalt = NormalizaltTavolsag(TavolsagCm);

	// Középvonali pont + oldalirányú eltolás a jobb vektor mentén.
	// Az offset az út fél szélességén belül marad, hogy az AI ne menjen le a pályáról.
	const float KorlatozottOffset = FMath::Clamp(OldalOffsetCm, -UtFelSzelessegCm, UtFelSzelessegCm);
	const FVector KozepPont = Spline->GetLocationAtDistanceAlongSpline(Normalizalt, ESplineCoordinateSpace::World);
	const FVector Jobb = GetJobbIranyTavolsagnal(Normalizalt);
	return KozepPont + Jobb * KorlatozottOffset;
}

FVector AApexTrackSpline::GetIranyTavolsagnal(float TavolsagCm) const
{
	const float Normalizalt = NormalizaltTavolsag(TavolsagCm);
	// A tangent normalizálva adja a menetirányt.
	return Spline->GetTangentAtDistanceAlongSpline(Normalizalt, ESplineCoordinateSpace::World).GetSafeNormal();
}

FVector AApexTrackSpline::GetJobbIranyTavolsagnal(float TavolsagCm) const
{
	const float Normalizalt = NormalizaltTavolsag(TavolsagCm);
	return Spline->GetRightVectorAtDistanceAlongSpline(Normalizalt, ESplineCoordinateSpace::World).GetSafeNormal();
}

FVector AApexTrackSpline::GetTangentLegkozelebbiPont(const FVector& VilagPozicio) const
{
	// Tananyag 08:17: Find Tangent Closest to World Location, World térben.
	return Spline->FindTangentClosestToWorldLocation(VilagPozicio, ESplineCoordinateSpace::World)
		.GetSafeNormal();
}

FVector AApexTrackSpline::GetLookaheadCelPont(const FVector& AutoPozicio, float LookaheadCm, float OldalOffsetCm) const
{
	// 1) Tangent a legközelebbi pontban, normalizálva (csak irány).
	const FVector Tangent = GetTangentLegkozelebbiPont(AutoPozicio);

	// 2) Előrenéző közelítő pont: autópozíció + tangent x lookahead.
	//    Alapérték a tananyag szerint 500 cm, APEX-ben sebességfüggő.
	const FVector KozelitoPont = AutoPozicio + Tangent * FMath::Max(LookaheadCm, 0.0f);

	// 3) Visszavetítés a spline-ra (Find Location Closest, World):
	//    a tényleges célpont a pálya ívén van, nem a levegőben.
	FVector CelPont = GetLegkozelebbiPont(KozelitoPont);

	// 4) APEX offset a racing line oldalára, a célpont saját jobb vektorával.
	if (!FMath::IsNearlyZero(OldalOffsetCm))
	{
		const float CelTavolsagCm = GetSplineTavolsagPoziciohoz(CelPont);
		const float KorlatozottOffset = FMath::Clamp(OldalOffsetCm, -UtFelSzelessegCm, UtFelSzelessegCm);
		CelPont += GetJobbIranyTavolsagnal(CelTavolsagCm) * KorlatozottOffset;
	}
	return CelPont;
}

float AApexTrackSpline::GetRelativTavolsagRajtTol(const FVector& VilagPozicio) const
{
	return NormalizaltTavolsag(GetSplineTavolsagPoziciohoz(VilagPozicio) - RajtTavolsagCm);
}

float AApexTrackSpline::GetMaxGorbulesFok(float TavolsagCm, float EloreNezesCm, float LepesCm) const
{
	const float Lepes = FMath::Max(LepesCm, 100.0f);
	float MaxGorbules = 0.0f;
	FVector ElozoIrany = GetIranyTavolsagnal(TavolsagCm);
	for (float Elore = Lepes; Elore <= EloreNezesCm; Elore += Lepes)
	{
		const FVector Irany = GetIranyTavolsagnal(TavolsagCm + Elore);
		const float Dot = FMath::Clamp(FVector::DotProduct(ElozoIrany, Irany), -1.0f, 1.0f);
		MaxGorbules = FMath::Max(MaxGorbules, FMath::RadiansToDegrees(FMath::Acos(Dot)));
		ElozoIrany = Irany;
	}
	return MaxGorbules;
}

float AApexTrackSpline::GetGorbulesFok(float TavolsagCm, float EloreNezesCm) const
{
	// A mostani irány és az EloreNezesCm-rel előrébb lévő irány szöge fokban.
	// Egyenesben ~0, szűk kanyarban nagy érték: az AI ebből fékez.
	const FVector IranyMost = GetIranyTavolsagnal(TavolsagCm);
	const FVector IranyElol = GetIranyTavolsagnal(TavolsagCm + EloreNezesCm);
	const float Dot = FMath::Clamp(FVector::DotProduct(IranyMost, IranyElol), -1.0f, 1.0f);
	return FMath::RadiansToDegrees(FMath::Acos(Dot));
}
