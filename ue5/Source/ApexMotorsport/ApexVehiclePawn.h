// APEX Motorsport — jármű pawn (játékos és AI autó közös alapja).
// AWheeledVehiclePawn leszármazott: a Chaos járműfizikát az UE5 Vehicle template
// adja, erre épülnek az APEX osztály-presetek (F1/GT3/Hypercar/NASCAR/Street),
// a DRS/ERS/nitro rendszerek, valamint a gumi/üzemanyag/sérülés állapot.
#pragma once

#include "CoreMinimal.h"
#include "WheeledVehiclePawn.h"
#include "ApexVehiclePawn.generated.h"

class UChaosWheeledVehicleMovementComponent;
class USpringArmComponent;
class UCameraComponent;

// Versenyosztályok. Minden osztálynak saját fizikai presetje van.
UENUM(BlueprintType)
enum class EApexVehicleClass : uint8
{
	F1       UMETA(DisplayName = "Formula 1"),
	GT3      UMETA(DisplayName = "GT3"),
	Hypercar UMETA(DisplayName = "Hypercar"),
	NASCAR   UMETA(DisplayName = "NASCAR"),
	Street   UMETA(DisplayName = "Utcai")
};

// Egy versenyosztály fizikai presetje (Chaos Vehicle Movement értékek).
USTRUCT(BlueprintType)
struct FApexVehicleClassPreset
{
	GENERATED_BODY()

	// Motor maximális nyomatéka (Nm). Tananyag-példa AI-ra: 500.
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset")
	float MaxTorque = 500.0f;

	// Motor maximális fordulatszáma (RPM). Tananyag-példa AI-ra: 3500.
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset")
	float MaxRPM = 3500.0f;

	// Autó tömege kg-ban.
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset")
	float TomegKg = 1200.0f;

	// Légellenállási együttható (kisebb = gyorsabb végsebesség, DRS ezt csökkenti).
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset")
	float Legellenallas = 0.35f;

	// Leszorítóerő-együttható (nagyobb = tapadósabb kanyarban, DRS ezt csökkenti).
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset")
	float Leszoritoero = 1.0f;

	// Van-e DRS (nyitható hátsó szárny) az osztályban.
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset")
	bool bVanDRS = false;

	// Van-e ERS (elektromos rásegítés) az osztályban.
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset")
	bool bVanERS = false;

	// Van-e nitro az osztályban (árkád/utcai).
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset")
	bool bVanNitro = false;

	// Gumi kopási sebessége (kopás/mp teljes terhelésen).
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset")
	float GumiKopasSebesseg = 0.002f;

	// Üzemanyag-fogyasztás (tank/mp teljes gázon).
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset")
	float UzemanyagFogyasztas = 0.0015f;

	// --- Motor / váltó (Chaos EngineSetup + TransmissionSetup terv) ---
	// FIGYELEM: a MaxTorque csúcsérték. Nyomatékgörbe nélkül, lapos
	// nyomatékkal a redline-on számolt teljesítmény irreális lenne
	// (F1: 800 Nm x 15000 RPM = 1257 kW). Editorban a TorqueCurve-t úgy
	// kell beállítani, hogy a mért csúcsteljesítmény a lenti cél körül
	// legyen; a görbe csúcsa jellemzően a MaxRPM 65-75%-ánál van.
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset|Motor")
	float AlapjaratiRPM = 1200.0f;

	// Cél csúcsteljesítmény kW-ban (ERS/nitro nélkül; Hypercarnál BoP-össz).
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset|Motor")
	float CelCsucsTeljesitmenyKw = 410.0f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset|Valto")
	int32 FokozatokSzama = 6;

	// Fokozatonkénti áttételek (1. fokozattól felfelé).
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset|Valto")
	TArray<float> Attetelek;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset|Valto")
	float VegsoAttetel = 3.6f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset|Valto")
	float ValtasiIdoMp = 0.08f;

	// --- Kormány / fék / gumi / felfüggesztés (WheelSetup terv) ---
	// Ezeket a C++ szándékosan NEM írja közvetlenül a Chaos kerékosztályokra:
	// a WheelClass példányok Blueprint/DataAsset szinten élnek, ott kell
	// beállítani (MaxSteerAngle sebességfüggő görbével, MaxBrakeTorque,
	// FrictionMultiplier, SpringRate, DampingRatio). Lásd
	// Docs/Tracks/CHAOS_VEHICLES_PRESET.md "Mi él hol" szakasza.
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset|Kerek")
	float MaxKormanySzogLassuFok = 32.0f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset|Kerek")
	float MaxKormanySzogGyorsFok = 10.0f;

