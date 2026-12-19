// APEX Motorsport — fő játékmodul fejlécfájlja.
#pragma once

#include "CoreMinimal.h"
#include "Modules/ModuleManager.h"

// A játékmodul osztálya. Az UE5 induláskor ezt példányosítja.
class FApexMotorsportModule : public IModuleInterface
{
public:
	// Modul betöltésekor hívódik (játék/editor indulás).
	virtual void StartupModule() override;

	// Modul leállításakor hívódik (játék/editor kilépés).
	virtual void ShutdownModule() override;
};
