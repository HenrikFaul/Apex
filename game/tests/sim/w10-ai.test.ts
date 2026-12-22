/**
 * W10 AI v2 tesztek (T-W10-08/09/10): előzés-tervező megvalósíthatóság
 * és hiszterézis, egylépéses védekezés, hibagyakoriság 20 seeden,
 * kék zászló, stratégia szintetikus optimuma, kiállási szórás,
 * torlódás-kezelés és műszerfal-tudatosság.
 */
import { describe, expect, it } from 'vitest';
import {
  DefendController,
  blueFlagDecision,
  canReturnToIdeal,
  congestionCapMps,
  evaluateCandidates,
  overtakeAllowedHere,
  sideBySideOffsetM,
  stuckRecoveryDecision,
  type TacticsOther,
  type TacticsSelf,
  type TrackSampler,
} from '../../src/sim/ai/tactics';
import { TacticsPlanner } from '../../src/sim/ai/planner';
import {
  MistakeModel,
  dashboardReaction,
  fuelSavingDecision,
  mistakeRatePerCorner,
  profileScaleForGrip,
} from '../../src/sim/ai/mistakes';
import {
  DEFAULT_COMPOUNDS,
  evaluatePitTrigger,
  jitterPitLaps,
  planRace,
  stintLapTimeSec,
} from '../../src/sim/ai/strategy';

function sampler(overrides: Partial<TrackSampler> = {}): TrackSampler {
  return {
    lengthM: 4000,
    boundsAt: () => ({ leftM: 7, rightM: -7 }),
    idealOffsetAt: () => 0,
    profileSpeedAt: () => 50,
    curvatureAt: () => 0,
    ...overrides,
  };
}

const self: TacticsSelf = { sM: 1000, lateralM: 0, speedMps: 45, carWidthM: 2, carLengthM: 4.8 };

function other(partial: Partial<TacticsOther>): TacticsOther {
  return {
    carId: 2,
    dsSignedM: 20,
    lateralM: 0,
    speedMps: 32,
    widthM: 2,
    lengthM: 4.8,
    ...partial,
  };
}