	// Féknyomaték kerekenként (Chaos MaxBrakeTorque, Nm).
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset|Kerek")
	float FekNyomatekKerekenkentNm = 3200.0f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset|Kerek")
	float KezifekNyomatekNm = 0.0f;

	// Relatív tapadási skála (1,0 = NASCAR alap). Abszolút Chaos
	// FrictionMultiplier = skála x 2,0 (lásd GumiSurlodasAbszolut).
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset|Kerek")
	float GumiSurlodasSzorzo = 1.10f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset|Kerek")
	float GumiSurlodasAbszolut = 2.20f;

	// Rugómerevség kerekenként (N/m) és csillapítási arány.
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset|Kerek")
	float FelfuggesztesMerevsegNm = 120000.0f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset|Kerek")
	float FelfuggesztesCsillapitas = 0.75f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset")
	float TomegkozeppontMagassagCm = 38.0f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset")
	float BoxLimiterKmh = 60.0f;

	// Validációs cél editorban (nem fizikai korlát): mért végsebesség.
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset")
	float CelVegsebessegKmh = 290.0f;

	// --- DRS / ERS / nitro paraméterek osztályonként ---
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset|DRS")
	float DRSDragSzorzo = 0.55f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset|DRS")
	float DRSLeszoritoSzorzo = 0.60f;

	// Játékszabály: ez alatt a DRS nem nyitható / automatikusan zár.
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset|DRS")
	float DRSMinSebessegKmh = 120.0f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset|ERS")
	float ERSTeljesitmenyKw = 0.0f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset|ERS")
	float ERSRekuperacioKw = 0.0f;

	// Hasznosítható akkumulátor-energia MJ-ban (F1: 4 MJ).
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset|ERS")
	float ERSKapacitasMJ = 0.0f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset|Nitro")
	float NitroTeljesitmenyKw = 0.0f;

	// Nitro "energia-egyenérték" MJ-ban: kapacitás/teljesítmény = teljes
	// töltésről elérhető használati idő mp-ben (utcai: 0,44/0,110 = 4 mp).
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset|Nitro")
	float NitroKapacitasMJ = 0.0f;

	// Rásegítő erő plafonja Newtonban (kis sebességnél P/v végtelenbe
	// menne, ezért kell korlát).
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Preset")
	float RasegitoMaxEroNewton = 7000.0f;
};

// AI nehézségi hangolás a tananyag módszere alapján: az AI sebességét a
// MaxTorque / MaxRPM csökkentésével korlátozzuk (videó: 500 Nm / 3500 RPM
// a sablonautóra), APEX-ben osztályhoz relatív skálázással, hogy egy
// F1-es AI ne 3500 RPM-en fulladjon meg. Játékosautóra soha nem alkalmazzuk.
USTRUCT(BlueprintType)
struct FApexAIHangolas
{
	GENERATED_BODY()

	UPROPERTY(BlueprintReadOnly, Category = "APEX|AI")
	float Ugyesseg = 0.85f;

	UPROPERTY(BlueprintReadOnly, Category = "APEX|AI")
	float MaxTorqueSzorzo = 1.0f;

	UPROPERTY(BlueprintReadOnly, Category = "APEX|AI")
	float MaxRPMSzorzo = 1.0f;

	// Gázplafon 0..1 (tananyag alapgáz: 0,5 a leggyengébb AI-nál).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|AI")
	float GazPlafon = 1.0f;

	// Az osztálypresetből számolt, ténylegesen alkalmazott értékek.
	UPROPERTY(BlueprintReadOnly, Category = "APEX|AI")
	float AlkalmazottMaxTorque = 0.0f;

	UPROPERTY(BlueprintReadOnly, Category = "APEX|AI")
	float AlkalmazottMaxRPM = 0.0f;
};

// Esemény sérüléskor (HUD, hang, Niagara szikra köthető rá Blueprintben).
DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FApexSerulesEsemeny, float, SerulesMertek);

class AApexVehiclePawn;

// Esemény: a játékos resetet kért (R billentyű). A GameMode teszi vissza
// az autót a spline-ra, mert ő ismeri a pályát és a haladást.
DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FApexResetEsemeny, AApexVehiclePawn*, Jarmu);

UCLASS(Blueprintable, meta = (DisplayName = "APEX Jármű"))
class APEXMOTORSPORT_API AApexVehiclePawn : public AWheeledVehiclePawn
{
	GENERATED_BODY()

public:
	AApexVehiclePawn();

