/**
 * Kamera-menedzser és póz-csővezeték (W08 4.1, 4.7, T-W08-01 és
 * T-W08-07).
 *
 * Rögzített sorrend képkockánként: kívánt póz (állvány) → ütközés és
 * tartalék (állványon belül) → invariáns-ellenőrzés → rázás → kiírás.
 * A rázás amplitúdóját a rendelkezésre álló távolság-tartalék
 * korlátozza, így a rázás sem sértheti az invariánst; a végső
 * ellenőrzés a kész pózon fut.
 *
 * Állványváltás: vágás vagy 120 ms-os képernyőtéri elhalványítás,
 * képkocka-határon. Helyzet-interpoláció két állvány között nincs —
 * a kamera nem haladhat át a karosszérián (DEF-003). Teleportnál az
 * állvány ugyanabban a képkockában újrainicializál. Nem véges póz
 * esetén az előző érvényes póz marad, hibajelzéssel (W03 NaN-őr).
 */

import type { GameState } from '../../core/state-machine';
import { FreeCameraRig, canOpenFreeCamera } from './free-camera';
import { CameraStats, InvariantGuard, type InvariantGuardMode } from './invariant';
import { clampRange, dampToward } from './motion';
import { AnchoredRig, ChaseRig, quatMultiplyInto } from './rigs';
import type { CameraSettings } from './settings';
import type { CameraCollisionWorld } from './sweep';
import type {
  CameraInput,
  CameraPose,
  CameraRig,
  CameraRigId,
  CameraView,
  FallbackStage,
  MutableQuat,
} from './types';
import { blankCameraPose } from './types';

export type SwitchMode = 'cut' | 'fade';

export interface CameraManagerInput {
  readonly lookBack: boolean;
}

export interface CameraManagerOptions {
  /**
   * Fejlesztői/tesztbuildben 'throw' (sértés = kivétel), éles
   * buildben 'count' (számláló + végső tartalékra váltás).
   */
  readonly guardMode?: InvariantGuardMode;
  readonly initialRig?: CameraRigId;
}

function poseIsFinite(pose: CameraPose): boolean {
  return (
    Number.isFinite(pose.position.x) &&
    Number.isFinite(pose.position.y) &&
    Number.isFinite(pose.position.z) &&
    Number.isFinite(pose.orientation.x) &&
    Number.isFinite(pose.orientation.y) &&
    Number.isFinite(pose.orientation.z) &&
    Number.isFinite(pose.orientation.w) &&
    Number.isFinite(pose.fovDeg)
  );
}

function copyPose(from: CameraPose, to: CameraPose): void {
  to.position.x = from.position.x;
  to.position.y = from.position.y;
  to.position.z = from.position.z;
  to.orientation.x = from.orientation.x;
  to.orientation.y = from.orientation.y;
  to.orientation.z = from.orientation.z;
  to.orientation.w = from.orientation.w;
  to.fovDeg = from.fovDeg;
  to.nearM = from.nearM;
  to.farM = from.farM;
  to.layerMask = from.layerMask;
}

export class CameraManager {
  readonly stats = new CameraStats();
  readonly guard: InvariantGuard;
  readonly chaseRig: ChaseRig;
  readonly freeRig: FreeCameraRig;
  /** Elhalványítás alfa-értéke 0…1 a renderer overlay-éhez. */
  fadeAlpha01 = 0;
  /** Utolsó NaN-helyreállítás hibajelzése; null, ha nem volt. */
  lastError: string | null = null;

  private readonly rigs: Record<CameraRigId, CameraRig>;
  private activeId: CameraRigId;
  private pendingSwitch: { id: CameraRigId; mode: SwitchMode } | null = null;
  private previousRigId: CameraRigId = 'chase';
  private lookBack01 = 0;
  private shakePhaseSec = 0;
  private readonly lastValidPose: CameraPose = blankCameraPose();
  private hasLastValidPose = false;
  private readonly rigInput: { lookBack01: number } = { lookBack01: 0 };
  private readonly shakeQuat: MutableQuat = { x: 0, y: 0, z: 0, w: 1 };
  private readonly baseQuat: MutableQuat = { x: 0, y: 0, z: 0, w: 1 };

