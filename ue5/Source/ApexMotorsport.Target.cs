// APEX Motorsport — játék (Game) target definíció.
// Ez a fájl mondja meg az UnrealBuildTool-nak, hogyan építse fel a futtatható játékot.
using UnrealBuildTool;
using System.Collections.Generic;

public class ApexMotorsportTarget : TargetRules
{
	public ApexMotorsportTarget(TargetInfo Target) : base(Target)
	{
		// Játék target: ez kerül csomagolásra (Shipping/Development build).
		Type = TargetType.Game;

		// UE5 alapértelmezett build-beállítások használata.
		DefaultBuildSettings = BuildSettingsVersion.Latest;

		// A játék fő modulja.
		ExtraModuleNames.Add("ApexMotorsport");
	}
}
