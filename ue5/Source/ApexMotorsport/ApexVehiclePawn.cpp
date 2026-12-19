// APEX Motorsport — jármű pawn implementáció.
#include "ApexVehiclePawn.h"
#include "Camera/CameraComponent.h"
#include "ChaosWheeledVehicleMovementComponent.h"
#include "Components/InputComponent.h"
#include "Components/PrimitiveComponent.h"
#include "GameFramework/SpringArmComponent.h"

AApexVehiclePawn::AApexVehiclePawn()
{
	// Tick kell a gumi/üzemanyag/ERS/nitro állapotfrissítéshez.
	PrimaryActorTick.bCanEverTick = true;

	// Chase kamera: tananyag 47:41 (Target Arm Length 450, Socket Offset
	// Z 100; az 500/150 próba "játékautósan" magas volt). A BP_CarPlayer
	// Blueprintben ezek finomhangolhatók, új kamera nem kell mellé.
	SpringArmChase = CreateDefaultSubobject<USpringArmComponent>(TEXT("SpringArmChase"));
	SpringArmChase->SetupAttachment(GetMesh());
	SpringArmChase->TargetArmLength = 450.0f;
	SpringArmChase->SocketOffset = FVector(0.0f, 0.0f, 100.0f);
	SpringArmChase->bUsePawnControlRotation = false;
	SpringArmChase->bInheritPitch = false;
	SpringArmChase->bInheritYaw = true;
	SpringArmChase->bInheritRoll = false;

	CameraChase = CreateDefaultSubobject<UCameraComponent>(TEXT("CameraChase"));
	CameraChase->SetupAttachment(SpringArmChase, USpringArmComponent::SocketName);
	CameraChase->bAutoActivate = true;

	// Cockpit kamera (APEX bővítés): alaphelye közelítő, osztályonként
	// a Blueprintben a pilóta szeméhez igazítandó.
	CameraCockpit = CreateDefaultSubobject<UCameraComponent>(TEXT("CameraCockpit"));
	CameraCockpit->SetupAttachment(GetMesh());
	CameraCockpit->SetRelativeLocation(FVector(30.0f, 0.0f, 120.0f));
	CameraCockpit->bAutoActivate = false;
}

void AApexVehiclePawn::BeginPlay()
{
	Super::BeginPlay();

	// Az editorban beállított preset érvényesítése: egyedi preset esetén
	// az (pl. tananyag 500/3500 tesztérték), különben az osztálypreset.
	// Fontos: ez felülírja a Vehicle Movement MaxTorque/MaxRPM/tömeg/aero
	// értékeit, ezért Blueprint Chaos setupot csak bEgyediPreset mellett
	// érdemes kézzel hangolni.
	if (bEgyediPreset)
	{
		AlkalmazPreset(EgyediPreset);
	}
	else
	{
		AlkalmazOsztalyPreset(JarmuOsztaly);
	}
}

