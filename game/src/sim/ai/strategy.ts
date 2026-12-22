/**
 * Stratégia-AI (W10 4.9, T-W10-10): előzetes terv a keverékek
 * köridő-modelljéből és a kiállás időköltségéből (legkisebb összidő),
 * futam közbeni kiváltók (kopás-szakadék, sérülés, üzemanyaghiány,
 * időjárás-kampó), seedelt ±1–2 körös szórás és boxfoglaltság-
 * ellenőrzés, hogy a mezőny ne egyszerre álljon ki.
 *
 * A keverék-paraméterek a W10 4.3 táblázat kiinduló értékei; a
 * gumi/box rendszerek párhuzamos sávban készülnek, itt a tervező és
 * a döntési interfész van. Determinisztikus: minden szórás seedelt.
 */

import { Prng } from '../../core/prng';
import { clamp } from './types';

export type CompoundId = 'soft' | 'medium' | 'hard' | 'inter' | 'wet';

export interface CompoundModel {
  readonly id: CompoundId;
  /** Köridő-eltérés friss gumival a közepeshez képest [s/kör]. */
  readonly freshLapDeltaSec: number;
  /** Lineáris romlás [s/kör gumi-koronként]. */
  readonly degPerLapSec: number;
  /** Szakadék kezdete gumi-korban [kör] (W10 4.3 élettartam-célok). */
  readonly cliffLap: number;
  /** Szakadék utáni többlet-romlás [s/kör]. */
  readonly cliffDegPerLapSec: number;
  /** Bemelegedési többlet az első körökön [s]. */
  readonly warmupSec: number;
}

/** W10 4.3 kiinduló keverékmodell (4 km-es körre hangolt nagyságrend). */
export const DEFAULT_COMPOUNDS: readonly CompoundModel[] = [
  {
    id: 'soft',
    freshLapDeltaSec: -0.55,
    degPerLapSec: 0.075,
    cliffLap: 12,
    cliffDegPerLapSec: 0.55,
    warmupSec: 0.25,
  },
  {
    id: 'medium',
    freshLapDeltaSec: 0,
    degPerLapSec: 0.045,
    cliffLap: 20,
    cliffDegPerLapSec: 0.45,
    warmupSec: 0.45,
  },
  {
    id: 'hard',
    freshLapDeltaSec: 0.55,
    degPerLapSec: 0.026,
    cliffLap: 32,
    cliffDegPerLapSec: 0.35,
    warmupSec: 0.7,
  },
  {
    id: 'inter',
    freshLapDeltaSec: 1.8,
    degPerLapSec: 0.06,
    cliffLap: 16,
    cliffDegPerLapSec: 0.5,
    warmupSec: 0.3,
  },
  {
    id: 'wet',
    freshLapDeltaSec: 3.2,
    degPerLapSec: 0.05,
    cliffLap: 20,
    cliffDegPerLapSec: 0.4,
    warmupSec: 0.3,
  },
];

/** Egy kör ideje adott keverékkel és gumi-korral (1 = első kör a készleten). */
export function stintLapTimeSec(
  baseLapSec: number,
  compound: CompoundModel,
  tyreAgeLaps: number,
): number {
  const age = Math.max(1, tyreAgeLaps);
  const warmup = age === 1 ? compound.warmupSec : age === 2 ? compound.warmupSec * 0.4 : 0;
  const cliff = Math.max(0, age - compound.cliffLap) * compound.cliffDegPerLapSec;
  return (
    baseLapSec + compound.freshLapDeltaSec + compound.degPerLapSec * (age - 1) + cliff + warmup
  );
}

export interface RacePlan {
  /** Etapok sorrendben: keverék és körszám. */
  readonly stints: readonly { compound: CompoundId; laps: number }[];
  /** Kiállási körök (a kör végén áll ki; 1-alapú futamkör). */
  readonly pitLaps: readonly number[];
  readonly totalTimeSec: number;
  readonly stops: number;
}