  constructor(
    private readonly settings: CameraSettings,
    private readonly world: CameraCollisionWorld,
    options: CameraManagerOptions = {},
  ) {
    this.guard = new InvariantGuard(options.guardMode ?? 'throw', settings.clearanceM);
    this.chaseRig = new ChaseRig(settings, world);
    this.freeRig = new FreeCameraRig(settings, world);
    this.rigs = {
      chase: this.chaseRig,
      cockpit: new AnchoredRig('cockpit', settings),
      hood: new AnchoredRig('hood', settings),
      tcam: new AnchoredRig('tcam', settings),
      free: this.freeRig,
    };
    this.activeId = options.initialRig ?? 'chase';
  }

  get activeRigId(): CameraRigId {
    return this.activeId;
  }

  /** Aktuális tartalék-lépcső követő állványnál, különben null. */
  get stage(): FallbackStage | null {
    return this.activeId === 'chase' ? this.chaseRig.stage : null;
  }

  /**
   * Állványváltás kérése; a következő képkocka határán lép életbe.
   * Szabad kamerára csak `openFreeCamera`-val lehet váltani.
   */
  requestSwitch(id: CameraRigId, mode: SwitchMode = 'cut'): boolean {
    if (id === 'free' || id === this.activeId) return false;
    this.pendingSwitch = { id, mode };
    return true;
  }

  /** Szabad kamera nyitása állapot-őrrel (W08 4.8). */
  openFreeCamera(state: GameState, view: CameraView): boolean {
    if (!canOpenFreeCamera(state) || this.activeId === 'free') return false;
    this.previousRigId = this.activeId;
    this.activeId = 'free';
    this.pendingSwitch = null;
    this.freeRig.reset(view);
    this.stats.rigSwitches++;
    return true;
  }

  /** Szabad kamera zárása: az előző állvány áll vissza. */
  closeFreeCamera(view: CameraView): boolean {
    if (this.activeId !== 'free') return false;
    this.activeId = this.previousRigId;
    this.rigs[this.activeId].reset(view);
    this.stats.rigSwitches++;
    return true;
  }

  /**
   * Játékállapot változása: ha a szabad kamera nyitva van és az új
   * állapot nem engedi, azonnal visszaáll az előző állvány (a legacy
   * fotómód-felülbírálás hibájának javítása).
   */
  notifyState(state: GameState, view: CameraView): void {
    if (this.activeId === 'free' && !canOpenFreeCamera(state)) {
      this.closeFreeCamera(view);
    }
  }

  update(view: CameraView, frameDtSec: number, input: CameraManagerInput, out: CameraPose): void {
    const dtSec = clampRange(frameDtSec, 0, 0.1);
    this.applyPendingSwitch(view);
    if (this.fadeAlpha01 > 0) {
      this.fadeAlpha01 = clampRange(
        this.fadeAlpha01 - dtSec / Math.max(this.settings.switchFadeSec, 1e-6),
        0,
        1,
      );
    }
    this.lookBack01 = dampToward(this.lookBack01, input.lookBack ? 1 : 0, 0.1, dtSec);
    if (Math.abs(this.lookBack01 - (input.lookBack ? 1 : 0)) < 0.001) {
      this.lookBack01 = input.lookBack ? 1 : 0;
    }
    this.rigInput.lookBack01 = this.lookBack01;

    const rig = this.rigs[this.activeId];
    rig.update(view, dtSec, this.rigInput as CameraInput, out);

    if (poseIsFinite(out)) {
      this.applyShake(view, dtSec, out);
    }
    if (!poseIsFinite(out)) {
      this.recoverFromNan(out);
    } else {
      this.checkInvariant(view, out);
      copyPose(out, this.lastValidPose);
      this.hasLastValidPose = true;
    }
    this.stats.recordFrame(
      dtSec,
      this.stage,
      this.world.lastExaminedStatic,
      this.world.lastExaminedDynamic,
    );
  }