	virtual void Tick(float DeltaSeconds) override;
	virtual void NotifyHit(UPrimitiveComponent* MyComp, AActor* Other, UPrimitiveComponent* OtherComp,
		bool bSelfMoved, FVector HitLocation, FVector HitNormal, FVector NormalImpulse,
		const FHitResult& Hit) override;

	// Játékos input bekötése (BP_CarPlayer). Az AI-autónál ez nem sül el,
	// mert nincs Player Controller, ami inputot adna (tananyag 01:48 trükkje).
	// A leképezések a Config/DefaultInput.ini-ben vannak (Throttle/Brake/
	// Steering tengelyek, DRS/ERS/Camera/... akciók). Enhanced Input
	// assetek (IA_*/IMC_Driving) esetén a Blueprintben ugyanerre a
	// SetGaz/SetFek/SetKormany felületre kell kötni, nem duplán mindkettőt.
	virtual void SetupPlayerInputComponent(UInputComponent* PlayerInputComponent) override;

	// --- Kamerák (tananyag 47:41: Target Arm Length 450, Socket Offset Z 100) ---

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "APEX|Kamera")
	TObjectPtr<USpringArmComponent> SpringArmChase;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "APEX|Kamera")
	TObjectPtr<UCameraComponent> CameraChase;

	// Pilótafülke-nézet (APEX bővítés). Helye Blueprintben az autóhoz igazítandó.
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "APEX|Kamera")
	TObjectPtr<UCameraComponent> CameraCockpit;

	// Kamera mód: 0 = chase, 1 = cockpit. (2 = TV kamera később, külön actor.)
	UPROPERTY(BlueprintReadOnly, Category = "APEX|Kamera")
	int32 KameraMod = 0;

	UFUNCTION(BlueprintCallable, Category = "APEX|Kamera")
	void SetKameraMod(int32 UjMod);

	// --- Osztály és preset ---

	// Az autó versenyosztálya (editorban állítható, BeginPlay-kor érvényesül).
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Jarmu")
	EApexVehicleClass JarmuOsztaly = EApexVehicleClass::GT3;

	// Az osztály presetjének lekérése (statikus táblázatból).
	UFUNCTION(BlueprintPure, Category = "APEX|Jarmu")
	static FApexVehicleClassPreset GetOsztalyPreset(EApexVehicleClass Osztaly);

	// Preset alkalmazása a Chaos Vehicle Movement Componentre.
	UFUNCTION(BlueprintCallable, Category = "APEX|Jarmu")
	void AlkalmazOsztalyPreset(EApexVehicleClass Osztaly);

	// Egyedi preset használata osztálypreset helyett. Ezzel állítható be
	// editorban pl. a tananyag tesztértéke (Max Torque 500, Max RPM 3500)
	// anélkül, hogy a BeginPlay felülírná a Blueprint Chaos setupját.
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Jarmu")
	bool bEgyediPreset = false;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Jarmu",
		meta = (EditCondition = "bEgyediPreset"))
	FApexVehicleClassPreset EgyediPreset;

	// Tetszőleges preset alkalmazása (osztály- és egyedi preset közös útja).
	UFUNCTION(BlueprintCallable, Category = "APEX|Jarmu")
	void AlkalmazPreset(const FApexVehicleClassPreset& Preset);

	// Aktuális osztálypreset (Blueprint/DataAsset kerékbeállításhoz is).
	UFUNCTION(BlueprintPure, Category = "APEX|Jarmu")
	FApexVehicleClassPreset GetAktualisPreset() const { return AktualisPreset; }

	// --- AI hangolás (Max Torque / Max RPM, tananyag-módszer) ---

	// Ügyesség 0..1 -> skálák: nyomaték 0,72..1,0, RPM 0,80..1,0,
	// gázplafon 0,5..1,0. 1,0 ügyesség = változatlan osztálypreset.
	UFUNCTION(BlueprintPure, Category = "APEX|AI")
	static FApexAIHangolas SzamolAIHangolas(EApexVehicleClass Osztaly, float Ugyesseg);

	// AI hangolás alkalmazása (csak AI autóra; játékosautón figyelmen kívül
	// hagyja és naplózza). Osztályváltás után is érvényben marad.
	UFUNCTION(BlueprintCallable, Category = "APEX|AI")
	void AlkalmazAIHangolas(float Ugyesseg);

	// Tananyag-tesztmód: abszolút 500 Nm / 3500 RPM korlát, ahogy a videó
	// a sablonautón mutatja. Csak tesztelésre (utcai/sablon), éles
	// F1/GT3/Hypercar/NASCAR mezőnyben a relatív AlkalmazAIHangolas kell.
	UFUNCTION(BlueprintCallable, Category = "APEX|AI")
	void AlkalmazTananyagAITeszt();

	UFUNCTION(BlueprintPure, Category = "APEX|AI")
	FApexAIHangolas GetAIHangolas() const { return AIHangolas; }

	// Boxlimiter: aktív állapotban a gáz a limiter-sebesség felett 0.
	UFUNCTION(BlueprintCallable, Category = "APEX|Jarmu")
	void SetBoxLimiterAktiv(bool bAktiv);

	UPROPERTY(BlueprintReadOnly, Category = "APEX|Jarmu")
	bool bBoxLimiterAktiv = false;

	// Aktuális tapadási szorzó kopással: abszolút súrlódás x (1 - 0,25 x
	// kopás). A kerékosztály FrictionMultiplier-ére Blueprintből kötendő;
	// a C++ nem írja felül a WheelClass CDO-kat futásidőben.
	UFUNCTION(BlueprintPure, Category = "APEX|Allapot")
	float GetGumiTapadasSzorzo() const;

	// --- Vezérlés (játékos és AI közös felülete) ---

	// Gáz 0..1 (tananyag: AI alap gáz 0.5).
	UFUNCTION(BlueprintCallable, Category = "APEX|Vezerles")
	void SetGaz(float Ertek);

	// Fék 0..1.
	UFUNCTION(BlueprintCallable, Category = "APEX|Vezerles")
	void SetFek(float Ertek);

	// Kormány -1 (bal) .. 1 (jobb).
	UFUNCTION(BlueprintCallable, Category = "APEX|Vezerles")
	void SetKormany(float Ertek);

	// Kézifék be/ki (rajt-visszaszámlálás alatt a GameMode ezzel tartja az autót).
	UFUNCTION(BlueprintCallable, Category = "APEX|Vezerles")
	void SetKezifek(bool bAktiv);

	// Aktuális gázállás 0..1 (HUD).
	UFUNCTION(BlueprintPure, Category = "APEX|Vezerles")
	float GetGazallas() const { return Gazallas; }

	// Aktuális fékállás 0..1 (HUD).
	UFUNCTION(BlueprintPure, Category = "APEX|Vezerles")
	float GetFekallas() const { return Fekallas; }

	// Aktuális kormányállás -1..1 (HUD).
	UFUNCTION(BlueprintPure, Category = "APEX|Vezerles")
	float GetKormanyallas() const { return Kormanyallas; }

	// Sebesség km/h-ban (előjeles: hátramenetben negatív).
	UFUNCTION(BlueprintPure, Category = "APEX|Jarmu")
	float GetSebessegKmh() const;

	// Aktuális fokozat: -1 = R, 0 = N, 1.. = előremenet.
	UFUNCTION(BlueprintPure, Category = "APEX|Jarmu")
	int32 GetFokozat() const;

	// Motorfordulatszám RPM-ben.
	UFUNCTION(BlueprintPure, Category = "APEX|Jarmu")
	float GetFordulatszamRPM() const;

	// --- DRS / ERS / nitro ---

	// DRS nyitása/zárása (csak DRS-es osztályban, és csak ha elérhető).
	UFUNCTION(BlueprintCallable, Category = "APEX|DRS")
	void SetDRSAktiv(bool bAktiv);

	// A GameMode állítja: DRS-zónában van-e és elég közel van-e az előtte lévőhöz.
	UFUNCTION(BlueprintCallable, Category = "APEX|DRS")
	void SetDRSElerheto(bool bElerheto);

	UPROPERTY(BlueprintReadOnly, Category = "APEX|DRS")
	bool bDRSAktiv = false;

	UPROPERTY(BlueprintReadOnly, Category = "APEX|DRS")
	bool bDRSElerheto = false;

	// ERS rásegítés kapcsolása (akkumulátort fogyaszt).
	UFUNCTION(BlueprintCallable, Category = "APEX|ERS")
	void SetERSAktiv(bool bAktiv);

	UPROPERTY(BlueprintReadOnly, Category = "APEX|ERS")
	bool bERSAktiv = false;

	// ERS akkumulátor 0..1.
	UPROPERTY(BlueprintReadOnly, Category = "APEX|ERS")
	float ERSToltottseg = 1.0f;

	// Nitro kapcsolása (töltöttséget fogyaszt).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|Nitro")
	bool bNitroAktiv = false;

	UFUNCTION(BlueprintCallable, Category = "APEX|Nitro")
	void SetNitroAktiv(bool bAktiv);

	// Nitro töltöttsége 0..1.
	UPROPERTY(BlueprintReadOnly, Category = "APEX|Nitro")
	float NitroToltottseg = 1.0f;

	// --- Gumi / üzemanyag / sérülés ---

	// Gumikopás 0..1 (0 = új, 1 = elkopott). Kopott guminál csökken a tapadás.
	UPROPERTY(BlueprintReadOnly, Category = "APEX|Allapot")
	float Gumikopas = 0.0f;

	// Üzemanyagszint 0..1. Üres tanknál a motor nem kap gázt.
	UPROPERTY(BlueprintReadOnly, Category = "APEX|Allapot")
	float UzemanyagSzint = 1.0f;

	// Sérülés 0..1 (ütközések növelik, boxban javítható).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|Allapot")
	float Serules = 0.0f;

	// Boxkiállás: új gumi, tele tank, javítás.
	UFUNCTION(BlueprintCallable, Category = "APEX|Allapot")
	void BoxKiallas();

	// Sérülés-esemény Blueprint/HUD/hang számára.
	UPROPERTY(BlueprintAssignable, Category = "APEX|Allapot")
	FApexSerulesEsemeny OnSerules;

	// --- Azonosítás ---

	// Versenyző neve (HUD, eredménylista).
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Jarmu")
	FString VersenyzoNev = TEXT("Versenyző");

	// Igaz, ha ezt az autót a játékos vezeti (nem AI).
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Jarmu")
	bool bJatekosAuto = false;

	// --- Rajt és reset ---

	// Vezetés tiltva (visszaszámlálás alatt a GameMode kapcsolja).
	// Csak a játékos inputját blokkolja, a SetGaz/SetFek közvetlen
	// hívását nem, így a GameMode/AI továbbra is rögzítheti az autót.
	UPROPERTY(BlueprintReadOnly, Category = "APEX|Rajt")
	bool bVezetesTiltva = false;

	UFUNCTION(BlueprintCallable, Category = "APEX|Rajt")
	void SetVezetesTiltva(bool bTiltva);

	// Gázadás történt tiltás alatt (korai rajt jelzése a GameMode/HUD felé).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|Rajt")
	bool bKoraiGazJelzes = false;

	// Boxba hívás kérve (B billentyű / kontroller DPad fel).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|Rajt")
	bool bBoxbaHivas = false;

	// Reset-kérés esemény (R billentyű), a GameMode iratkozik fel rá.
	UPROPERTY(BlueprintAssignable, Category = "APEX|Rajt")
	FApexResetEsemeny OnResetKeres;

