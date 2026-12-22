/**
 * AI v2 hibamodell és sajátállapot-tudatosság (W10 4.8, T-W10-09).
 *
 * Hibák: seedelt, ritka események a képesség és a nyomás (0,4 s-on
 * belül követő autó 10 s-nál tovább) függvényében. A hiba előzési
 * lehetőséget teremt, biztos ütközést soha nem okoz: forgalomban
 * (közeli autó elöl vagy mellett) a késői fékezés elmarad, és a
 * célsebesség-túllépés mértéke korlátozott (3–6%).
 *
 * Tudatosság: az AI a saját gumi- és üzemanyag-állapotát kizárólag a
 * műszerfal-interfészről olvassa (ugyanazt, amit a játékos lát, W10 6).
 * A célsebesség-profilt a tapadás-szorzó négyzetgyökével skálázza;
 * üzemanyaghiánynál gázelvétellel (lift-and-coast) takarékoskodik.
 * A gumi/üzemanyag rendszerek párhuzamos sávban készülnek: itt csak az
 * interfész és a vezetőoldali reakció van.
 */

import { Prng } from '../../core/prng';
import { clamp } from './types';

/** Saját műszerfal: csak az, amit a játékos is lát a saját autójáról. */
export interface OwnDashboard {
  /** Tapadás-szorzó hő és kopás alapján (1 = friss, optimális gumi). */
  readonly gripScale01: number;
  /** Kopás [0..1]. */
  readonly wear01: number;
  readonly fuelKg: number;
  /** Becsült fogyasztás [kg/kör] az utolsó körök alapján. */
  readonly fuelPerLapKg: number;
  readonly lapsRemaining: number;
}

export type MistakeKind = 'late-braking' | 'missed-apex';

export interface MistakeEvent {
  readonly kind: MistakeKind;
  /** Célsebesség-szorzó a hiba alatt (késői fékezés: 1,03–1,06). */
  readonly targetSpeedScale: number;
  /** Csúcspont-eltérés [m] (elrontott csúcspontnál; + = kifelé sodródik). */
  readonly apexOffsetM: number;
  readonly durationSec: number;
}

export interface MistakeParams {
  /** Alap hiba-valószínűség kanyaronként a leggyengébb / legjobb képességnél. */
  readonly baseRateWeakPerCorner: number;
  readonly baseRateAcePerCorner: number;
  /** Nyomás-szorzó teljes nyomásnál (rate *= 1 + ez * pressure01). */
  readonly pressureRateBoost: number;
  /** Nyomás: követő autó ennyi időrésen belül [s] ennyi ideig [s]. */
  readonly pressureGapSec: number;
  readonly pressureBuildSec: number;
}

export const DEFAULT_MISTAKE_PARAMS: MistakeParams = {
  baseRateWeakPerCorner: 0.055,
  baseRateAcePerCorner: 0.014,
  pressureRateBoost: 2.0,
  pressureGapSec: 0.4,
  pressureBuildSec: 10,
};

/** Hiba-valószínűség egy kanyarra képesség és nyomás alapján. */
export function mistakeRatePerCorner(
  skill01: number,
  pressure01: number,
  params: MistakeParams = DEFAULT_MISTAKE_PARAMS,
): number {
  const t = clamp((skill01 - 0.9) / 0.1, 0, 1);
  const base =
    params.baseRateWeakPerCorner + (params.baseRateAcePerCorner - params.baseRateWeakPerCorner) * t;
  return clamp(base * (1 + params.pressureRateBoost * clamp(pressure01, 0, 1)), 0, 0.25);
}

/**
 * Seedelt hibamodell. A nyomást a követő autó időréséből méri (csak
 * helyzet/sebesség alapján); kanyarbejáratonként egyszer dob.
 */
export class MistakeModel {
  private readonly prng: Prng;
  private readonly params: MistakeParams;
  private pressureTimerSec = 0;
  private active: MistakeEvent | null = null;
  private activeRemainingSec = 0;
  private cornersSeen = 0;
  private mistakesMade = 0;

  constructor(seed: number, carId: number, params: MistakeParams = DEFAULT_MISTAKE_PARAMS) {
    this.prng = new Prng(seed).fork('ai-mistakes').fork(`car-${carId}`);
    this.params = params;
  }

  /** Nyomás frissítése minden lépésben a legközelebbi követő alapján. */
  updatePressure(followerGapSec: number, dtSec: number): void {
    if (followerGapSec <= this.params.pressureGapSec) {
      this.pressureTimerSec += dtSec;
    } else {
      this.pressureTimerSec = Math.max(0, this.pressureTimerSec - dtSec * 2);
    }
    if (this.activeRemainingSec > 0) {
      this.activeRemainingSec -= dtSec;
      if (this.activeRemainingSec <= 0) this.active = null;
    }
  }

  get pressure01(): number {
    return clamp(this.pressureTimerSec / this.params.pressureBuildSec, 0, 1);
  }

  get activeMistake(): MistakeEvent | null {
    return this.active;
  }