  private applyPendingSwitch(view: CameraView): void {
    if (!this.pendingSwitch) return;
    const { id, mode } = this.pendingSwitch;
    this.pendingSwitch = null;
    this.activeId = id;
    this.rigs[id].reset(view);
    this.lookBack01 = 0;
    if (mode === 'fade') this.fadeAlpha01 = 1;
    this.stats.rigSwitches++;
  }

  private recoverFromNan(out: CameraPose): void {
    this.stats.nanRecoveries++;
    this.lastError = 'Nem véges kamera-póz: az előző érvényes póz marad.';
    if (this.hasLastValidPose) {
      copyPose(this.lastValidPose, out);
    } else {
      copyPose(blankCameraPose(), out);
      out.position.y = 2;
    }
  }

  /**
   * Korlátos rázás (≤ 2 cm, ≤ 0,3°), kikapcsolható. Külső állványnál
   * az amplitúdót a távolság-tartalék korlátozza, hogy az invariáns
   * rázás után is teljesüljön.
   */
  private applyShake(view: CameraView, dtSec: number, out: CameraPose): void {
    const s = this.settings;
    if (!s.shakeEnabled || view.shake01 <= 0) return;
    this.shakePhaseSec += dtSec;
    let amplitudeM = s.shakeMaxM * clampRange(view.shake01, 0, 1);
    const rig = this.rigs[this.activeId];
    const externalNow =
      rig.external && !(this.activeId === 'chase' && this.chaseRig.stage === 'hood');
    if (externalNow) {
      const headroomM = this.world.clearanceAt(out.position) - s.clearanceM;
      amplitudeM = Math.min(amplitudeM, Math.max(0, headroomM));
    }
    if (amplitudeM <= 0) return;
    const t = this.shakePhaseSec;
    // Komponensek úgy skálázva, hogy a vektor hossza ≤ amplitudeM legyen.
    out.position.x += amplitudeM * Math.sin(t * 47.3) * 0.5;
    out.position.y += amplitudeM * Math.sin(t * 59.1 + 1.7) * 0.7;
    out.position.z += amplitudeM * Math.sin(t * 41.7 + 4.1) * 0.5;
    const maxAngleRad = (s.shakeMaxDeg * Math.PI) / 180;
    const angleScale = (amplitudeM / s.shakeMaxM) * maxAngleRad;
    this.shakeQuat.x = Math.sin(t * 53.7 + 0.6) * angleScale * 0.5;
    this.shakeQuat.y = Math.sin(t * 43.9 + 2.9) * angleScale * 0.5;
    this.shakeQuat.z = 0;
    this.shakeQuat.w = 1;
    const length = Math.hypot(
      this.shakeQuat.x,
      this.shakeQuat.y,
      this.shakeQuat.z,
      this.shakeQuat.w,
    );
    this.shakeQuat.x /= length;
    this.shakeQuat.y /= length;
    this.shakeQuat.w /= length;
    this.baseQuat.x = out.orientation.x;
    this.baseQuat.y = out.orientation.y;
    this.baseQuat.z = out.orientation.z;
    this.baseQuat.w = out.orientation.w;
    quatMultiplyInto(this.baseQuat, this.shakeQuat, out.orientation);
  }

  private checkInvariant(view: CameraView, out: CameraPose): void {
    const rig = this.rigs[this.activeId];
    const externalNow =
      rig.external && !(this.activeId === 'chase' && this.chaseRig.stage === 'hood');
    if (!externalNow) return;
    const check = this.guard.check(
      this.activeId,
      this.stage,
      out.position,
      this.world,
      view.keepOut,
    );
    if (!check.ok) {
      // Éles build ('count' mód): végső tartalék a motorháztető-horgony.
      this.rigs.hood.update(view, 0, { lookBack01: 0 }, out);
    }
  }
}
