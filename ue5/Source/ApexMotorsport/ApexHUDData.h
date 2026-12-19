// APEX Motorsport — magyar HUD adatszerkezet.
// A HUD widget (UMG/Blueprint) minden képkockában ebből az egy structból olvas,
// így a megjelenítés és a játéklogika szétválik egymástól.
#pragma once

#include "CoreMinimal.h"
#include "ApexHUDData.generated.h"

// Versenyállapot a HUD számára (visszaszámlálás, futó verseny, cél).
UENUM(BlueprintType)
enum class EApexRaceState : uint8
{
	Varakozas        UMETA(DisplayName = "Várakozás"),
	Visszaszamlalas  UMETA(DisplayName = "Visszaszámlálás"),
	Fut              UMETA(DisplayName = "Fut"),
	CelbaErt         UMETA(DisplayName = "Célba ért"),
	Vege             UMETA(DisplayName = "Vége")
};

// Egyetlen képkocka összes HUD-adata. A GameMode tölti ki a játékos autójára.
USTRUCT(BlueprintType)
struct FApexHUDData
{
	GENERATED_BODY()

	// --- Sebesség és hajtáslánc ---

	// Pillanatnyi sebesség km/h-ban (HUD fő száma).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	float SebessegKmh = 0.0f;

	// Aktuális fokozat: -1 = hátramenet (R), 0 = üres (N), 1.. = előremeneti fokozat.
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	int32 Fokozat = 0;

	// Motorfordulatszám (RPM) a fordulatszám-mérőhöz.
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	float FordulatszamRPM = 0.0f;

	// Maximális fordulatszám (RPM), a mérő skálázásához.
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	float MaxFordulatszamRPM = 0.0f;

	// Gázpedál-állás 0..1 (pedálsáv a HUD-on).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	float Gazallas = 0.0f;

	// Fékpedál-állás 0..1.
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	float Fekallas = 0.0f;

	// Kormányállás -1 (bal) .. 1 (jobb).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	float Kormanyallas = 0.0f;

	// --- Versenyállás ---

	// Aktuális kör (1-től számolva).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	int32 Kor = 1;

	// A verseny összes köre.
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	int32 OsszesKor = 0;

	// Aktuális pozíció a mezőnyben (1 = vezető).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	int32 Pozicio = 1;

	// A mezőny létszáma.
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	int32 MezonyLetszam = 1;

	// Aktuális szektor (1..3).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	int32 Szektor = 1;

	// Delta a legjobb körhöz képest másodpercben (negatív = gyorsabb, zöld).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	float DeltaMasodperc = 0.0f;

	// Aktuális köridő másodpercben.
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	float AktualisKorido = 0.0f;

	// Legjobb köridő másodpercben (0 = még nincs).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	float LegjobbKorido = 0.0f;

	// Utolsó köridő másodpercben (0 = még nincs).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	float UtolsoKorido = 0.0f;

	// Hátralévő visszaszámlálás másodpercben (rajt előtt).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	float VisszaszamlalasHatravan = 0.0f;

	// A verseny állapota.
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	EApexRaceState VersenyAllapot = EApexRaceState::Varakozas;

	// --- Autóállapot ---

	// Gumikopás 0..1 (0 = új gumi, 1 = teljesen elkopott).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	float Gumikopas = 0.0f;

	// Üzemanyagszint 0..1 (1 = tele tank).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	float UzemanyagSzint = 1.0f;

	// Sérülés mértéke 0..1 (0 = ép, 1 = totálkáros).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	float Serules = 0.0f;

	// DRS (hátsó szárny nyitva) aktív-e.
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	bool bDRSAktiv = false;

	// DRS használható-e éppen (zónában van és elég közel az előtte lévőhöz).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	bool bDRSElerheto = false;

	// ERS akkumulátor töltöttsége 0..1.
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	float ERSToltottseg = 1.0f;

	// ERS rásegítés éppen aktív-e.
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	bool bERSAktiv = false;

	// Nitro töltöttsége 0..1 (utcai/árkád osztályoknál).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	float NitroToltottseg = 1.0f;

	// Nitro éppen aktív-e.
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	bool bNitroAktiv = false;

	// Boxkiállás szükséges-e (kopott gumi / kevés üzemanyag / sérülés).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	bool bBoxKiallasSzukseges = false;

	// --- Különbségek és szektorok (APEX bővítés) ---

	// Versenyző neve és pályanév (HUD fejléc / eredménylista).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	FString VersenyzoNev;

	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	FString PalyaNev;

	// Eltelt versenyidő másodpercben (rajttól).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	float VersenyIdo = 0.0f;

