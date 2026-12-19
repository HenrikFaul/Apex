// APEX Motorsport — Editor target definíció.
// László Windows/RTX gépén az UE5 editor ezzel a targettel nyitja meg a projektet.
using UnrealBuildTool;
using System.Collections.Generic;

public class ApexMotorsportEditorTarget : TargetRules
{
	public ApexMotorsportEditorTarget(TargetInfo Target) : base(Target)
	{
		// Editor target: a szerkesztőben futó változat.
		Type = TargetType.Editor;

		// UE5 alapértelmezett build-beállítások használata.
		DefaultBuildSettings = BuildSettingsVersion.Latest;

		// A játék fő modulja (az editor ezt tölti be).
		ExtraModuleNames.Add("ApexMotorsport");
	}
}
