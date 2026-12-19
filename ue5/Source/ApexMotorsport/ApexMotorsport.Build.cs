// APEX Motorsport — fő játékmodul build szabályai.
using UnrealBuildTool;

public class ApexMotorsport : ModuleRules
{
	public ApexMotorsport(ReadOnlyTargetRules Target) : base(Target)
	{
		// Explicit include path-ok használata (UE5 ajánlott mód).
		PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;

		// Publikus függőségek: ezek fejlécfájljait a modul kódja közvetlenül használja.
		PublicDependencyModuleNames.AddRange(new string[]
		{
			"Core",               // alap típusok (FVector, FString, ...)
			"CoreUObject",        // UCLASS / UPROPERTY rendszer
			"Engine",             // AActor, APawn, USplineComponent, ...
			"InputCore",          // billentyűzet/kontroller bemenet
			"EnhancedInput",      // UE5 Enhanced Input rendszer
			"ChaosVehiclesCore",  // Chaos járműfizika magja
			"ChaosVehicles",      // AWheeledVehiclePawn, UChaosWheeledVehicleMovementComponent
			"AIModule",           // AAIController
			"GameplayTasks",      // AI feladatok (AAIController függősége)
			"Niagara",            // részecske-effektek (spray, szikra, tűzijáték)
			"MetasoundEngine",    // MetaSounds hangrendszer
			"UMG",                // HUD widgetek
			"Slate",
			"SlateCore"
		});

		// Privát függőségek: csak a .cpp fájlokban kellenek.
		PrivateDependencyModuleNames.AddRange(new string[]
		{
			"PhysicsCore"         // fizikai anyagok, ütközési csatornák
		});
	}
}