  get stats(): { cornersSeen: number; mistakesMade: number } {
    return { cornersSeen: this.cornersSeen, mistakesMade: this.mistakesMade };
  }

  /**
   * Kanyarbejárat: dobás a hibára. Biztos ütközést soha nem okoz:
   * ha elöl 1,2 s-on belül vagy mellettünk autó van, a késői fékezés
   * elmarad (csak kifelé sodródó csúcspont-hiba maradhat, az is csak
   * szabad külső ív esetén).
   */
  onCornerApproach(args: {
    skill01: number;
    gapAheadSec: number;
    carAlongside: boolean;
    outsideRoomM: number;
  }): MistakeEvent | null {
    this.cornersSeen += 1;
    if (this.active) return null;
    const rate = mistakeRatePerCorner(args.skill01, this.pressure01, this.params);
    if (this.prng.nextFloat() >= rate) return null;
    const trafficClose = args.gapAheadSec < 1.2 || args.carAlongside;
    const wantLateBraking = this.prng.nextFloat() < 0.55;
    let event: MistakeEvent;
    if (wantLateBraking && !trafficClose) {
      event = {
        kind: 'late-braking',
        targetSpeedScale: 1.03 + this.prng.nextFloat() * 0.03, // 3–6% túllépés
        apexOffsetM: 0.4 + this.prng.nextFloat() * 0.8,
        durationSec: 1.6 + this.prng.nextFloat() * 1.2,
      };
    } else if (args.outsideRoomM > 2.2 && !args.carAlongside) {
      event = {
        kind: 'missed-apex',
        targetSpeedScale: 0.965 + this.prng.nextFloat() * 0.02,
        apexOffsetM: 0.8 + this.prng.nextFloat() * 1.0,
        durationSec: 2.0 + this.prng.nextFloat() * 1.5,
      };
    } else {
      return null; // forgalomban a hiba elmarad: ütközést nem okozunk
    }
    this.active = event;
    this.activeRemainingSec = event.durationSec;
    this.mistakesMade += 1;
    return event;
  }
}

/**
 * Profil-skálázás a tapadás-szorzó négyzetgyökével (W10 4.8): a
 * kanyarsebesség a tapadás négyzetgyökével arányos, így kopott/hideg
 * gumival az AI arányosan lassabb célsebességet követ — ugyanazt a
 * fizikát, mint a játékos, rejtett kompenzáció nélkül.
 */
export function profileScaleForGrip(gripScale01: number): number {
  return Math.sqrt(clamp(gripScale01, 0.45, 1.05));
}

export interface FuelSavingDecision {
  /** Gázplafon [0..1]; 1 = nincs takarékosság. */
  readonly throttleCap01: number;
  /** Gázelvétel távolsága a fékezési pont előtt [m]. */
  readonly liftDistanceM: number;
  /** Célsebesség-szorzó takarékosságkor. */
  readonly targetSpeedScale: number;
  readonly saving: boolean;
  /** Becsült üzemanyag-tartalék körben (negatív = hiány). */
  readonly fuelMarginLaps: number;
}

/**
 * Üzemanyag-takarékosság gázelvétellel: ha a becsült hatótáv nem elég
 * a hátralévő körökre tartalékkal, a hiány mértékével arányosan nő a
 * gázelvétel és csökken a gázplafon. Interfész-szintű döntés; a
 * fogyasztási rendszer párhuzamos sávban készül.
 */
export function fuelSavingDecision(dashboard: OwnDashboard): FuelSavingDecision {
  const fuelLaps =
    dashboard.fuelPerLapKg > 0 ? dashboard.fuelKg / dashboard.fuelPerLapKg : Infinity;
  const marginLaps = fuelLaps - dashboard.lapsRemaining;
  if (marginLaps >= 0.6) {
    return {
      throttleCap01: 1,
      liftDistanceM: 0,
      targetSpeedScale: 1,
      saving: false,
      fuelMarginLaps: marginLaps,
    };
  }
  const severity = clamp((0.6 - marginLaps) / 2.6, 0, 1);
  return {
    throttleCap01: 1 - 0.45 * severity,
    liftDistanceM: 25 + 95 * severity,
    targetSpeedScale: 1 - 0.035 * severity,
    saving: true,
    fuelMarginLaps: marginLaps,
  };
}

/**
 * Összevont sajátállapot-reakció a vezető számára: profil-skálázás
 * gumival, gázplafon üzemanyaggal. Semleges műszerfalnál (grip 1,
 * elég üzemanyag) minden szorzó pontosan 1.
 */
export function dashboardReaction(dashboard: OwnDashboard): {
  profileScale: number;
  throttleCap01: number;
  liftDistanceM: number;
} {
  const fuel = fuelSavingDecision(dashboard);
  return {
    profileScale: profileScaleForGrip(dashboard.gripScale01) * fuel.targetSpeedScale,
    throttleCap01: fuel.throttleCap01,
    liftDistanceM: fuel.liftDistanceM,
  };
}