FApexVehicleClassPreset AApexVehiclePawn::GetOsztalyPreset(EApexVehicleClass Osztaly)
{
	FApexVehicleClassPreset Preset;

	switch (Osztaly)
	{
	case EApexVehicleClass::F1:
		// Formula 1: könnyű, óriási fordulatszám, DRS + ERS, nagy leszorítóerő.
		Preset.MaxTorque = 800.0f;
		Preset.MaxRPM = 15000.0f;
		Preset.TomegKg = 798.0f;
		Preset.Legellenallas = 0.55f;
		Preset.Leszoritoero = 3.0f;
		Preset.bVanDRS = true;
		Preset.bVanERS = true;
		Preset.bVanNitro = false;
		Preset.GumiKopasSebesseg = 0.0035f;
		Preset.UzemanyagFogyasztas = 0.0022f;
		Preset.AlapjaratiRPM = 4000.0f;
		Preset.CelCsucsTeljesitmenyKw = 560.0f; // ICE; ERS +120 kW külön
		Preset.FokozatokSzama = 8;
		Preset.Attetelek = {3.10f, 2.40f, 1.90f, 1.55f, 1.30f, 1.10f, 0.95f, 0.82f};
		Preset.VegsoAttetel = 3.4f;
		Preset.ValtasiIdoMp = 0.05f;
		Preset.MaxKormanySzogLassuFok = 24.0f;
		Preset.MaxKormanySzogGyorsFok = 7.0f;
		Preset.FekNyomatekKerekenkentNm = 4200.0f;
		Preset.KezifekNyomatekNm = 0.0f;
		Preset.GumiSurlodasSzorzo = 1.25f;
		Preset.GumiSurlodasAbszolut = 2.50f;
		Preset.FelfuggesztesMerevsegNm = 180000.0f;
		Preset.FelfuggesztesCsillapitas = 0.85f;
		Preset.TomegkozeppontMagassagCm = 28.0f;
		Preset.BoxLimiterKmh = 80.0f;
		Preset.CelVegsebessegKmh = 350.0f;
		Preset.DRSDragSzorzo = 0.55f;
		Preset.DRSLeszoritoSzorzo = 0.60f;
		Preset.DRSMinSebessegKmh = 120.0f;
		Preset.ERSTeljesitmenyKw = 120.0f;
		Preset.ERSRekuperacioKw = 120.0f;
		Preset.ERSKapacitasMJ = 4.0f;
		Preset.RasegitoMaxEroNewton = 7000.0f;
		break;

	case EApexVehicleClass::GT3:
		// GT3: kiegyensúlyozott versenyautó, DRS/ERS nélkül.
		Preset.MaxTorque = 650.0f;
		Preset.MaxRPM = 8500.0f;
		Preset.TomegKg = 1300.0f;
		Preset.Legellenallas = 0.42f;
		Preset.Leszoritoero = 1.8f;
		Preset.bVanDRS = false;
		Preset.bVanERS = false;
		Preset.bVanNitro = false;
		Preset.GumiKopasSebesseg = 0.002f;
		Preset.UzemanyagFogyasztas = 0.0016f;
		Preset.AlapjaratiRPM = 1200.0f;
		Preset.CelCsucsTeljesitmenyKw = 410.0f;
		Preset.FokozatokSzama = 6;
		Preset.Attetelek = {2.90f, 2.10f, 1.65f, 1.35f, 1.12f, 0.95f};
		Preset.VegsoAttetel = 3.6f;
		Preset.ValtasiIdoMp = 0.08f;
		Preset.MaxKormanySzogLassuFok = 32.0f;
		Preset.MaxKormanySzogGyorsFok = 10.0f;
		Preset.FekNyomatekKerekenkentNm = 3200.0f;
		Preset.KezifekNyomatekNm = 0.0f;
		Preset.GumiSurlodasSzorzo = 1.10f;
		Preset.GumiSurlodasAbszolut = 2.20f;
		Preset.FelfuggesztesMerevsegNm = 120000.0f;
		Preset.FelfuggesztesCsillapitas = 0.75f;
		Preset.TomegkozeppontMagassagCm = 38.0f;
		Preset.BoxLimiterKmh = 60.0f;
		Preset.CelVegsebessegKmh = 290.0f;
		break;

	case EApexVehicleClass::Hypercar:
		// Hypercar (LMH/LMDh): hibrid rásegítés, nagy végsebesség.
		Preset.MaxTorque = 900.0f;
		Preset.MaxRPM = 9500.0f;
		Preset.TomegKg = 1030.0f;
		Preset.Legellenallas = 0.38f;
		Preset.Leszoritoero = 2.2f;
		Preset.bVanDRS = false;
		Preset.bVanERS = true;
		Preset.bVanNitro = false;
		Preset.GumiKopasSebesseg = 0.0025f;
		Preset.UzemanyagFogyasztas = 0.0018f;
		Preset.AlapjaratiRPM = 1400.0f;
		Preset.CelCsucsTeljesitmenyKw = 500.0f; // BoP össz, hibriddel
		Preset.FokozatokSzama = 7;
		Preset.Attetelek = {3.00f, 2.30f, 1.80f, 1.45f, 1.20f, 1.00f, 0.85f};
		Preset.VegsoAttetel = 3.3f;
		Preset.ValtasiIdoMp = 0.06f;
		Preset.MaxKormanySzogLassuFok = 28.0f;
		Preset.MaxKormanySzogGyorsFok = 8.0f;
		Preset.FekNyomatekKerekenkentNm = 3800.0f;
		Preset.KezifekNyomatekNm = 0.0f;
		Preset.GumiSurlodasSzorzo = 1.18f;
		Preset.GumiSurlodasAbszolut = 2.36f;
		Preset.FelfuggesztesMerevsegNm = 140000.0f;
		Preset.FelfuggesztesCsillapitas = 0.80f;
		Preset.TomegkozeppontMagassagCm = 32.0f;
		Preset.BoxLimiterKmh = 60.0f;
		Preset.CelVegsebessegKmh = 330.0f;
		Preset.ERSTeljesitmenyKw = 200.0f;
		Preset.ERSRekuperacioKw = 150.0f;
		Preset.ERSKapacitasMJ = 3.0f;
		Preset.RasegitoMaxEroNewton = 8000.0f;
		break;

	case EApexVehicleClass::NASCAR:
		// NASCAR: nehéz, nagy nyomaték, alacsony leszorítóerő (oválpálya).
		Preset.MaxTorque = 1000.0f;
		Preset.MaxRPM = 9000.0f;
		Preset.TomegKg = 1500.0f;
		Preset.Legellenallas = 0.45f;
		Preset.Leszoritoero = 0.9f;
		Preset.bVanDRS = false;
		Preset.bVanERS = false;
		Preset.bVanNitro = false;
		Preset.GumiKopasSebesseg = 0.003f;
		Preset.UzemanyagFogyasztas = 0.0025f;
		Preset.AlapjaratiRPM = 1500.0f;
		Preset.CelCsucsTeljesitmenyKw = 500.0f;
		Preset.FokozatokSzama = 5; // Next Gen 5 fokozat (korábbi terv: 4)
		Preset.Attetelek = {2.60f, 1.90f, 1.45f, 1.12f, 0.95f};
		Preset.VegsoAttetel = 3.8f; // pályafüggő, oválon hosszabb
		Preset.ValtasiIdoMp = 0.10f;
		Preset.MaxKormanySzogLassuFok = 30.0f;
		Preset.MaxKormanySzogGyorsFok = 9.0f;
		Preset.FekNyomatekKerekenkentNm = 2800.0f;
		Preset.KezifekNyomatekNm = 0.0f;
		Preset.GumiSurlodasSzorzo = 1.00f;
		Preset.GumiSurlodasAbszolut = 2.00f;
		Preset.FelfuggesztesMerevsegNm = 90000.0f;
		Preset.FelfuggesztesCsillapitas = 0.70f;
		Preset.TomegkozeppontMagassagCm = 42.0f;
		Preset.BoxLimiterKmh = 60.0f;
		Preset.CelVegsebessegKmh = 320.0f;
		break;

	case EApexVehicleClass::Street:
	default:
		// Utcai autó: szerény teljesítmény, nitro az árkád élményért.
		// (A MaxTorque 500 / MaxRPM 3500 a tananyag AI-hangolási példája is.)
		Preset.MaxTorque = 450.0f;
		Preset.MaxRPM = 7000.0f;
		Preset.TomegKg = 1450.0f;
		Preset.Legellenallas = 0.32f;
		Preset.Leszoritoero = 0.5f;
		Preset.bVanDRS = false;
		Preset.bVanERS = false;
		Preset.bVanNitro = true;
		Preset.GumiKopasSebesseg = 0.0012f;
		Preset.UzemanyagFogyasztas = 0.001f;
		Preset.AlapjaratiRPM = 900.0f;
		Preset.CelCsucsTeljesitmenyKw = 260.0f;
		Preset.FokozatokSzama = 6;
		Preset.Attetelek = {3.40f, 2.20f, 1.55f, 1.18f, 0.94f, 0.78f};
		Preset.VegsoAttetel = 3.9f;
		Preset.ValtasiIdoMp = 0.12f;
		Preset.MaxKormanySzogLassuFok = 36.0f;
		Preset.MaxKormanySzogGyorsFok = 12.0f;
		Preset.FekNyomatekKerekenkentNm = 2200.0f;
		Preset.KezifekNyomatekNm = 1800.0f; // drift/árkád kézifék csak itt
		Preset.GumiSurlodasSzorzo = 0.92f;
		Preset.GumiSurlodasAbszolut = 1.84f;
		Preset.FelfuggesztesMerevsegNm = 70000.0f;
		Preset.FelfuggesztesCsillapitas = 0.65f;
		Preset.TomegkozeppontMagassagCm = 48.0f;
		Preset.BoxLimiterKmh = 60.0f;
		Preset.CelVegsebessegKmh = 270.0f;
		Preset.NitroTeljesitmenyKw = 110.0f;
		Preset.NitroKapacitasMJ = 0.44f; // 110 kW x 4 mp teljes töltésről
		Preset.RasegitoMaxEroNewton = 9000.0f;
		break;
	}

	return Preset;
}

