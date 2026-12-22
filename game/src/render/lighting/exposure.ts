/**
 * Expozíció-vezérlő (W11 4.1, T-W11-01 gépi része).
 *
 * Szabályok:
 * - kézi alapérték (EV) preset/pálya szinten, választható automata
 *   korrekció legfeljebb ±1 fényérték tartományban;
 * - az alkalmazkodás sebessége világosodásra és sötétedésre külön adat;
 * - kameramód-váltáskor nincs expozíció-ugrás (az állapot megmarad);
 * - a kiírt érték mindig véges: nem véges bemenetre az előző érték marad
 *   (a legacy védtelen `toneMappingExposure = exposureSm` hibájának
 *   ellenpontja, DEF-005 köre).
 *
 * A mérés (kép közepe, HUD és égbolt felső része nélkül) GPU-oldali;
 * itt a korrekció-számítás és az állapotgép tiszta, CPU-n tesztelhető.
 */
import type { LightingPreset } from './types';

export interface ExposureConfig {
  readonly baseEv: number;
  /** Automata tartomány ±EV; 0 = kikapcsolva, 1 fölé vágva. */
  readonly autoRangeEv: number;
  readonly brightenEvPerSec: number;
  readonly darkenEvPerSec: number;
}

export function exposureConfigFromPreset(preset: LightingPreset): ExposureConfig {
  return {
    baseEv: preset.exposureEv,
    autoRangeEv: preset.autoExposureRangeEv,
    brightenEvPerSec: preset.autoBrightenEvPerSec,
    darkenEvPerSec: preset.autoDarkenEvPerSec,
  };
}

/**
 * Mért középtónus-fénysűrűségből kívánt korrekció EV-ben:
 * `log2(cél / mért)`, a ±tartományra vágva. Nem véges vagy nem pozitív
 * bemenetre `null` (a hívó az előző értéket tartja).
 */
export function correctionFromMeteredLuma(
  meteredLuma: number,
  targetLuma: number,
  autoRangeEv: number,
): number | null {
  if (!Number.isFinite(meteredLuma) || meteredLuma <= 0) return null;
  if (!Number.isFinite(targetLuma) || targetLuma <= 0) return null;
  if (!Number.isFinite(autoRangeEv) || autoRangeEv < 0) return null;
  const range = Math.min(autoRangeEv, 1);
  const raw = Math.log2(targetLuma / meteredLuma);
  return Math.min(range, Math.max(-range, raw));
}

export class ExposureController {
  private baseEv: number;
  private readonly autoRangeEv: number;
  private readonly brightenEvPerSec: number;
  private readonly darkenEvPerSec: number;
  private correctionEv = 0;

  constructor(config: ExposureConfig) {
    if (!Number.isFinite(config.baseEv)) {
      throw new Error(`Expozíció-alapérték nem véges: ${config.baseEv}`);
    }
    for (const [name, value] of [
      ['brightenEvPerSec', config.brightenEvPerSec],
      ['darkenEvPerSec', config.darkenEvPerSec],
    ] as const) {
      if (!Number.isFinite(value) || value <= 0) {
        throw new Error(`Expozíció-sebesség (${name}) nem pozitív véges: ${value}`);
      }
    }
    if (!Number.isFinite(config.autoRangeEv) || config.autoRangeEv < 0) {
      throw new Error(`Automata tartomány érvénytelen: ${config.autoRangeEv}`);
    }
    this.baseEv = config.baseEv;
    // A ±1 EV kemény korlát (W11 4.1), adatból sem léphető túl.
    this.autoRangeEv = Math.min(config.autoRangeEv, 1);
    this.brightenEvPerSec = config.brightenEvPerSec;
    this.darkenEvPerSec = config.darkenEvPerSec;
  }

  /** Aktuális automata korrekció EV-ben, mindig a ±tartományban. */
  get autoCorrectionEv(): number {
    return this.correctionEv;
  }

  /** Teljes expozíció EV-ben; konstrukció szerint véges. */
  get totalEv(): number {
    return this.baseEv + this.correctionEv;
  }

  /** Lineáris expozíció-szorzó: 2^EV, véges. */
  get multiplier(): number {
    return 2 ** this.totalEv;
  }

  /**
   * Egy lépés a kívánt korrekció felé. A sebesség iránya: ha a korrekció
   * nő, a kép világosodik (`brightenEvPerSec`); ha csökken, sötétedik
   * (`darkenEvPerSec`). Nem véges cél vagy időlépés esetén az előző
   * érték marad (nincs ugrás, nincs NaN a kimeneten).
   */
  update(dtSec: number, desiredCorrectionEv: number): number {
    if (!Number.isFinite(dtSec) || dtSec <= 0) return this.totalEv;
    if (!Number.isFinite(desiredCorrectionEv)) return this.totalEv;
    const target = Math.min(this.autoRangeEv, Math.max(-this.autoRangeEv, desiredCorrectionEv));
    const delta = target - this.correctionEv;
    if (delta === 0) return this.totalEv;
    const speed = delta > 0 ? this.brightenEvPerSec : this.darkenEvPerSec;
    const step = Math.sign(delta) * Math.min(Math.abs(delta), speed * dtSec);
    this.correctionEv += step;
    return this.totalEv;
  }

  /**
   * Kameramód-váltás (W11 4.1): az expozíció-állapot szándékosan
   * változatlan — nincs ugrás chase/cockpit/hood váltáskor.
   */
  onCameraModeSwitch(): number {
    return this.totalEv;
  }

  /**
   * Új kézi alapérték (preset- vagy pályaváltás). Az automata korrekció
   * megmarad; nem véges alapérték elutasítva, az előző marad.
   */
  setBaseEv(baseEv: number): number {
    if (Number.isFinite(baseEv)) this.baseEv = baseEv;
    return this.totalEv;
  }
}