describe('T-W10-08 előzés-tervező', () => {
  it('szűk pályán a bal/jobb jelölt nem megvalósítható, az ideális igen', () => {
    const narrow = sampler({ boundsAt: () => ({ leftM: 2.3, rightM: -2.3 }) });
    const candidates = evaluateCandidates(self, [], narrow, 1);
    const byLine = new Map(candidates.map((c) => [c.line, c]));
    expect(byLine.get('ideal')?.feasible).toBe(true);
    expect(byLine.get('left')?.feasible).toBe(false);
    expect(byLine.get('right')?.feasible).toBe(false);
    expect(overtakeAllowedHere(self, narrow)).toBe(false);
  });

  it('széles egyenesen lassabb autó mögött oldalívet választ, költségelőnnyel', () => {
    const wide = sampler();
    const candidates = evaluateCandidates(self, [other({})], wide, 1);
    const ideal = candidates.find((c) => c.line === 'ideal');
    const side = candidates.filter((c) => c.line !== 'ideal');
    expect(side.some((c) => c.feasible)).toBe(true);
    expect(Math.min(...side.map((c) => c.costSec))).toBeLessThan(ideal?.costSec ?? Infinity);
    expect(overtakeAllowedHere(self, wide)).toBe(true);
    const planner = new TacticsPlanner();
    const decision = planner.plan({
      nowSec: 10,
      self,
      others: [other({})],
      sampler: wide,
      desiredSpeedScale: 1,
      allowOvertake: true,
    });
    expect(decision.line).not.toBe('ideal');
    expect(decision.reason).toBe('overtake');
  });

  it('technikai szakaszon (nagy görbület) nem indul előzés, követési plafon van', () => {
    const technical = sampler({ curvatureAt: () => 0.012 });
    expect(overtakeAllowedHere(self, technical)).toBe(false);
    const planner = new TacticsPlanner();
    const decision = planner.plan({
      nowSec: 10,
      self,
      others: [other({ dsSignedM: 16 })],
      sampler: technical,
      desiredSpeedScale: 1,
      allowOvertake: true,
    });
    expect(decision.line).toBe('ideal');
    expect(decision.capMps).toBeLessThan(self.speedMps);
  });

  it('hiszterézis: a döntés nem vált 1,0 s-on belül, utána igen', () => {
    const wide = sampler();
    const planner = new TacticsPlanner();
    const first = planner.plan({
      nowSec: 0,
      self,
      others: [other({})],
      sampler: wide,
      desiredSpeedScale: 1,
      allowOvertake: true,
    });
    expect(first.line).not.toBe('ideal');
    // A lassabb autó eltűnik: az ideális ív lenne olcsóbb, de az
    // elköteleződés 1,0 s-ig tartja a választott ívet.
    const during = planner.plan({
      nowSec: 0.5,
      self,
      others: [],
      sampler: wide,
      desiredSpeedScale: 1,
      allowOvertake: true,
    });
    expect(during.line).toBe(first.line);
    expect(during.reason).toBe('committed');
    const after = planner.plan({
      nowSec: 1.2,
      self,
      others: [],
      sampler: wide,
      desiredSpeedScale: 1,
      allowOvertake: true,
    });
    expect(after.line).toBe('ideal');
  });

  it('egymás mellett autószélesség + 0,3 m térhagyás, visszatérés csak hézaggal', () => {
    const wide = sampler();
    const beside = other({ dsSignedM: 1.5, lateralM: 2.4, speedMps: 44 });
    const { offsetM, roomOk } = sideBySideOffsetM({ ...self, lateralM: 0.4 }, beside, wide);
    expect(roomOk).toBe(true);
    // Középpont-távolság legalább fél-fél szélesség + 0,3 m élrés.
    expect(Math.abs(beside.lateralM - offsetM)).toBeGreaterThanOrEqual(2.3 - 1e-9);
    expect(canReturnToIdeal(self, [beside], wide)).toBe(false);
    expect(canReturnToIdeal(self, [other({ dsSignedM: 30 })], wide)).toBe(true);
    expect(canReturnToIdeal(self, [other({ dsSignedM: 8 })], wide)).toBe(false);
  });

  it('torlódás: technikai szakaszon és sorban szigorúbb a követési plafon', () => {
    const ahead = other({ dsSignedM: 55, speedMps: 30 });
    const plain = congestionCapMps({ self, ahead, technical: false, queueLength: 1 });
    const technical = congestionCapMps({ self, ahead, technical: true, queueLength: 1 });
    const queued = congestionCapMps({ self, ahead, technical: true, queueLength: 3 });
    expect(technical).toBeLessThan(plain);
    expect(queued).toBeLessThan(technical);
    // Minimális hézagnál a plafon az elöl haladó sebessége körül van.
    const close = congestionCapMps({
      self,
      ahead: other({ dsSignedM: 6.5, speedMps: 30 }),
      technical: true,
      queueLength: 2,
    });
    expect(close).toBeLessThan(33);
  });

  it('beragadás: mögöttünk álló autóba nem tolatunk', () => {
    const wide = sampler();
    const behind = other({ dsSignedM: -6, lateralM: 0.2, speedMps: 0 });
    expect(stuckRecoveryDecision(self, [behind], wide).action).toBe('wait');
    expect(stuckRecoveryDecision(self, [], wide).action).toBe('reverse');
  });
});

