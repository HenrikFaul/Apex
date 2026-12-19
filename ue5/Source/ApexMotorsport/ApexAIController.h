// APEX Motorsport — AI vezérlő (spline-követő ellenfél).
// Alaprecept a tananyagból (FollowTrackSpline):
//   legközelebbi spline-pont -> tangent normalizálva x lookahead (alap 500 cm)
//   -> célpont -> Look At rotáció -> Delta Rotator (relatív szög!)
//   -> Map Range Clamped -90..90 -> -1..1 -> Set Steering Input.
// APEX bővítések: sebességfüggő lookahead, görbület-alapú gáz/fék,
// racing line offset, előzés, ütközéselkerülés raycasttal.
#pragma once

#include "CoreMinimal.h"
#include "AIController.h"
#include "ApexAIController.generated.h"

class AApexTrackSpline;
class AApexVehiclePawn;

UCLASS(Blueprintable, meta = (DisplayName = "APEX AI Vezérlő"))
class APEXMOTORSPORT_API AApexAIController : public AAIController
{
	GENERATED_BODY()

public:
	AApexAIController();

	virtual void Tick(float DeltaSeconds) override;
	virtual void OnPossess(APawn* InPawn) override;
	virtual void OnUnPossess() override;

	// A követett pályaspline (ha üres, BeginPlay-kor magától megkeresi a pályán).
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|AI")
	TObjectPtr<AApexTrackSpline> PalyaSpline;

	// --- Hangolási értékek ---

	// Alap lookahead távolság cm-ben (tananyag: tangent x 500).
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|AI", meta = (ClampMin = "100.0"))
	float AlapLookaheadCm = 500.0f;

	// Sebességfüggő lookahead szorzó (APEX bővítés):
	// lookahead = clamp(alap + sebesség(cm/s) * szorzó, alap, MaxLookaheadCm).
	// Példa: 0 km/h -> 500 cm (tananyag), 100 km/h -> ~1472 cm,
	// 200 km/h -> ~2444 cm, 300 km/h felett a 3500 cm-es plafon.
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|AI", meta = (ClampMin = "0.0"))
	float LookaheadSebessegSzoro = 0.35f;

	// Lookahead plafon cm-ben: ennél messzebbre nézve az AI kanyarban
	// lustán, ívet levágva követne.
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|AI", meta = (ClampMin = "500.0"))
	float MaxLookaheadCm = 3500.0f;

	// Spline-követés aktív-e. Kikapcsolva a tananyag 03:00-ás teszt fut:
	// állandó gáz (TesztGaz = 0,5) + állandó kormány (TesztKormany = 1),
	// az autó körbe-körbe megy — ezzel bizonyítható, hogy kódból vezethető.
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|AI")
	bool bSplineKovetesAktiv = true;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|AI",
		meta = (ClampMin = "0.0", ClampMax = "1.0"))
	float TesztGaz = 0.5f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|AI",
		meta = (ClampMin = "-1.0", ClampMax = "1.0"))
	float TesztKormany = 1.0f;

	// Alap gáz egyenesben 0..1. A tényleges gázt az ügyességből számolt
	// gázplafon is korlátozza (0 ügyesség = tananyag 0,5 alapgáz).
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|AI", meta = (ClampMin = "0.0", ClampMax = "1.0"))
	float AlapGaz = 1.0f;

	// AI ügyességszint 0..1: kanyarsebességet és reakciót skáláz.
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|AI", meta = (ClampMin = "0.0", ClampMax = "1.0"))
	float Ugyesseg = 0.85f;

	// Racing line oldalirányú eltolása cm-ben (pozitív = jobb).
	// A GameMode/autóbeállítás adhatja, előzéskor az AI felülírja.
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|AI")
	float RacingLineOffsetCm = 0.0f;

	// Előzés engedélyezett-e.
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|AI")
	bool bElozesEngedelyezett = true;

	// Rajt engedélyezése: a GameMode a visszaszámlálás végén kapcsolja be.
	// Addig az AI kézifékkel áll (fair rajt, tananyag: 5 mp visszaszámlálás).
	UFUNCTION(BlueprintCallable, Category = "APEX|AI")
	void SetRajtEngedelyezve(bool bEngedelyezve);

	UPROPERTY(BlueprintReadOnly, Category = "APEX|AI")
	bool bRajtEngedelyezve = false;

	// Célba érés jelzése a GameMode-tól: lehűlő kör, korlátozott tempóval.
	UFUNCTION(BlueprintCallable, Category = "APEX|AI")
	void SetCelbaErt(bool bCelbaErt);

	UPROPERTY(BlueprintReadOnly, Category = "APEX|AI")
	bool bCelbaErt = false;

	// A tananyag FollowTrackSpline függvénye C++-ban, Blueprintből is hívható:
	// tangent (World) -> Normalize -> x LookaheadCm -> + autópozíció ->
	// Find Location Closest (World) -> Find Look At Rotation ->
	// Delta Rotator (relatív szög!) -> Yaw -> Map Range Clamped
	// -90..90 -> -1..1. Visszaadja a kormányértéket, nem alkalmazza.
	UFUNCTION(BlueprintCallable, Category = "APEX|AI")
	float FollowTrackSpline(float LookaheadCm, float OldalOffsetCm) const;

	// Sebességfüggő lookahead aktuális értéke cm-ben (HUD/debug).
	UFUNCTION(BlueprintPure, Category = "APEX|AI")
	float SzamolLookaheadCm() const;

protected:
	virtual void BeginPlay() override;

private:
	// A vezérelt autó (possesskor töltődik).
	TObjectPtr<AApexVehiclePawn> SajatAuto;

	// Aktuális oldaloffset (előzés/elkerülés simán változtatja).
	float AktualisOffsetCm = 0.0f;

	// Cél offset, ami felé az aktuális offset simán tart.
	float CelOffsetCm = 0.0f;

	// Előzés hátralévő ideje másodpercben.
	float ElozesIdoHatravan = 0.0f;

	// Spline-keresés újrapróbálása, ha BeginPlay-kor még nem volt a szinten.
	float SplineKeresesIdozito = 0.0f;

	// Spline-követés egy képkockája: kormány, gáz, fék kiszámítása és alkalmazása.
	void KovessSpline(float DeltaSeconds);

	// Görbület alapján célsebesség km/h-ban az előttünk lévő szakaszra.
	float SzamolCelSebessegKmh(float SplineTavolsagCm, float SebessegKmh) const;

	// Raycast előre: van-e autó előttünk, és milyen messze (cm). -1 = nincs.
	float MerjAutoElottunk(float HatoTavolsagCm, AApexVehiclePawn*& TalaltAuto) const;

	// Ütközéselkerülés: oldalirányú raycastok alapján offset-korrekció.
	float SzamolElkerulesiOffset() const;
};