void AApexVehiclePawn::AlkalmazOsztalyPreset(EApexVehicleClass Osztaly)
{
	JarmuOsztaly = Osztaly;
	AlkalmazPreset(GetOsztalyPreset(Osztaly));
}

void AApexVehiclePawn::AlkalmazPreset(const FApexVehicleClassPreset& Preset)
{
	AktualisPreset = Preset;

	UChaosWheeledVehicleMovementComponent* Mozgas = GetVehicleMovementComponent();
	if (!Mozgas)
	{
		UE_LOG(LogTemp, Warning, TEXT("APEX: %s autónak nincs Vehicle Movement Componentje!"), *VersenyzoNev);
		return;
	}

	// Motor: nyomaték és fordulatszám-határ (tananyag: Max Torque / Max RPM),
	// AI hangolás esetén skálázva. Megjegyzés: ha az editorban a presetet
	// BeginPlay után váltjuk, a Chaos szimuláció újraépítése (komponens
	// újraregisztrálás / új spawn) kellhet ahhoz, hogy minden setup-érték
	// átmenjen — editorban mérendő, lásd CHAOS_VEHICLES_PRESET.md kapu.
	AlkalmazMotorErtekek();

	// Tömeg és aerodinamika.
	Mozgas->Mass = AktualisPreset.TomegKg;
	Mozgas->DragCoefficient = AktualisPreset.Legellenallas;
	Mozgas->DownforceCoefficient = AktualisPreset.Leszoritoero;

	// Alap aero mentése a DRS záráskori visszaállításhoz.
	AlapLegellenallas = AktualisPreset.Legellenallas;
	AlapLeszoritoero = AktualisPreset.Leszoritoero;

	// Osztályváltáskor minden rásegítés kikapcsol.
	bDRSAktiv = false;
	bERSAktiv = false;
	bNitroAktiv = false;
}