describe('T-W10-08 védekezés: egyetlen ívváltás', () => {
  // Egyenes, majd bal kanyar 90 m-nél, fékezési zóna 120 m-nél.
  const track = sampler({
    curvatureAt: (sM) => (sM >= self.sM + 60 ? 0.012 : 0),
    profileSpeedAt: (sM) => (sM >= self.sM + 110 ? 28 : 52),
  });
  const attacker = other({ dsSignedM: -13, lateralM: 1.5, speedMps: 48 });

  it('támadó 0,5 s-on belül: egyszer vált ívet, cikázás nincs', () => {
    const defender = new DefendController();
    const first = defender.update({
      self,
      others: [attacker],
      sampler: track,
      desiredSpeedScale: 1,
    });
    expect(first.defending).toBe(true);
    expect(first.offsetM).toBeGreaterThan(0); // bal kanyar belső íve
    // A támadó átmegy a másik oldalra: nincs második ívváltás.
    const second = defender.update({
      self,
      others: [other({ dsSignedM: -11, lateralM: -2, speedMps: 47 })],
      sampler: track,
      desiredSpeedScale: 1,
    });
    expect(second.offsetM).toBe(first.offsetM);
    // Támadó leszakad (>1 s): zárolás old, új egyenesen újra védekezhet.
    const released = defender.update({
      self,
      others: [other({ dsSignedM: -80, speedMps: 46 })],
      sampler: track,
      desiredSpeedScale: 1,
    });
    expect(released.defending).toBe(false);
    const again = defender.update({
      self,
      others: [attacker],
      sampler: track,
      desiredSpeedScale: 1,
    });
    expect(again.defending).toBe(true);
  });

  it('fékezési zónában és távoli támadónál nem vált ívet', () => {
    const braking = sampler({
      curvatureAt: (sM) => (sM >= self.sM + 60 ? 0.012 : 0),
      profileSpeedAt: (sM) => (sM >= self.sM + 25 ? 30 : 52),
    });
    const defender = new DefendController();
    expect(
      defender.update({ self, others: [attacker], sampler: braking, desiredSpeedScale: 1 })
        .defending,
    ).toBe(false);
    const far = new DefendController();
    expect(
      far.update({
        self,
        others: [other({ dsSignedM: -35, speedMps: 46 })],
        sampler: track,
        desiredSpeedScale: 1,
      }).defending,
    ).toBe(false);
  });
});

