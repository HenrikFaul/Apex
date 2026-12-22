import { describe, expect, it } from 'vitest';
import {
  LIGHTING_PRESETS,
  colorTempToLinearRgb,
  presetById,
  validatePreset,
} from '../../src/render/lighting/presets';
import {
  ExposureController,
  correctionFromMeteredLuma,
  exposureConfigFromPreset,
} from '../../src/render/lighting/exposure';
import {
  GREY_DAY_TARGET_MAX_SRGB,
  GREY_DAY_TARGET_MIN_SRGB,
  greyDisplaySrgb,
  illuminanceRangeForDayGreyTarget,
  linearToSrgb255,
  srgb255ToLinear,
} from '../../src/render/lighting/calibration';

describe('napszak-presetek (W11 4.2)', () => {
  it('mind az öt preset megvan, egyedi azonosítóval', () => {
    expect(LIGHTING_PRESETS.map((p) => p.id)).toEqual([
      'day-clear',
      'overcast',
      'golden-hour',
      'dusk',
      'night-city',
    ]);
  });

  it('minden preset átmegy a validátoron', () => {
    for (const preset of LIGHTING_PRESETS) {
      expect(validatePreset(preset), preset.id).toEqual([]);
    }
  });

  it('HDRI őszintén jelölve: nincs licencelt asset, nincs hamis azonosító', () => {
    for (const preset of LIGHTING_PRESETS) {
      expect(preset.hdriStatus).toBe('not-acquired');
      expect(preset.hdriAssetId).toBeNull();
    }
  });

  it('napirány egységvektor, automata tartomány legfeljebb ±1 EV', () => {
    for (const preset of LIGHTING_PRESETS) {
      expect(Math.hypot(...preset.sunDirection)).toBeCloseTo(1, 3);
      expect(preset.autoExposureRangeEv).toBeLessThanOrEqual(1);
      expect(preset.autoBrightenEvPerSec).toBeGreaterThan(0);
      expect(preset.autoDarkenEvPerSec).toBeGreaterThan(0);
      expect(preset.autoBrightenEvPerSec).not.toBe(preset.autoDarkenEvPerSec);
    }
  });

  it('nappali szürke-cél a 110–128 sávban, a többi rögzített célértékkel', () => {
    const day = presetById('day-clear');
    expect(day.greyTargetSrgb - day.greyToleranceSrgb).toBeGreaterThanOrEqual(
      GREY_DAY_TARGET_MIN_SRGB,
    );
    expect(day.greyTargetSrgb + day.greyToleranceSrgb).toBeLessThanOrEqual(
      GREY_DAY_TARGET_MAX_SRGB,
    );
    for (const preset of LIGHTING_PRESETS) {
      expect(preset.greyToleranceSrgb).toBeLessThanOrEqual(9);
    }
  });

  it('validátor hibás mintákat fog', () => {
    const day = presetById('day-clear');
    expect(validatePreset({ ...day, sunDirection: [2, 0, 0] }).length).toBeGreaterThan(0);
    expect(validatePreset({ ...day, autoExposureRangeEv: 1.5 }).length).toBeGreaterThan(0);
    expect(validatePreset({ ...day, sunColorTempK: Number.NaN }).length).toBeGreaterThan(0);
    expect(validatePreset({ ...day, hdriStatus: 'licensed' }).length).toBeGreaterThan(0);
    expect(() => presetById('nope' as never)).toThrow();
  });

  it('színhőmérséklet: meleg fény vöröses, hideg kékes, tartományon kívül hiba', () => {
    const warm = colorTempToLinearRgb(3200);
    const cold = colorTempToLinearRgb(7000);
    expect(warm[0]).toBeGreaterThan(warm[2]);
    expect(cold[2]).toBeGreaterThanOrEqual(cold[0]);
    expect(Math.max(...warm)).toBeCloseTo(1, 6);
    expect(() => colorTempToLinearRgb(500)).toThrow();
    expect(() => colorTempToLinearRgb(Number.NaN)).toThrow();
  });
});