void AApexVehiclePawn::AlkalmazMotorErtekek()
{
	UChaosWheeledVehicleMovementComponent* Mozgas = GetVehicleMovementComponent();
	if (!Mozgas)
	{
		return;
	}
	const float TorqueSzorzo = bAIHangolasAktiv ? AIHangolas.MaxTorqueSzorzo : 1.0f;
	const float RPMSzorzo = bAIHangolasAktiv ? AIHangolas.MaxRPMSzorzo : 1.0f;
	Mozgas->EngineSetup.MaxTorque = AktualisPreset.MaxTorque * TorqueSzorzo;
	Mozgas->EngineSetup.MaxRPM = AktualisPreset.MaxRPM * RPMSzorzo;
}

FApexAIHangolas AApexVehiclePawn::SzamolAIHangolas(EApexVehicleClass Osztaly, float Ugyesseg)
{
	const FApexVehicleClassPreset Preset = GetOsztalyPreset(Osztaly);
	FApexAIHangolas Hangolas;
	Hangolas.Ugyesseg = FMath::Clamp(Ugyesseg, 0.0f, 1.0f);
	// Tananyag-módszer relatív változata: gyenge AI = kisebb MaxTorque és
	// MaxRPM (lassabb gyorsulás és végsebesség), erős AI = teljes preset.
	// A gázplafon alsó értéke a tananyag 0,5-ös alapgáza.
	Hangolas.MaxTorqueSzorzo = 0.72f + 0.28f * Hangolas.Ugyesseg;
	Hangolas.MaxRPMSzorzo = 0.80f + 0.20f * Hangolas.Ugyesseg;
	Hangolas.GazPlafon = 0.5f + 0.5f * Hangolas.Ugyesseg;
	Hangolas.AlkalmazottMaxTorque = Preset.MaxTorque * Hangolas.MaxTorqueSzorzo;
	Hangolas.AlkalmazottMaxRPM = Preset.MaxRPM * Hangolas.MaxRPMSzorzo;
	return Hangolas;
}

void AApexVehiclePawn::AlkalmazAIHangolas(float Ugyesseg)
{
	if (bJatekosAuto)
	{
		UE_LOG(LogTemp, Warning, TEXT("APEX: AI hangolás játékosautóra nem alkalmazható (%s)."), *VersenyzoNev);
		return;
	}
	AIHangolas = SzamolAIHangolas(JarmuOsztaly, Ugyesseg);
	bAIHangolasAktiv = true;
	AlkalmazMotorErtekek();
}

void AApexVehiclePawn::AlkalmazTananyagAITeszt()
{
	if (bJatekosAuto)
	{
		UE_LOG(LogTemp, Warning, TEXT("APEX: tananyag AI-teszt játékosautóra nem alkalmazható (%s)."), *VersenyzoNev);
		return;
	}
	// Videó-értékek abszolút korlátként: Max Torque 500, Max RPM 3500.
	AIHangolas.Ugyesseg = 0.0f;
	AIHangolas.MaxTorqueSzorzo = FMath::Min(1.0f, 500.0f / FMath::Max(AktualisPreset.MaxTorque, 1.0f));
	AIHangolas.MaxRPMSzorzo = FMath::Min(1.0f, 3500.0f / FMath::Max(AktualisPreset.MaxRPM, 1.0f));
	AIHangolas.GazPlafon = 0.5f;
	AIHangolas.AlkalmazottMaxTorque = AktualisPreset.MaxTorque * AIHangolas.MaxTorqueSzorzo;
	AIHangolas.AlkalmazottMaxRPM = AktualisPreset.MaxRPM * AIHangolas.MaxRPMSzorzo;
	bAIHangolasAktiv = true;
	AlkalmazMotorErtekek();
}

void AApexVehiclePawn::SetBoxLimiterAktiv(bool bAktiv)
{
	bBoxLimiterAktiv = bAktiv;
}

