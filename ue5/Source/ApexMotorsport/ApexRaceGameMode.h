// APEX Motorsport — verseny GameMode.
// Feladatai: rajt-visszaszámlálás (5 mp, tananyag), pozíciószámítás
// spline-távolságból, kör/szektoridők checkpoint-lánc alapján,
// DRS-engedélyezés, cél és eredménylista, HUD-adatok összeállítása.
#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "ApexHUDData.h"
#include "ApexRaceGameMode.generated.h"

class AApexTrackSpline;
class AApexCheckpoint;
class AApexVehiclePawn;
class AApexAIController;

// Egy versenyző versenyállapota.
USTRUCT(BlueprintType)
struct FApexVersenyzoAllapot
{
	GENERATED_BODY()

	// A versenyző autója.
	UPROPERTY(BlueprintReadOnly, Category = "APEX|Verseny")
	AApexVehiclePawn* Jarmu = nullptr;

	// Aktuális kör (1-től).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|Verseny")
	int32 Kor = 1;

	// Pozíció a mezőnyben (1 = vezető), minden képkockában frissül.
	UPROPERTY(BlueprintReadOnly, Category = "APEX|Verseny")
	int32 Pozicio = 1;

	// A következő elvárt checkpoint (lánc szerint). Csak ez számít áthaladásnak.
	UPROPERTY(BlueprintReadOnly, Category = "APEX|Verseny")
	AApexCheckpoint* KovetkezoCheckpoint = nullptr;

	// Összes megtett haladás cm-ben, folytonosan göngyölítve a spline-
	// távolság változásából (körhatáron átfordulást kezelve). A rajtvonal
	// mögött álló autó értéke negatív, így nem kerül tévesen a mezőny
	// élére. A pozíciószámítás alapja.
	UPROPERTY(BlueprintReadOnly, Category = "APEX|Verseny")
	float OsszesHaladasCm = 0.0f;

	// Előző mért spline-távolság a haladás göngyölítéséhez.
	float ElozoSplineTavolsagCm = 0.0f;
	bool bHaladasInicializalva = false;

	// Átlépte-e már a rajtvonalat az első körben (köróra indításához).
	bool bRajtVonalAtlepve = false;

	// Delta a legjobb körhöz képest az utolsó checkpointnál (mp,
	// negatív = gyorsabb). 0, amíg nincs legjobb kör vagy checkpoint.
	UPROPERTY(BlueprintReadOnly, Category = "APEX|Verseny")
	float DeltaMasodperc = 0.0f;

	// Checkpoint-átlépési köridők (sorszám -> kör kezdete óta eltelt mp)
	// az aktuális és a legjobb körben, delta-számításhoz. Nem UPROPERTY:
	// Blueprintben nem kell, a struct másolása így is viszi.
	TMap<int32, float> AktualisKorCheckpointIdok;
	TMap<int32, float> LegjobbKorCheckpointIdok;

	// Aktuális kör kezdete (versenyidő másodpercben).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|Verseny")
	float KorKezdete = 0.0f;

	// Legjobb köridő másodpercben (0 = még nincs).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|Verseny")
	float LegjobbKorido = 0.0f;

	// Utolsó köridő másodpercben (0 = még nincs).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|Verseny")
	float UtolsoKorido = 0.0f;

	// Szektoridők az aktuális körben (index 0..2 = 1..3. szektor).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|Verseny")
	TArray<float> SzektorIdok;

	// Az utolsó lezárt kör szektoridejei (körzáráskor ide mentjük át,
	// hogy a 3. szektor ideje ne vesszen el az aktuális tömb nullázásával).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|Verseny")
	TArray<float> UtolsoKorSzektorIdok;

	// Aktuális szektor kezdete (versenyidő).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|Verseny")
	float SzektorKezdete = 0.0f;

	// Célba ért-e már.
	UPROPERTY(BlueprintReadOnly, Category = "APEX|Verseny")
	bool bCelbaErt = false;