describe('kalibrációs konvenció számai (W11 4.1, W11-G2 gépi része)', () => {
  it('18% szürke egységnyi megvilágítással 0 EV-n a 110–128 sávba esik', () => {
    const value = greyDisplaySrgb(1, 0);
    expect(value).toBeGreaterThanOrEqual(GREY_DAY_TARGET_MIN_SRGB);
    expect(value).toBeLessThanOrEqual(GREY_DAY_TARGET_MAX_SRGB);
    expect(value).toBeCloseTo(117.6, 0);
  });

  it('a cél-sávhoz tartozó megvilágítás-sáv rögzített szám', () => {
    const range = illuminanceRangeForDayGreyTarget();
    expect(range.min).toBeCloseTo(0.866, 2);
    expect(range.max).toBeCloseTo(1.199, 2);
    expect(greyDisplaySrgb(range.min, 0)).toBeCloseTo(110, 0);
    expect(greyDisplaySrgb(range.max, 0)).toBeCloseTo(128, 0);
  });

  it('sRGB oda-vissza konzisztens, expozíció monoton', () => {
    expect(linearToSrgb255(srgb255ToLinear(119))).toBeCloseTo(119, 1);
    expect(greyDisplaySrgb(1, 1)).toBeGreaterThan(greyDisplaySrgb(1, 0));
    expect(() => greyDisplaySrgb(Number.NaN, 0)).toThrow();
  });
});

describe('expozíció-vezérlő (W11 4.1)', () => {
  const config = {
    baseEv: 0.2,
    autoRangeEv: 1,
    brightenEvPerSec: 0.5,
    darkenEvPerSec: 1.0,
  };

  it('automata korrekció a ±1 EV tartományban marad szélsőséges célra is', () => {
    const c = new ExposureController(config);
    for (let i = 0; i < 600; i += 1) c.update(1 / 60, 50);
    expect(c.autoCorrectionEv).toBe(1);
    for (let i = 0; i < 600; i += 1) c.update(1 / 60, -50);
    expect(c.autoCorrectionEv).toBe(-1);
    expect(Number.isFinite(c.totalEv)).toBe(true);
    expect(Number.isFinite(c.multiplier)).toBe(true);
  });

  it('külön világosodási és sötétedési sebesség', () => {
    const brightening = new ExposureController(config);
    brightening.update(0.5, 1);
    expect(brightening.autoCorrectionEv).toBeCloseTo(0.25, 6);
    const darkening = new ExposureController(config);
    darkening.update(0.5, -1);
    expect(darkening.autoCorrectionEv).toBeCloseTo(-0.5, 6);
  });

  it('nem véges bemenetre az előző érték marad, a kimenet véges', () => {
    const c = new ExposureController(config);
    c.update(0.5, 1);
    const before = c.totalEv;
    expect(c.update(0.5, Number.NaN)).toBe(before);
    expect(c.update(Number.NaN, -1)).toBe(before);
    expect(c.update(-1, -1)).toBe(before);
    expect(c.setBaseEv(Number.POSITIVE_INFINITY)).toBe(before);
    expect(Number.isFinite(c.multiplier)).toBe(true);
  });

  it('kameramód-váltáskor nincs expozíció-ugrás', () => {
    const c = new ExposureController(config);
    c.update(0.5, 1);
    const before = c.totalEv;
    expect(c.onCameraModeSwitch()).toBe(before);
    expect(c.autoCorrectionEv).toBeCloseTo(0.25, 6);
  });

  it('1 EV fölötti automata tartomány keményen vágva, érvénytelen config hiba', () => {
    const c = new ExposureController({ ...config, autoRangeEv: 3 });
    for (let i = 0; i < 600; i += 1) c.update(1 / 60, 3);
    expect(c.autoCorrectionEv).toBe(1);
    expect(() => new ExposureController({ ...config, baseEv: Number.NaN })).toThrow();
    expect(() => new ExposureController({ ...config, brightenEvPerSec: 0 })).toThrow();
  });

  it('presetből épített config és mért fénysűrűségből számolt korrekció', () => {
    const fromPreset = exposureConfigFromPreset(presetById('golden-hour'));
    expect(fromPreset.baseEv).toBe(0.2);
    expect(correctionFromMeteredLuma(0.18, 0.18, 1)).toBe(0);
    expect(correctionFromMeteredLuma(0.09, 0.18, 1)).toBe(1);
    expect(correctionFromMeteredLuma(0.72, 0.18, 1)).toBe(-1);
    expect(correctionFromMeteredLuma(Number.NaN, 0.18, 1)).toBeNull();
    expect(correctionFromMeteredLuma(0, 0.18, 1)).toBeNull();
  });
});