float AApexVehiclePawn::GetGumiTapadasSzorzo() const
{
	return AktualisPreset.GumiSurlodasAbszolut * (1.0f - 0.25f * Gumikopas);
}

// --- Vezérlés ---

void AApexVehiclePawn::SetGaz(float Ertek)
{
	// A HUD pedálsávja a nyers pedálállást mutatja, ezért azt tároljuk;
	// a mozgáskomponens a korlátozott értéket kapja.
	Gazallas = FMath::Clamp(Ertek, 0.0f, 1.0f);

	// Üres tankkal nincs gáz; sérült autónál a teljesítmény arányosan csökken.
	float Korlatozott = Gazallas;
	if (UzemanyagSzint <= 0.0f)
	{
		Korlatozott = 0.0f;
	}
	Korlatozott *= (1.0f - Serules * 0.5f);
	// Boxlimiter: limitersebesség felett nincs gáz (fékezni a vezető dolga).
	if (bBoxLimiterAktiv && GetSebessegKmh() >= AktualisPreset.BoxLimiterKmh)
	{
		Korlatozott = 0.0f;
	}

	if (UChaosWheeledVehicleMovementComponent* Mozgas = GetVehicleMovementComponent())
	{
		Mozgas->SetThrottleInput(Korlatozott);
	}
}

void AApexVehiclePawn::SetFek(float Ertek)
{
	Fekallas = FMath::Clamp(Ertek, 0.0f, 1.0f);
	if (UChaosWheeledVehicleMovementComponent* Mozgas = GetVehicleMovementComponent())
	{
		Mozgas->SetBrakeInput(Fekallas);
	}
}

void AApexVehiclePawn::SetKormany(float Ertek)
{
	Kormanyallas = FMath::Clamp(Ertek, -1.0f, 1.0f);
	if (UChaosWheeledVehicleMovementComponent* Mozgas = GetVehicleMovementComponent())
	{
		Mozgas->SetSteeringInput(Kormanyallas);
	}
}

void AApexVehiclePawn::SetKezifek(bool bAktiv)
{
	if (UChaosWheeledVehicleMovementComponent* Mozgas = GetVehicleMovementComponent())
	{
		Mozgas->SetHandbrakeInput(bAktiv);
	}
}

float AApexVehiclePawn::GetSebessegKmh() const
{
	if (const UChaosWheeledVehicleMovementComponent* Mozgas = GetVehicleMovementComponent())
	{
		// GetForwardSpeed cm/s-ban ad; km/h = cm/s * 0.036.
		return Mozgas->GetForwardSpeed() * 0.036f;
	}
	return 0.0f;
}

int32 AApexVehiclePawn::GetFokozat() const
{
	if (const UChaosWheeledVehicleMovementComponent* Mozgas = GetVehicleMovementComponent())
	{
		return Mozgas->GetCurrentGear();
	}
	return 0;
}

float AApexVehiclePawn::GetFordulatszamRPM() const
{
	if (const UChaosWheeledVehicleMovementComponent* Mozgas = GetVehicleMovementComponent())
	{
		return Mozgas->GetEngineRotationSpeed();
	}
	return 0.0f;
}

// --- DRS / ERS / nitro ---

void AApexVehiclePawn::SetDRSElerheto(bool bElerheto)
{
	bDRSElerheto = bElerheto && AktualisPreset.bVanDRS;
	// Ha a DRS már nem elérhető (zóna vége, fékezés), automatikusan zár.
	if (!bDRSElerheto && bDRSAktiv)
	{
		SetDRSAktiv(false);
	}
}

void AApexVehiclePawn::SetDRSAktiv(bool bAktiv)
{
	// DRS csak DRS-es osztályban, elérhető állapotban (zóna + 1 mp-en belüli
	// autó elöl, GameMode dönti el) és minimális sebesség felett nyitható.
	const bool bUjAllapot = bAktiv && AktualisPreset.bVanDRS && bDRSElerheto
		&& GetSebessegKmh() >= AktualisPreset.DRSMinSebessegKmh
		&& Fekallas <= 0.05f;
	if (bUjAllapot == bDRSAktiv)
	{
		return;
	}
	bDRSAktiv = bUjAllapot;

	if (UChaosWheeledVehicleMovementComponent* Mozgas = GetVehicleMovementComponent())
	{
		if (bDRSAktiv)
		{
			// Nyitott szárny: sokkal kisebb légellenállás, kisebb leszorítóerő
			// (osztálypreset szorzói, F1: drag x0,55, leszorító x0,60).
			Mozgas->DragCoefficient = AlapLegellenallas * AktualisPreset.DRSDragSzorzo;
			Mozgas->DownforceCoefficient = AlapLeszoritoero * AktualisPreset.DRSLeszoritoSzorzo;
		}
		else
		{
			Mozgas->DragCoefficient = AlapLegellenallas;
			Mozgas->DownforceCoefficient = AlapLeszoritoero;
		}
	}
}

