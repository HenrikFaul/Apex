// APEX Motorsport — checkpoint kapu (Track Gate).
// A kapuk láncot alkotnak: minden kapu a következőre mutat (Next Marker),
// így a GameMode tudja, sorrendben halad-e az autó, és mikor ér körbe.
// Tananyag: Track Gate checkpointok sorrendben, Hidden in Game beállítással.
#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "ApexCheckpoint.generated.h"

class UBoxComponent;
class AApexCheckpoint;
class AApexVehiclePawn;

// Esemény: egy autó áthaladt ezen a kapun.
DECLARE_DYNAMIC_MULTICAST_DELEGATE_TwoParams(FApexCheckpointEsemeny,
	AApexCheckpoint*, Checkpoint, AApexVehiclePawn*, Jarmu);

UCLASS(Blueprintable, meta = (DisplayName = "APEX Checkpoint"))
class APEXMOTORSPORT_API AApexCheckpoint : public AActor
{
	GENERATED_BODY()

public:
	AApexCheckpoint();

	// Az ütközésérzékelő doboz (az úton keresztben elhelyezve, Hidden in Game).
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "APEX|Checkpoint")
	TObjectPtr<UBoxComponent> ErzekeloDoboz;

	// A következő kapu a láncban (Next Marker). A lánc ZÁRT hurok:
	// az utolsó kapu a rajt/célra mutat, a rajt/cél pedig az első kapura.
	// Így körönként ugyanaz a sorrend érvényesül, üres Next Marker
	// sehol nem lehet (a GameMode induláskor végigellenőrzi a láncot).
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Checkpoint",
		meta = (DisplayName = "Next Marker"))
	TObjectPtr<AApexCheckpoint> NextMarker;

	// Csak menetirányú áthaladás számít-e. A kapu Actor Forward iránya
	// (X tengely) a verseny haladási irányába mutasson az editorban;
	// visszafelé áthaladva a kapu nem érvényesül (levágás elleni védelem).
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Checkpoint")
	bool bCsakEloreIranyban = true;

	// A kapu sorszáma a pályán (0 = rajt/cél vonal).
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Checkpoint")
	int32 Sorszam = 0;

	// Melyik szektor vége ez a kapu (1..3). 0 = nem szektorhatár.
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Checkpoint",
		meta = (ClampMin = "0", ClampMax = "3"))
	int32 SzektorVege = 0;

	// Ez a kapu a rajt/cél vonal-e (áthaladáskor kör zárul).
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Checkpoint")
	bool bRajtCelVonal = false;

	// DRS-érzékelő pont-e (itt dől el, ki kap DRS-t a következő zónára).
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "APEX|Checkpoint")
	bool bDRSErzekeloPont = false;

	// Áthaladási esemény, a GameMode erre iratkozik fel.
	UPROPERTY(BlueprintAssignable, Category = "APEX|Checkpoint")
	FApexCheckpointEsemeny OnJarmuAthaladt;

protected:
	virtual void BeginPlay() override;

	// Átfedés kezdete: ha APEX jármű lépett be, eseményt küldünk.
	UFUNCTION()
	void OnDobozAtfedesKezdete(UPrimitiveComponent* AtfedettKomponens, AActor* MasikActor,
		UPrimitiveComponent* MasikKomponens, int32 MasikTestIndex, bool bAblakbolJott,
		const FHitResult& Talalat);
};