	// Célba érési idő (versenyidő másodpercben, 0 = még nem).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|Verseny")
	float CelIdo = 0.0f;
};

// Események Blueprint/HUD számára.
DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FApexVisszaszamlalasEsemeny, int32, HatravanMasodperc);
DECLARE_DYNAMIC_MULTICAST_DELEGATE(FApexRajtEsemeny);
DECLARE_DYNAMIC_MULTICAST_DELEGATE_TwoParams(FApexKorEsemeny, AApexVehiclePawn*, Jarmu, float, Korido);
DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FApexCelEsemeny, AApexVehiclePawn*, Jarmu);

UCLASS(Blueprintable, meta = (DisplayName = "APEX Verseny GameMode"))
class APEXMOTORSPORT_API AApexRaceGameMode : public AGameModeBase
{
	GENERATED_BODY()

public:
	AApexRaceGameMode();

	virtual void Tick(float DeltaSeconds) override;

	// --- Versenybeállítások ---

	// A verseny köreinek száma.
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Verseny", meta = (ClampMin = "1"))
	int32 OsszesKor = 3;

	// Rajt-visszaszámlálás hossza másodpercben (tananyag: 3 helyett 5 mp,
	// hogy az AI ne kapjon előnyt és fair legyen a rajt).
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Verseny", meta = (ClampMin = "0.0"))
	float VisszaszamlalasMasodperc = 5.0f;

	// DRS engedélyezett távolság az előtte lévő autótól cm-ben (F1: 1 mp ~ 100 m).
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Verseny")
	float DRSTavolsagCm = 10000.0f;

	// Pozíció- és DRS-frissítés időköze másodpercben (APEX döntés: 0,25 mp,
	// nem minden frame — a spline-lekérdezés mezőnyönként drága).
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Verseny",
		meta = (ClampMin = "0.05", ClampMax = "1.0"))
	float PozicioFrissitesIdokozMasodperc = 0.25f;

	// A checkpoint-lánc ellenőrzésének eredménye (BeginPlay-kor töltődik).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|Verseny")
	bool bCheckpointLancRendben = false;

	UPROPERTY(BlueprintReadOnly, Category = "APEX|Verseny")
	int32 EllenorzottCheckpointSzam = 0;

	// --- Állapot (csak olvasható) ---

	UPROPERTY(BlueprintReadOnly, Category = "APEX|Verseny")
	EApexRaceState VersenyAllapot = EApexRaceState::Varakozas;

	// Hátralévő visszaszámlálás másodpercben.
	UPROPERTY(BlueprintReadOnly, Category = "APEX|Verseny")
	float VisszaszamlalasHatravan = 0.0f;

	// Eltelt versenyidő másodpercben (rajttól számolva).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|Verseny")
	float VersenyIdo = 0.0f;

	// Az összes versenyző állapota.
	UPROPERTY(BlueprintReadOnly, Category = "APEX|Verseny")
	TArray<FApexVersenyzoAllapot> Versenyzok;

	// A pályaspline (BeginPlay-kor automatikusan megkeresi).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|Verseny")
	TObjectPtr<AApexTrackSpline> PalyaSpline;

	// --- Események ---

	UPROPERTY(BlueprintAssignable, Category = "APEX|Verseny")
	FApexVisszaszamlalasEsemeny OnVisszaszamlalas;

	UPROPERTY(BlueprintAssignable, Category = "APEX|Verseny")
	FApexRajtEsemeny OnRajt;

	UPROPERTY(BlueprintAssignable, Category = "APEX|Verseny")
	FApexKorEsemeny OnKorTeljesitve;

	UPROPERTY(BlueprintAssignable, Category = "APEX|Verseny")
	FApexCelEsemeny OnCelbaErt;

	// --- Lekérdezések ---

	// Adott autó pozíciója (1 = vezető), -1 ha nem versenyző.
	UFUNCTION(BlueprintPure, Category = "APEX|Verseny")
	int32 GetPozicio(const AApexVehiclePawn* Jarmu) const;

	// HUD-adatok összeállítása a játékos autójára.
	UFUNCTION(BlueprintPure, Category = "APEX|Verseny")
	FApexHUDData GetJatekosHUDData() const;

	// Eredménylista pozíció szerint rendezve (cél után is használható).
	UFUNCTION(BlueprintPure, Category = "APEX|Verseny")
	TArray<FApexVersenyzoAllapot> GetEredmenyLista() const;

	// Versenyző regisztrálása (Blueprintből is hívható, pl. későn spawnolt
	// autónál). Duplikált regisztrálást figyelmen kívül hagy. A szinten
	// elhelyezett autókat a GameMode BeginPlay-kor magától regisztrálja;
	// DefaultPawnClass-szal spawnolt játékosautót nem szabad mellé
	// elhelyezni is, különben két játékosautó lesz.
	UFUNCTION(BlueprintCallable, Category = "APEX|Verseny")
	void RegisterRacer(AApexVehiclePawn* Jarmu);

	// Autó visszahelyezése a pályára (reset): racing line pozíció az
	// aktuális spline-távolságnál, pályairányba fordítva, sebesség nullázva.
	UFUNCTION(BlueprintCallable, Category = "APEX|Verseny")
	void ResetJarmuAPalyara(AApexVehiclePawn* Jarmu);

	// Haladás újraszinkronizálása teleport/reset után, hogy a pozíció
	// ne ugorjon a teleport távolságával.
	UFUNCTION(BlueprintCallable, Category = "APEX|Verseny")
	void SzinkronizaldHaladast(AApexVehiclePawn* Jarmu);