void AApexVehiclePawn::SetERSAktiv(bool bAktiv)
{
	// ERS csak ERS-es osztályban, töltött akkumulátorral.
	bERSAktiv = bAktiv && AktualisPreset.bVanERS && ERSToltottseg > 0.0f;
}

void AApexVehiclePawn::SetNitroAktiv(bool bAktiv)
{
	bNitroAktiv = bAktiv && AktualisPreset.bVanNitro && NitroToltottseg > 0.0f;
}

float AApexVehiclePawn::SzamolRasegitoEroNewton(float TeljesitmenyKw) const
{
	// F = P / v. Pl. F1 ERS 120 kW: 100 km/h-nál 4320 N, 200 km/h-nál
	// 2160 N, 300 km/h-nál 1440 N. Kis sebességnél a plafon korlátoz.
	const float SebessegMs = FMath::Max(FMath::Abs(GetSebessegKmh()) / 3.6f, 1.0f);
	const float Ero = TeljesitmenyKw * 1000.0f / SebessegMs;
	return FMath::Min(Ero, AktualisPreset.RasegitoMaxEroNewton);
}

void AApexVehiclePawn::AlkalmazRasegitoEro(float EroNewton)
{
	// Erő a karosszériára menetirányban (a mesh a fizikai test).
	// EGYSÉG: az UE/Chaos erőegysége kg*cm/s^2 (gravitáció -980 cm/s^2),
	// ezért 1 N = 100 egység. A korábbi fix 6000/9000 érték így csak
	// 60/90 N volt, azaz gyakorlatilag hatástalan — ez javítva.
	// Editorban gyorsulásméréssel ellenőrizendő (lásd preset-dok kapu).
	if (UPrimitiveComponent* Mesh = GetMesh())
	{
		Mesh->AddForce(GetActorForwardVector() * EroNewton * 100.0f);
	}
}

// --- Állapot ---

void AApexVehiclePawn::BoxKiallas()
{
	// Boxkiállás: új gumi, tele tank, teljes javítás, feltöltött rendszerek.
	Gumikopas = 0.0f;
	UzemanyagSzint = 1.0f;
	Serules = 0.0f;
	ERSToltottseg = 1.0f;
	NitroToltottseg = 1.0f;
}

void AApexVehiclePawn::FrissitAllapot(float DeltaSeconds)
{
	const float SebessegArany = FMath::Clamp(FMath::Abs(GetSebessegKmh()) / 300.0f, 0.0f, 1.0f);

	// Gumikopás: sebesség + kormányzás + gáz együtt terheli a gumit.
	const float GumiTerheles = SebessegArany * (0.5f + FMath::Abs(Kormanyallas)) + Gazallas * 0.3f;
	Gumikopas = FMath::Clamp(Gumikopas + AktualisPreset.GumiKopasSebesseg * GumiTerheles * DeltaSeconds, 0.0f, 1.0f);

	// Üzemanyag-fogyasztás a gázállással arányos.
	UzemanyagSzint = FMath::Clamp(
		UzemanyagSzint - AktualisPreset.UzemanyagFogyasztas * Gazallas * DeltaSeconds, 0.0f, 1.0f);

	// ERS: teljesítmény-alapú kisütés és rekuperáció, energia (MJ) szerint.
	// F1: 120 kW / 4 MJ = 33,3 mp teljes töltésről; Hypercar: 200 kW /
	// 3 MJ = 15 mp. Csak érdemi gázállás és sebesség felett süt ki, különben
	// készenlétben marad (nem fogy feleslegesen kanyarban/rajtnál).
	const float SebessegKmh = GetSebessegKmh();
	if (bERSAktiv && AktualisPreset.ERSKapacitasMJ > 0.0f
		&& Gazallas > 0.2f && SebessegKmh > 30.0f)
	{
		const float Fogyas = AktualisPreset.ERSTeljesitmenyKw * DeltaSeconds
			/ (AktualisPreset.ERSKapacitasMJ * 1000.0f);
		ERSToltottseg = FMath::Clamp(ERSToltottseg - Fogyas, 0.0f, 1.0f);
		AlkalmazRasegitoEro(SzamolRasegitoEroNewton(AktualisPreset.ERSTeljesitmenyKw));
		if (ERSToltottseg <= 0.0f)
		{
			bERSAktiv = false;
		}
	}
	else if (!bERSAktiv && AktualisPreset.ERSKapacitasMJ > 0.0f
		&& Fekallas > 0.1f && SebessegArany > 0.05f)
	{
		// Rekuperáció fékezéskor, a fékállással arányosan.
		const float Toltes = AktualisPreset.ERSRekuperacioKw * Fekallas * DeltaSeconds
			/ (AktualisPreset.ERSKapacitasMJ * 1000.0f);
		ERSToltottseg = FMath::Clamp(ERSToltottseg + Toltes, 0.0f, 1.0f);
	}

	// Nitro (utcai/árkád): 110 kW, 0,44 MJ egyenérték = 4 mp teljes
	// töltésről, csak nagy gázállásnál; egyébként lassan töltődik
	// (teljes töltés ~33 mp), hogy ne legyen folyamatosan elérhető.
	if (bNitroAktiv && AktualisPreset.NitroKapacitasMJ > 0.0f
		&& Gazallas > 0.5f && SebessegKmh > 20.0f)
	{
		const float Fogyas = AktualisPreset.NitroTeljesitmenyKw * DeltaSeconds
			/ (AktualisPreset.NitroKapacitasMJ * 1000.0f);
		NitroToltottseg = FMath::Clamp(NitroToltottseg - Fogyas, 0.0f, 1.0f);
		AlkalmazRasegitoEro(SzamolRasegitoEroNewton(AktualisPreset.NitroTeljesitmenyKw));
		if (NitroToltottseg <= 0.0f)
		{
			bNitroAktiv = false;
		}
	}
	else if (!bNitroAktiv)
	{
		NitroToltottseg = FMath::Clamp(NitroToltottseg + 0.03f * DeltaSeconds, 0.0f, 1.0f);
	}

	// DRS automatikus zárás: fékezés (valós F1-szabály), erős kormányzás
	// (kanyar) vagy a minimális sebesség alá lassulás esetén.
	if (bDRSAktiv && (Fekallas > 0.05f || FMath::Abs(Kormanyallas) > 0.35f
		|| SebessegKmh < AktualisPreset.DRSMinSebessegKmh))
	{
		SetDRSAktiv(false);
	}
}