describe('T-W10-09 hibamodell és tudatosság', () => {
  it('hibagyakoriság a megadott sávban 20 seeden, nyomás alatt nő', () => {
    let corners = 0;
    let mistakes = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const model = new MistakeModel(seed * 7919, seed);
      model.updatePressure(0.3, 12); // tartós nyomás: pressure01 = 1
      for (let corner = 0; corner < 300; corner++) {
        model.updatePressure(0.3, 4); // aktív hiba lejár, nyomás marad
        const event = model.onCornerApproach({
          skill01: 0.96,
          gapAheadSec: 5,
          carAlongside: false,
          outsideRoomM: 5,
        });
        corners += 1;
        if (event) {
          mistakes += 1;
          if (event.kind === 'late-braking') {
            expect(event.targetSpeedScale).toBeGreaterThanOrEqual(1.03);
            expect(event.targetSpeedScale).toBeLessThanOrEqual(1.06);
          }
        }
      }
    }
    const rate = mistakes / corners;
    const expected = mistakeRatePerCorner(0.96, 1);
    expect(rate).toBeGreaterThan(expected * 0.75);
    expect(rate).toBeLessThan(expected * 1.25);
    // Nyomás és képesség iránya helyes.
    expect(mistakeRatePerCorner(0.92, 1)).toBeGreaterThan(mistakeRatePerCorner(1, 1));
    expect(mistakeRatePerCorner(0.96, 1)).toBeGreaterThan(mistakeRatePerCorner(0.96, 0) * 2.5);
  });

  it('forgalomban soha nem okoz biztos ütközést: a hiba elmarad', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const model = new MistakeModel(seed * 104729, seed);
      model.updatePressure(0.3, 12);
      for (let corner = 0; corner < 200; corner++) {
        model.updatePressure(0.3, 4);
        const event = model.onCornerApproach({
          skill01: 0.9,
          gapAheadSec: 0.5,
          carAlongside: true,
          outsideRoomM: 0,
        });
        expect(event).toBeNull();
      }
      expect(model.stats.mistakesMade).toBe(0);
    }
  });

  it('kék zászló: egyenesben lehúzódik az ívről, kanyarban nem', () => {
    const straight = sampler({ idealOffsetAt: () => 2 });
    const lapper = other({ dsSignedM: -30, speedMps: 46 });
    const decision = blueFlagDecision({
      self,
      others: [lapper],
      sampler: straight,
      blueFlag: true,
    });
    expect(decision.yielding).toBe(true);
    expect(decision.offsetM).toBeLessThan(0); // jobbra, ahol több a hely
    expect(decision.throttleCap01).toBeLessThan(1);
    const corner = sampler({ idealOffsetAt: () => 2, curvatureAt: () => 0.012 });
    expect(
      blueFlagDecision({ self, others: [lapper], sampler: corner, blueFlag: true }).yielding,
    ).toBe(false);
    expect(
      blueFlagDecision({ self, others: [lapper], sampler: straight, blueFlag: false }).yielding,
    ).toBe(false);
  });

  it('profil-skálázás a tapadás négyzetgyökével, üzemanyag gázelvétellel', () => {
    expect(profileScaleForGrip(1)).toBe(1);
    expect(profileScaleForGrip(0.81)).toBeCloseTo(0.9, 10);
    const neutral = dashboardReaction({
      gripScale01: 1,
      wear01: 0,
      fuelKg: 60,
      fuelPerLapKg: 2,
      lapsRemaining: 20,
    });
    expect(neutral.profileScale).toBe(1);
    expect(neutral.throttleCap01).toBe(1);
    const short = fuelSavingDecision({
      gripScale01: 0.9,
      wear01: 0.5,
      fuelKg: 30,
      fuelPerLapKg: 2,
      lapsRemaining: 20,
    });
    expect(short.saving).toBe(true);
    expect(short.throttleCap01).toBeLessThan(1);
    expect(short.liftDistanceM).toBeGreaterThan(0);
    expect(short.fuelMarginLaps).toBeLessThan(0);
  });
});