	// Különbség az előttünk / mögöttünk lévő autóhoz cm-ben, spline-haladás
	// alapján. -1 = nincs ilyen autó (vezetünk / utolsók vagyunk).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	float KulonbozetElotteCm = -1.0f;

	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	float KulonbozetMogotteCm = -1.0f;

	// Szektoridők az aktuális körben (index 0..2, 0 = még nem zárult).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	TArray<float> SzektorIdok;

	// Az utolsó lezárt kör szektoridejei (körzáráskor nem vesznek el).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	TArray<float> UtolsoKorSzektorIdok;

	// A következő elvárt checkpoint sorszáma (-1 = nincs / célba ért).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	int32 KovetkezoCheckpointSorszam = -1;

	// A játékos célba ért-e, és ha igen, milyen versenyidővel.
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	bool bJatekosCelbaErt = false;

	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	float CelIdo = 0.0f;

	// Korai rajt jelzése: gázadás a visszaszámlálás alatt (büntetés alapja).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	bool bKoraiRajt = false;

	// Boxba hívás kérve (B billentyű), kamera mód (0=chase, 1=cockpit, 2=TV).
	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	bool bBoxbaHivas = false;

	UPROPERTY(BlueprintReadOnly, Category = "APEX|HUD")
	int32 KameraMod = 0;
};

// Segédfüggvények a HUD szöveges megjelenítéséhez.
namespace ApexHUD
{
	// Fokozat kiírása: -1 -> "R", 0 -> "N", egyébként a szám.
	inline FString FokozatSzoveg(int32 Fokozat)
	{
		if (Fokozat < 0)
		{
			return TEXT("R");
		}
		if (Fokozat == 0)
		{
			return TEXT("N");
		}
		return FString::FromInt(Fokozat);
	}

	// Köridő formázása "1:23.456" alakban. 0 vagy negatív értékre "--:--.---".
	// Ezredmásodpercre kerekítve számolunk, különben 59.9996-ból "0:60.000"
	// lenne a kiírásban.
	inline FString KoridoSzoveg(float Masodperc)
	{
		if (Masodperc <= 0.0f)
		{
			return TEXT("--:--.---");
		}
		const int32 OsszesEzred = FMath::RoundToInt(Masodperc * 1000.0f);
		const int32 Perc = OsszesEzred / 60000;
		const int32 MasodpercResz = (OsszesEzred % 60000) / 1000;
		const int32 EzredResz = OsszesEzred % 1000;
		return FString::Printf(TEXT("%d:%02d.%03d"), Perc, MasodpercResz, EzredResz);
	}

	// Pozíció kiírása: "POZÍCIÓ 3/20".
	inline FString PozicioSzoveg(int32 Pozicio, int32 MezonyLetszam)
	{
		return FString::Printf(TEXT("POZÍCIÓ %d/%d"), Pozicio, MezonyLetszam);
	}

	// Kör kiírása: "KÖR 2/3".
	inline FString KorSzoveg(int32 Kor, int32 OsszesKor)
	{
		return FString::Printf(TEXT("KÖR %d/%d"), Kor, OsszesKor);
	}

	// Sebesség kiírása: "SEBESSÉG 287 km/h".
	inline FString SebessegSzoveg(float SebessegKmh)
	{
		return FString::Printf(TEXT("SEBESSÉG %d km/h"), FMath::RoundToInt(SebessegKmh));
	}

	// Különbség kiírása méterben: "+42 m" / "--" ha nincs autó arra.
	inline FString KulonbozetSzoveg(float KulonbozetCm)
	{
		if (KulonbozetCm < 0.0f)
		{
			return TEXT("--");
		}
		return FString::Printf(TEXT("+%d m"), FMath::RoundToInt(KulonbozetCm / 100.0f));
	}

	// Versenyállapot magyar felirata a HUD visszaszámláló/üzenet mezőjéhez.
	inline FString AllapotSzoveg(EApexRaceState Allapot, float VisszaszamlalasHatravan)
	{
		switch (Allapot)
		{
		case EApexRaceState::Visszaszamlalas:
			return FString::FromInt(FMath::Max(FMath::CeilToInt(VisszaszamlalasHatravan), 0));
		case EApexRaceState::Fut:
			return TEXT("RAJT!");
		case EApexRaceState::CelbaErt:
			return TEXT("CÉLBA ÉRTÉL!");
		case EApexRaceState::Vege:
			return TEXT("VÉGE");
		case EApexRaceState::Varakozas:
		default:
			return TEXT("VÁRAKOZÁS");
		}
	}

	// Delta formázása előjellel, pl. "-0.342" / "+1.205".
	inline FString DeltaSzoveg(float DeltaMasodperc)
	{
		return FString::Printf(TEXT("%+.3f"), DeltaMasodperc);
	}
}
