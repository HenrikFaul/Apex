// APEX Motorsport — checkpoint kapu implementáció.
#include "ApexCheckpoint.h"
#include "ApexVehiclePawn.h"
#include "Components/BoxComponent.h"

AApexCheckpoint::AApexCheckpoint()
{
	// A kapu nem mozog, tick nem kell.
	PrimaryActorTick.bCanEverTick = false;

	// Érzékelő doboz: alapból az úton keresztben nyúló, magas kapu.
	// Editorban a mérete az útszélességhez igazítandó.
	ErzekeloDoboz = CreateDefaultSubobject<UBoxComponent>(TEXT("ErzekeloDoboz"));
	RootComponent = ErzekeloDoboz;
	// X = haladási irány (500 cm vastag: 340 km/h-nál 30 FPS mellett is
	// ~3,1 m/frame, vékonyabb kaput az autó átugorhatna két frame között),
	// Y = útszélesség irány (18 m), Z = magasság (6 m).
	ErzekeloDoboz->SetBoxExtent(FVector(250.0f, 900.0f, 300.0f));

	// Csak átfedést érzékel, fizikailag nem ütközik semmivel.
	ErzekeloDoboz->SetCollisionEnabled(ECollisionEnabled::QueryOnly);
	ErzekeloDoboz->SetCollisionObjectType(ECC_WorldDynamic);
	ErzekeloDoboz->SetCollisionResponseToAllChannels(ECR_Ignore);
	ErzekeloDoboz->SetCollisionResponseToChannel(ECC_Pawn, ECR_Overlap);
	ErzekeloDoboz->SetGenerateOverlapEvents(true);

	// Tananyag: a checkpoint játékban rejtve van (Hidden in Game),
	// csak az editorban látszik a beállításhoz.
	ErzekeloDoboz->SetHiddenInGame(true);
}

void AApexCheckpoint::BeginPlay()
{
	Super::BeginPlay();

	// Átfedési esemény bekötése.
	ErzekeloDoboz->OnComponentBeginOverlap.AddDynamic(this, &AApexCheckpoint::OnDobozAtfedesKezdete);

	// Figyelmeztetés, ha a lánc megszakadt. Zárt láncban a rajt/cél kapunak
	// is van Next Markere (az első checkpoint), ezért üres érték mindenhol hiba.
	if (!NextMarker)
	{
		UE_LOG(LogTemp, Warning,
			TEXT("APEX: A(z) %d. sorszámú checkpointnak nincs Next Markere! A zárt láncot az editorban kell összekötni (utolsó kapu -> rajt/cél -> első kapu)."),
			Sorszam);
	}
}

void AApexCheckpoint::OnDobozAtfedesKezdete(UPrimitiveComponent* AtfedettKomponens, AActor* MasikActor,
	UPrimitiveComponent* MasikKomponens, int32 MasikTestIndex, bool bAblakbolJott,
	const FHitResult& Talalat)
{
	// Csak APEX jármű áthaladása számít (díszletek, kamerák nem).
	AApexVehiclePawn* Jarmu = Cast<AApexVehiclePawn>(MasikActor);
	if (!Jarmu)
	{
		return;
	}

	// Irányellenőrzés: visszafelé (vagy keresztbe csúszva, hátrafelé
	// komponenssel) áthaladva a kapu nem számít. Közel álló autónál
	// (pl. reset után a kapuban) nem döntünk sebesség alapján.
	if (bCsakEloreIranyban)
	{
		const FVector Sebesseg = Jarmu->GetVelocity();
		if (Sebesseg.SizeSquared() > 100.0f
			&& FVector::DotProduct(Sebesseg.GetSafeNormal(), GetActorForwardVector()) <= 0.0f)
		{
			return;
		}
	}

	OnJarmuAthaladt.Broadcast(this, Jarmu);
}