protected:
	virtual void BeginPlay() override;

	// Checkpoint áthaladás kezelése (lánc-ellenőrzés, kör/szektor zárása).
	UFUNCTION()
	void OnCheckpointAthaladas(AApexCheckpoint* Checkpoint, AApexVehiclePawn* Jarmu);

	// Játékos reset-kérésének kezelése (R billentyű).
	UFUNCTION()
	void OnResetKeres(AApexVehiclePawn* Jarmu);

private:
	// A játékos autója (bJatekosAuto jelölés alapján).
	TObjectPtr<AApexVehiclePawn> JatekosAuto;

	// A rajt/cél checkpoint (a lánc kezdete).
	TObjectPtr<AApexCheckpoint> RajtCelCheckpoint;

	// Utolsó kiírt visszaszámlálási egész másodperc (esemény csak változáskor).
	int32 UtolsoVisszaszamlalasErtek = -1;

	// Pozíciófrissítés időzítője és korai rajt egyszeri naplózása.
	float PozicioFrissitesIdozito = 0.0f;
	bool bKoraiRajtNaplozva = false;

	// Checkpoint-lánc végigellenőrzése a rajt/céltól: zárt hurok,
	// nincs üres Next Marker, nincs duplikált sorszám, nincs árva kapu.
	bool EllenorizdCheckpointLanc(const TArray<AApexCheckpoint*>& OsszesCheckpoint);

	// Pálya elemeinek felderítése: spline, checkpointok, autók regisztrálása.
	void FedezdFelPalyat();

	// Visszaszámlálás indítása, autók rögzítése.
	void InditsVisszaszamlalast();

	// Rajt: autók felszabadítása, versenyóra indítása.
	void Rajt();

	// Pozíciók újraszámolása spline-haladás alapján.
	void FrissitPoziciok();

	// DRS-engedélyek frissítése a mezőnyállás alapján.
	void FrissitDRS();

	// Versenyző állapotának keresése autó alapján (nullptr, ha nincs).
	FApexVersenyzoAllapot* KeresVersenyzot(const AApexVehiclePawn* Jarmu);
	const FApexVersenyzoAllapot* KeresVersenyzot(const AApexVehiclePawn* Jarmu) const;
};