void AApexVehiclePawn::Tick(float DeltaSeconds)
{
	Super::Tick(DeltaSeconds);
	FrissitAllapot(DeltaSeconds);
}

void AApexVehiclePawn::NotifyHit(UPrimitiveComponent* MyComp, AActor* Other, UPrimitiveComponent* OtherComp,
	bool bSelfMoved, FVector HitLocation, FVector HitNormal, FVector NormalImpulse,
	const FHitResult& Hit)
{
	Super::NotifyHit(MyComp, Other, OtherComp, bSelfMoved, HitLocation, HitNormal, NormalImpulse, Hit);

	// Ütközési impulzusból sérülés: kis koccanás elhanyagolható, nagy ütés komoly.
	const float Impulzus = NormalImpulse.Size();
	if (Impulzus > 50000.0f)
	{
		const float Novekedes = FMath::Clamp((Impulzus - 50000.0f) / 2000000.0f, 0.0f, 0.35f);
		Serules = FMath::Clamp(Serules + Novekedes, 0.0f, 1.0f);
		OnSerules.Broadcast(Serules);
	}
}

// --- Játékos input (BP_CarPlayer) ---
// A leképezésnevek a Config/DefaultInput.ini-ben vannak definiálva.
// AI-autón SetupPlayerInputComponent nem hívódik (nincs Player Controller),
// ezért a duplikált BP_CarAI inputja ártalmatlanul halott marad, ahogy a
// tananyag 01:48-as trükkje mondja.

void AApexVehiclePawn::SetupPlayerInputComponent(UInputComponent* PlayerInputComponent)
{
	Super::SetupPlayerInputComponent(PlayerInputComponent);
	if (!PlayerInputComponent)
	{
		return;
	}

	// Folytonos tengelyek: gáz 0..1, fék 0..1, kormány -1..1.
	PlayerInputComponent->BindAxis(TEXT("Throttle"), this, &AApexVehiclePawn::BemenetGaz);
	PlayerInputComponent->BindAxis(TEXT("Brake"), this, &AApexVehiclePawn::BemenetFek);
	PlayerInputComponent->BindAxis(TEXT("Steering"), this, &AApexVehiclePawn::BemenetKormany);

	// Akciók (lenyomás/felengedés).
	PlayerInputComponent->BindAction(TEXT("DRS"), IE_Pressed, this, &AApexVehiclePawn::AkcioDRS);
	PlayerInputComponent->BindAction(TEXT("ERS"), IE_Pressed, this, &AApexVehiclePawn::AkcioERSBe);
	PlayerInputComponent->BindAction(TEXT("ERS"), IE_Released, this, &AApexVehiclePawn::AkcioERSKi);
	PlayerInputComponent->BindAction(TEXT("Handbrake"), IE_Pressed, this, &AApexVehiclePawn::AkcioKezifekBe);
	PlayerInputComponent->BindAction(TEXT("Handbrake"), IE_Released, this, &AApexVehiclePawn::AkcioKezifekKi);
	PlayerInputComponent->BindAction(TEXT("Camera"), IE_Pressed, this, &AApexVehiclePawn::AkcioKamera);
	PlayerInputComponent->BindAction(TEXT("PitBox"), IE_Pressed, this, &AApexVehiclePawn::AkcioBox);
	PlayerInputComponent->BindAction(TEXT("ResetCar"), IE_Pressed, this, &AApexVehiclePawn::AkcioReset);
	PlayerInputComponent->BindAction(TEXT("LookBack"), IE_Pressed, this, &AApexVehiclePawn::AkcioHatranezesBe);
	PlayerInputComponent->BindAction(TEXT("LookBack"), IE_Released, this, &AApexVehiclePawn::AkcioHatranezesKi);
	PlayerInputComponent->BindAction(TEXT("GearUp"), IE_Pressed, this, &AApexVehiclePawn::AkcioFokozatFel);
	PlayerInputComponent->BindAction(TEXT("GearDown"), IE_Pressed, this, &AApexVehiclePawn::AkcioFokozatLe);
}