export interface PlanOptions {
  readonly raceLaps: number;
  readonly baseLapSec: number;
  readonly pitLossSec: number;
  readonly compounds?: readonly CompoundModel[];
  readonly maxStops?: number;
  /** Kötelező legalább két különböző keverék (száraz futam szabálya). */
  readonly requireTwoCompounds?: boolean;
  /** Csak ezek a keverékek választhatók (pl. szárazon soft/medium/hard). */
  readonly allowedCompounds?: readonly CompoundId[];
}

interface PlanNode {
  cost: number;
  prevKey: string | null;
  compoundIdx: number;
  tyreAge: number;
  stops: number;
  mask: number;
  pittedHere: boolean;
}

function planKey(lap: number, node: PlanNode): string {
  return `${lap}|${node.compoundIdx}|${node.tyreAge}|${node.stops}|${node.mask}`;
}

function initialLayer(
  compounds: readonly CompoundModel[],
  baseLapSec: number,
): Map<string, PlanNode> {
  const layer = new Map<string, PlanNode>();
  compounds.forEach((compound, ci) => {
    const node: PlanNode = {
      cost: stintLapTimeSec(baseLapSec, compound, 1),
      prevKey: null,
      compoundIdx: ci,
      tyreAge: 1,
      stops: 0,
      mask: 1 << ci,
      pittedHere: false,
    };
    layer.set(planKey(1, node), node);
  });
  return layer;
}

function nextLayer(args: {
  layer: Map<string, PlanNode>;
  lap: number;
  compounds: readonly CompoundModel[];
  options: PlanOptions;
  maxStops: number;
}): Map<string, PlanNode> {
  const { layer, lap, compounds, options, maxStops } = args;
  const next = new Map<string, PlanNode>();
  const offer = (node: PlanNode): void => {
    const key = planKey(lap, node);
    const existing = next.get(key);
    if (!existing || node.cost < existing.cost) next.set(key, node);
  };
  for (const [prevKey, node] of layer) {
    const compound = compounds[node.compoundIdx] as CompoundModel;
    offer({
      ...node,
      cost: node.cost + stintLapTimeSec(options.baseLapSec, compound, node.tyreAge + 1),
      prevKey,
      tyreAge: node.tyreAge + 1,
      pittedHere: false,
    });
    if (node.stops < maxStops) {
      compounds.forEach((fresh, ci) => {
        offer({
          cost: node.cost + options.pitLossSec + stintLapTimeSec(options.baseLapSec, fresh, 1),
          prevKey,
          compoundIdx: ci,
          tyreAge: 1,
          stops: node.stops + 1,
          mask: node.mask | (1 << ci),
          pittedHere: true,
        });
      });
    }
  }
  return next;
}

function bestFinalNode(layer: Map<string, PlanNode>, options: PlanOptions): PlanNode | null {
  let best: PlanNode | null = null;
  for (const node of layer.values()) {
    if (options.requireTwoCompounds && options.raceLaps > 5) {
      const used = node.mask.toString(2).split('1').length - 1;
      if (used < 2) continue;
    }
    if (!best || node.cost < best.cost) best = node;
  }
  return best;
}

function reconstructPlan(
  best: PlanNode,
  history: Array<Map<string, PlanNode>>,
  compounds: readonly CompoundModel[],
  laps: number,
): RacePlan {
  const perLapCompound: CompoundId[] = new Array(laps);
  const pitLaps: number[] = [];
  let node: PlanNode = best;
  for (let lap = laps; lap >= 1; lap--) {
    perLapCompound[lap - 1] = (compounds[node.compoundIdx] as CompoundModel).id;
    if (node.pittedHere && lap > 1) pitLaps.push(lap - 1);
    if (node.prevKey === null) break;
    node = (history[lap - 2] as Map<string, PlanNode>).get(node.prevKey) as PlanNode;
  }
  pitLaps.reverse();
  const stints: Array<{ compound: CompoundId; laps: number }> = [];
  for (const id of perLapCompound) {
    const last = stints[stints.length - 1];
    const lapsSoFar = stints.reduce((a, stint) => a + stint.laps, 0);
    if (last && last.compound === id && !pitLaps.includes(lapsSoFar)) {
      last.laps += 1;
    } else {
      stints.push({ compound: id, laps: 1 });
    }
  }
  return { stints, pitLaps, totalTimeSec: best.cost, stops: best.stops };
}

