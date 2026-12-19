// APEX Motorsport — fő játékmodul implementációja.
#include "ApexMotorsport.h"

#define LOCTEXT_NAMESPACE "FApexMotorsportModule"

void FApexMotorsportModule::StartupModule()
{
	// Ide kerülhet a modul induláskori inicializálása
	// (pl. saját log kategóriák, konzolparancsok regisztrálása).
	UE_LOG(LogTemp, Log, TEXT("APEX Motorsport modul betöltve."));
}

void FApexMotorsportModule::ShutdownModule()
{
	// Ide kerülhet a modul leállításkori takarítása.
	UE_LOG(LogTemp, Log, TEXT("APEX Motorsport modul leállítva."));
}

#undef LOCTEXT_NAMESPACE

// A modul regisztrálása az UE5 modulrendszerébe.
// A második paraméternek egyeznie kell a .Build.cs modul nevével.
IMPLEMENT_PRIMARY_GAME_MODULE(FApexMotorsportModule, ApexMotorsport, "ApexMotorsport");