void AApexVehiclePawn::SetVezetesTiltva(bool bTiltva)
{
	bVezetesTiltva = bTiltva;
	if (bTiltva)
	{
		// Új visszaszámlálásnál a korai gáz jelzése is nullázódik.
		bKoraiGazJelzes = false;
		SetGaz(0.0f);
	}
}

void AApexVehiclePawn::BemenetGaz(float Ertek)
{
	if (bVezetesTiltva)
	{
		// Visszaszámlálás alatt a gáz nem hat, de a kísérletet jelezzük
		// (korai rajt). A kormány és a fék ilyenkor is működik.
		if (Ertek > 0.1f)
		{
			bKoraiGazJelzes = true;
		}
		SetGaz(0.0f);
		return;
	}
	SetGaz(Ertek);
}

void AApexVehiclePawn::BemenetFek(float Ertek)
{
	SetFek(Ertek);
}

void AApexVehiclePawn::BemenetKormany(float Ertek)
{
	SetKormany(Ertek);
}

void AApexVehiclePawn::AkcioDRS()
{
	// Csak akkor nyílik, ha a GameMode engedélyezte (SetDRSAktiv ellenőrzi).
	SetDRSAktiv(!bDRSAktiv);
}

void AApexVehiclePawn::AkcioERSBe()
{
	SetERSAktiv(true);
	SetNitroAktiv(true);
}

void AApexVehiclePawn::AkcioERSKi()
{
	SetERSAktiv(false);
	SetNitroAktiv(false);
}

void AApexVehiclePawn::AkcioKezifekBe()
{
	SetKezifek(true);
}

void AApexVehiclePawn::AkcioKezifekKi()
{
	// Visszaszámlálás alatt a GameMode kéziféke felülírja ezt Tickben.
	SetKezifek(false);
}

void AApexVehiclePawn::SetKameraMod(int32 UjMod)
{
	KameraMod = FMath::Clamp(UjMod, 0, 1);
	if (CameraChase)
	{
		CameraChase->SetActive(KameraMod == 0);
	}
	if (CameraCockpit)
	{
		CameraCockpit->SetActive(KameraMod == 1);
	}
}

void AApexVehiclePawn::AkcioKamera()
{
	SetKameraMod(KameraMod == 0 ? 1 : 0);
}

void AApexVehiclePawn::AkcioBox()
{
	bBoxbaHivas = !bBoxbaHivas;
}

void AApexVehiclePawn::AkcioReset()
{
	// A visszahelyezést a GameMode végzi (spline-pozíció, sebességnullázás).
	OnResetKeres.Broadcast(this);
}

void AApexVehiclePawn::AkcioHatranezesBe()
{
	if (SpringArmChase)
	{
		SpringArmChase->SetRelativeRotation(FRotator(0.0f, 180.0f, 0.0f));
	}
}

void AApexVehiclePawn::AkcioHatranezesKi()
{
	if (SpringArmChase)
	{
		SpringArmChase->SetRelativeRotation(FRotator::ZeroRotator);
	}
}

void AApexVehiclePawn::AkcioFokozatFel()
{
	if (UChaosWheeledVehicleMovementComponent* Mozgas = GetVehicleMovementComponent())
	{
		// Manuális váltós setupnál hat; automatánál a Chaos figyelmen kívül hagyja.
		Mozgas->SetTargetGear(FMath::Min(GetFokozat() + 1, 8), false);
	}
}

void AApexVehiclePawn::AkcioFokozatLe()
{
	if (UChaosWheeledVehicleMovementComponent* Mozgas = GetVehicleMovementComponent())
	{
		Mozgas->SetTargetGear(FMath::Max(GetFokozat() - 1, -1), false);
	}
}