/**
 * Legkisebb összidejű terv dinamikus programozással: állapot =
 * (kör, keverék, gumi-kor, kiállások, használt keverékek maszkja).
 * A modell a köridőt a keverék és a gumi kora szerint adja, a kiállás
 * időköltsége hozzáadódik (W10 4.9).
 */
export function planRace(options: PlanOptions): RacePlan {
  const compounds = (options.compounds ?? DEFAULT_COMPOUNDS).filter(
    (c) => !options.allowedCompounds || options.allowedCompounds.includes(c.id),
  );
  const maxStops = options.maxStops ?? 3;
  const laps = options.raceLaps;
  let layer = initialLayer(compounds, options.baseLapSec);
  const history: Array<Map<string, PlanNode>> = [layer];
  for (let lap = 2; lap <= laps; lap++) {
    layer = nextLayer({ layer, lap, compounds, options, maxStops });
    history.push(layer);
  }
  const best = bestFinalNode(layer, options);
  if (!best) {
    const compound = compounds[0] as CompoundModel;
    return {
      stints: [{ compound: compound.id, laps }],
      pitLaps: [],
      totalTimeSec: laps * options.baseLapSec,
      stops: 0,
    };
  }
  return reconstructPlan(best, history, compounds, laps);
}

/**
 * Seedelt ±1–2 körös szórás a kiállási körökre + boxfoglaltság-
 * ellenőrzés: ha a célkörben a box foglalt (csapattárs / ismert
 * foglalás), a kiállás a legközelebbi szabad körre tolódik. Így a
 * mezőny kiállásai nem torlódnak egy körre (W10 4.9).
 */
export function jitterPitLaps(args: {
  plan: RacePlan;
  raceLaps: number;
  seed: number;
  carId: number;
  occupiedPitLaps?: ReadonlySet<number>;
}): number[] {
  const prng = new Prng(args.seed).fork('ai-strategy').fork(`car-${args.carId}`);
  const occupied = new Set(args.occupiedPitLaps ?? []);
  const result: number[] = [];
  for (const pitLap of args.plan.pitLaps) {
    const magnitude = 1 + prng.nextInt(0, 2); // 1 vagy 2 kör
    const direction = prng.nextFloat() < 0.5 ? -1 : 1;
    let candidate = clamp(pitLap + direction * magnitude, 2, Math.max(2, args.raceLaps - 2));
    // Foglaltság: legközelebbi szabad kör keresése váltakozó irányban.
    for (let step = 0; step < 6 && occupied.has(candidate); step++) {
      candidate = clamp(candidate + (step % 2 === 0 ? 1 : -2), 2, Math.max(2, args.raceLaps - 2));
    }
    occupied.add(candidate);
    result.push(candidate);
  }
  return result.sort((a, b) => a - b);
}

export type PitTriggerReason =
  'wear-cliff' | 'damage' | 'fuel-shortage' | 'weather' | 'planned' | 'none';

export interface PitTriggerState {
  readonly currentLap: number;
  readonly raceLaps: number;
  readonly compound: CompoundId;
  readonly tyreAgeLaps: number;
  /** Kopás [0..1] a műszerfalról. */
  readonly wear01: number;
  /** Szakadék kopásküszöbe az aktuális keveréken [0..1]. */
  readonly cliffWear01: number;
  /** Sérülésszintek összege (0 = ép). */
  readonly damageLevel: number;
  readonly fuelLapsRemaining: number;
  /** Pálya nedvessége [0..1] (W13 kampó). */
  readonly trackWetness01: number;
  readonly plannedPitLap: number | null;
}