describe('T-W10-10 stratégia-AI', () => {
  it('szintetikus adatokon a várt optimális tervet adja (brute-force ellenőrzés)', () => {
    const raceLaps = 30;
    const baseLapSec = 90;
    const pitLossSec = 22;
    const plan = planRace({
      raceLaps,
      baseLapSec,
      pitLossSec,
      allowedCompounds: ['soft', 'medium', 'hard'],
      requireTwoCompounds: true,
      maxStops: 2,
    });
    // Független brute-force: minden 0/1/2 kiállásos etap-felosztás.
    const compounds = DEFAULT_COMPOUNDS.filter((c) => ['soft', 'medium', 'hard'].includes(c.id));
    const stintCost = (ci: number, laps: number): number => {
      let cost = 0;
      for (let age = 1; age <= laps; age++) {
        cost += stintLapTimeSec(baseLapSec, compounds[ci] as (typeof compounds)[number], age);
      }
      return cost;
    };
    let bruteBest = Infinity;
    for (let a = 0; a < 3; a++)
      for (let b = 0; b < 3; b++)
        for (let split = 5; split < raceLaps - 4; split++) {
          if (a === b) continue;
          bruteBest = Math.min(
            bruteBest,
            stintCost(a, split) + pitLossSec + stintCost(b, raceLaps - split),
          );
        }
    for (let a = 0; a < 3; a++)
      for (let b = 0; b < 3; b++)
        for (let c = 0; c < 3; c++)
          for (let s1 = 4; s1 < raceLaps - 8; s1++)
            for (let s2 = s1 + 4; s2 < raceLaps - 3; s2++) {
              if (new Set([a, b, c]).size < 2) continue;
              bruteBest = Math.min(
                bruteBest,
                stintCost(a, s1) +
                  pitLossSec +
                  stintCost(b, s2 - s1) +
                  pitLossSec +
                  stintCost(c, raceLaps - s2),
              );
            }
    expect(plan.totalTimeSec).toBeCloseTo(bruteBest, 6);
    expect(plan.pitLaps).toHaveLength(plan.stops);
    expect(plan.stints.reduce((sum, s) => sum + s.laps, 0)).toBe(raceLaps);
    expect(new Set(plan.stints.map((s) => s.compound)).size).toBeGreaterThanOrEqual(2);
  });

  it('rövid futamon kiállás nélküli terv nyer', () => {
    const plan = planRace({
      raceLaps: 8,
      baseLapSec: 90,
      pitLossSec: 25,
      allowedCompounds: ['soft', 'medium', 'hard'],
    });
    expect(plan.stops).toBe(0);
    expect(plan.stints[0]?.compound).toBe('soft');
  });

  it('kiállási körök szórása nem torlódik egy körre (20 autó)', () => {
    const plan = planRace({
      raceLaps: 40,
      baseLapSec: 90,
      pitLossSec: 22,
      allowedCompounds: ['soft', 'medium', 'hard'],
      requireTwoCompounds: true,
    });
    const planned = plan.pitLaps[0] as number;
    const firstStops: number[] = [];
    for (let carId = 1; carId <= 20; carId++) {
      const jittered = jitterPitLaps({ plan, raceLaps: 40, seed: 20261222, carId });
      firstStops.push(jittered[0] as number);
      expect(Math.abs((jittered[0] as number) - planned)).toBeLessThanOrEqual(2);
    }
    const counts = new Map<number, number>();
    for (const lap of firstStops) counts.set(lap, (counts.get(lap) ?? 0) + 1);
    expect(counts.size).toBeGreaterThanOrEqual(3);
    expect(Math.max(...counts.values())).toBeLessThanOrEqual(12);
  });

  it('boxfoglaltság: foglalt kör helyett szabad körre tolódik', () => {
    const plan = planRace({
      raceLaps: 40,
      baseLapSec: 90,
      pitLossSec: 22,
      allowedCompounds: ['soft', 'medium', 'hard'],
      requireTwoCompounds: true,
    });
    const base = jitterPitLaps({ plan, raceLaps: 40, seed: 7, carId: 3 });
    const shifted = jitterPitLaps({
      plan,
      raceLaps: 40,
      seed: 7,
      carId: 3,
      occupiedPitLaps: new Set(base),
    });
    for (let i = 0; i < base.length; i++) {
      expect(shifted[i]).not.toBe(base[i]);
    }
  });

  it('futam közbeni kiváltók: szakadék, sérülés, üzemanyag, időjárás', () => {
    const base = {
      currentLap: 15,
      raceLaps: 40,
      compound: 'medium' as const,
      tyreAgeLaps: 15,
      wear01: 0.5,
      cliffWear01: 0.75,
      damageLevel: 0,
      fuelLapsRemaining: 30,
      trackWetness01: 0,
      plannedPitLap: 20,
    };
    expect(evaluatePitTrigger(base, 90).pitNow).toBe(false);
    expect(evaluatePitTrigger({ ...base, wear01: 0.71 }, 90).reason).toBe('wear-cliff');
    expect(evaluatePitTrigger({ ...base, damageLevel: 3 }, 90).reason).toBe('damage');
    expect(evaluatePitTrigger({ ...base, fuelLapsRemaining: 20 }, 90).reason).toBe('fuel-shortage');
    const weather = evaluatePitTrigger({ ...base, trackWetness01: 0.8 }, 90);
    expect(weather.reason).toBe('weather');
    expect(weather.recommendedCompound).toBe('wet');
    expect(evaluatePitTrigger({ ...base, currentLap: 20 }, 90).reason).toBe('planned');
  });
});