protected:
	virtual void BeginPlay() override;

	// Aktuális preset (BeginPlay-kor töltődik az osztály alapján).
	FApexVehicleClassPreset AktualisPreset;

private:
	// Bemeneti állapotok a HUD és a fogyasztásszámítás számára.
	float Gazallas = 0.0f;
	float Fekallas = 0.0f;
	float Kormanyallas = 0.0f;

	// DRS nélküli alap aero értékek, hogy záráskor visszaállíthatók legyenek.
	float AlapLegellenallas = 0.35f;
	float AlapLeszoritoero = 1.0f;

	// Képkockánkénti állapotfrissítés: kopás, fogyasztás, ERS/nitro töltés-fogyás.
	void FrissitAllapot(float DeltaSeconds);

	// Rásegítő erő alkalmazása menetirányban (ERS/nitro), Newtonban megadva.
	void AlkalmazRasegitoEro(float EroNewton);

	// Teljesítményből erő: F = P/v, RasegitoMaxEroNewton plafonnal.
	float SzamolRasegitoEroNewton(float TeljesitmenyKw) const;

	// Motorértékek írása a Chaos komponensre, AI skálázással együtt.
	void AlkalmazMotorErtekek();

	// Alkalmazott AI hangolás (bAIHangolasAktiv esetén osztályváltáskor is).
	FApexAIHangolas AIHangolas;
	bool bAIHangolasAktiv = false;

	// --- Játékos input kezelők (DefaultInput.ini leképezések) ---
	void BemenetGaz(float Ertek);
	void BemenetFek(float Ertek);
	void BemenetKormany(float Ertek);
	void AkcioDRS();
	void AkcioERSBe();
	void AkcioERSKi();
	void AkcioKezifekBe();
	void AkcioKezifekKi();
	void AkcioKamera();
	void AkcioBox();
	void AkcioReset();
	void AkcioHatranezesBe();
	void AkcioHatranezesKi();
	void AkcioFokozatFel();
	void AkcioFokozatLe();
};