export interface PitDecision {
  readonly pitNow: boolean;
  readonly reason: PitTriggerReason;
  readonly urgency01: number;
  readonly recommendedCompound: CompoundId | null;
}

/** A hátralévő távra ajánlott keverék az egyszerű modell alapján. */
export function recommendedCompoundFor(
  lapsRemaining: number,
  baseLapSec: number,
  wetness01: number,
  compounds: readonly CompoundModel[] = DEFAULT_COMPOUNDS,
): CompoundId {
  if (wetness01 > 0.65) return 'wet';
  if (wetness01 > 0.3) return 'inter';
  let best: CompoundModel | null = null;
  let bestCost = Infinity;
  for (const compound of compounds) {
    if (compound.id === 'inter' || compound.id === 'wet') continue;
    let cost = 0;
    for (let age = 1; age <= lapsRemaining; age++) {
      cost += stintLapTimeSec(baseLapSec, compound, age);
    }
    if (cost < bestCost) {
      bestCost = cost;
      best = compound;
    }
  }
  return (best as CompoundModel).id;
}

/**
 * Futam közbeni kiváltók (W10 4.9): kopás a szakadék közelében,
 * sérülés küszöb felett, üzemanyaghiány, időjárás-váltás (kampó),
 * illetve az előzetes terv köre. A döntés csak a saját műszerfal-
 * állapotot és a pálya nedvességét használja.
 */
function urgentTrigger(
  state: PitTriggerState,
  lapsRemaining: number,
  recommend: () => CompoundId,
): PitDecision | null {
  const onWetCompound = state.compound === 'inter' || state.compound === 'wet';
  if (state.trackWetness01 > 0.3 && !onWetCompound) {
    return { pitNow: true, reason: 'weather', urgency01: 0.95, recommendedCompound: recommend() };
  }
  if (state.trackWetness01 <= 0.15 && onWetCompound) {
    return { pitNow: true, reason: 'weather', urgency01: 0.8, recommendedCompound: recommend() };
  }
  if (state.damageLevel >= 3 && lapsRemaining > 2) {
    return { pitNow: true, reason: 'damage', urgency01: 0.9, recommendedCompound: recommend() };
  }
  if (state.fuelLapsRemaining < lapsRemaining - 0.5 && lapsRemaining > 1) {
    return {
      pitNow: true,
      reason: 'fuel-shortage',
      urgency01: 1,
      recommendedCompound: recommend(),
    };
  }
  return null;
}

export function evaluatePitTrigger(state: PitTriggerState, baseLapSec: number): PitDecision {
  const lapsRemaining = Math.max(0, state.raceLaps - state.currentLap);
  const recommend = (): CompoundId =>
    recommendedCompoundFor(lapsRemaining, baseLapSec, state.trackWetness01);
  const urgent = urgentTrigger(state, lapsRemaining, recommend);
  if (urgent) return urgent;
  const compound = DEFAULT_COMPOUNDS.find((c) => c.id === state.compound);
  const lapsToCliff = compound ? compound.cliffLap - state.tyreAgeLaps : Infinity;
  const wearNearCliff = state.wear01 >= state.cliffWear01 - 0.07;
  if ((wearNearCliff || lapsToCliff <= 1) && lapsRemaining > 3) {
    return {
      pitNow: true,
      reason: 'wear-cliff',
      urgency01: clamp(0.6 + (state.wear01 - (state.cliffWear01 - 0.07)) * 3, 0.6, 1),
      recommendedCompound: recommend(),
    };
  }
  if (state.plannedPitLap !== null && state.currentLap >= state.plannedPitLap) {
    return { pitNow: true, reason: 'planned', urgency01: 0.5, recommendedCompound: recommend() };
  }
  return { pitNow: false, reason: 'none', urgency01: 0, recommendedCompound: null };
}
