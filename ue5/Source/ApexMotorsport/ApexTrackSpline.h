// APEX Motorsport — pályaspline (ideális ív / racing line).
// Zárt hurok a pálya középvonala mentén: az AI ezt követi, a GameMode ebből
// számolja a pozíciót, a checkpointok ehhez igazodnak.
// Tananyag: BP_TrackSpline (Actor + Spline Component, zárt hurok, Alt+húzás pontok).
#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Components/SplineComponent.h"
#include "ApexTrackSpline.generated.h"

UCLASS(Blueprintable, meta = (DisplayName = "APEX Pályaspline"))
class APEXMOTORSPORT_API AApexTrackSpline : public AActor
{
	GENERATED_BODY()

public:
	AApexTrackSpline();

	// A spline komponens (editorban Alt+húzással adhatók hozzá pontok).
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "APEX|Palya")
	TObjectPtr<USplineComponent> Spline;

	// A pálya neve (pl. "Suzuka", "Singapore"), HUD/menü célra.
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Palya")
	FString PalyaNev = TEXT("APEX Pálya");

	// Az út fél szélessége cm-ben: az AI előzési/elkerülési offsetje ehhez igazodik.
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Palya", meta = (ClampMin = "100.0"))
	float UtFelSzelessegCm = 700.0f;

	// A rajt/cél vonal spline menti távolsága cm-ben a spline 0 pontjától.
	// Ha a spline 0 pontja maga a rajtvonal, maradjon 0. A GameMode ebből
	// tudja, hogy a rajtrácson a vonal mögött álló autó még nem kezdte meg
	// a kört (különben a spline-távolsága ~pályahossz lenne, és tévesen
	// a mezőny élére kerülne a pozíciószámításban).
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Palya", meta = (ClampMin = "0.0"))
	float RajtTavolsagCm = 0.0f;

	// A spline teljes hossza cm-ben (egy kör hossza).
	UFUNCTION(BlueprintPure, Category = "APEX|Palya")
	float GetPalyaHosszCm() const;

	// Adott világpozícióhoz legközelebbi pont a spline-on.
	UFUNCTION(BlueprintPure, Category = "APEX|Palya")
	FVector GetLegkozelebbiPont(const FVector& VilagPozicio) const;

	// Adott világpozíció spline menti távolsága cm-ben a rajtvonaltól (0..pályahossz).
	// Ebből számol a GameMode pozíciót és körhaladást.
	UFUNCTION(BlueprintPure, Category = "APEX|Palya")
	float GetSplineTavolsagPoziciohoz(const FVector& VilagPozicio) const;

	// Pozíció a spline mentén adott távolságnál, oldalirányú eltolással (racing line offset).
	// Pozitív offset = a menetirány szerinti jobb oldal.
	UFUNCTION(BlueprintPure, Category = "APEX|Palya")
	FVector GetRacingLinePozicio(float TavolsagCm, float OldalOffsetCm) const;

	// Menetirány (egységvektor) a spline mentén adott távolságnál.
	UFUNCTION(BlueprintPure, Category = "APEX|Palya")
	FVector GetIranyTavolsagnal(float TavolsagCm) const;

	// Jobb irány (egységvektor) a spline mentén adott távolságnál, offset-számításhoz.
	UFUNCTION(BlueprintPure, Category = "APEX|Palya")
	FVector GetJobbIranyTavolsagnal(float TavolsagCm) const;

	// Görbület mértéke fokban: a jelenlegi és az elöl lévő irány szögeltérése.
	// Az AI ebből dönt gáz/fék kérdésben (nagyobb görbület = lassabb kanyar).
	UFUNCTION(BlueprintPure, Category = "APEX|Palya")
	float GetGorbulesFok(float TavolsagCm, float EloreNezesCm) const;

	// Távolság normalizálása a zárt hurokra (túlcsordulás kezelése kör végén).
	UFUNCTION(BlueprintPure, Category = "APEX|Palya")
	float NormalizaltTavolsag(float TavolsagCm) const;

	// A pálya iránya (tangent, egységvektor, World) a világpozícióhoz
	// legközelebbi spline-pontban. Tananyag: Find Tangent Closest to
	// World Location, Coordinate Space = World (08:17).
	UFUNCTION(BlueprintPure, Category = "APEX|Palya")
	FVector GetTangentLegkozelebbiPont(const FVector& VilagPozicio) const;

	// A tananyag FollowTrackSpline célpontja egy lépésben:
	//   tangent (World) -> Normalize -> x LookaheadCm (alap 500)
	//   -> + autópozíció -> Find Location Closest to World Location (World).
	// APEX bővítés: az OldalOffsetCm a célpontot a racing line oldalára
	// tolja (előzés/elkerülés), az út fél szélességén belül korlátozva.
	UFUNCTION(BlueprintPure, Category = "APEX|Palya")
	FVector GetLookaheadCelPont(const FVector& AutoPozicio, float LookaheadCm, float OldalOffsetCm) const;

	// Világpozíció előjeles távolsága a rajtvonaltól a spline mentén:
	// 0..pályahossz, a rajtvonal mögött közel pályahossznyi érték.
	UFUNCTION(BlueprintPure, Category = "APEX|Palya")
	float GetRelativTavolsagRajtTol(const FVector& VilagPozicio) const;

	// Legnagyobb irányváltozás fokban az előttünk lévő szakaszon, szakaszonként
	// mérve. Az egyszeri GetGorbulesFok S-kanyarban alulbecsül (a két ív
	// kioltja egymást), ezért az AI fékezéséhez ez a mérték kell.
	UFUNCTION(BlueprintPure, Category = "APEX|Palya")
	float GetMaxGorbulesFok(float TavolsagCm, float EloreNezesCm, float LepesCm = 1000.0f) const;

	// Spline ellenőrzése: zárt hurok, elég pont, nem nulla hossz.
	// Hibánál LogTemp Error/Warning és false (editorban javítandó).
	UFUNCTION(BlueprintCallable, Category = "APEX|Palya")
	bool EllenorizdSpline() const;

protected:
	virtual void BeginPlay() override;
};
