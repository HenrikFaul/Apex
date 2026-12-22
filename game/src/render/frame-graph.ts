/**
 * Képkocka-gráf váz (W03 4.5): pass-ok rendezett listája deklarált
 * bemenetekkel/kimenetekkel, átmeneti célpuffer-készlet leíró szerint,
 * és állapot-őr, amely kilépéskor visszaállítja az előző állapotot.
 *
 * Legacy-tanulság: a fekete-kép hibák egy része vissza nem állított
 * render-állapotból eredt. Itt a képkocka végén a verem üres kell legyen,
 * különben fejlesztői ellenőrzésben kivétel.
 *
 * A gráf nem ismeri a three.js-t: a célpuffer konkrét típusa generikus,
 * a létrehozást/felszabadítást a burok adja. Így a rendezés, a készlet és
 * az őr Node-ban egységtesztelhető.
 */

import { ApexError, ErrorCode } from '../core/result';
import { expectedTargetSize } from './resolution';
import type { ResolvedSize, TargetDesc } from './types';

export interface PassContext<Target> {
  readonly displaySize: ResolvedSize;
  /** Bemeneti célpuffer név szerint; hiányzó bemenet programhiba. */
  input(name: string): Target;
  /** A pass kimenete; 'screen' esetén undefined (közvetlenül a vászonra). */
  output(): Target | undefined;
  readonly guard: StateGuard<Target>;
}

export interface FramePass<Target> {
  readonly name: string;
  readonly inputs: readonly string[];
  readonly output: string | 'screen';
  readonly outputDesc?: TargetDesc;
  execute(ctx: PassContext<Target>): void;
}

function graphError(message: string, context: Record<string, string>): ApexError {
  return new ApexError({ code: ErrorCode.Internal, category: 'internal', message, context });
}

/**
 * Pass-ok topológiai rendezése a deklarált függőségek szerint.
 * Körkörös függés, hiányzó bemenet és duplikált kimenet kivétel —
 * nem néma tartalék.
 */
export function orderPasses<Target>(passes: readonly FramePass<Target>[]): FramePass<Target>[] {
  const producer = new Map<string, FramePass<Target>>();
  for (const pass of passes) {
    if (pass.output !== 'screen') {
      if (producer.has(pass.output)) {
        throw graphError(`Képkocka-gráf: a(z) ${pass.output} célpuffert két pass is írja.`, {
          target: pass.output,
        });
      }
      if (pass.outputDesc === undefined) {
        throw graphError(`Képkocka-gráf: a(z) ${pass.name} pass kimenetéhez nincs leíró.`, {
          pass: pass.name,
        });
      }
      producer.set(pass.output, pass);
    }
  }
  const ordered: FramePass<Target>[] = [];
  const done = new Set<string>();
  const visiting = new Set<string>();
  const visit = (pass: FramePass<Target>): void => {
    if (done.has(pass.name)) return;
    if (visiting.has(pass.name)) {
      throw graphError(`Képkocka-gráf: körkörös függés a(z) ${pass.name} pass körül.`, {
        pass: pass.name,
      });
    }
    visiting.add(pass.name);
    for (const input of pass.inputs) {
      const source = producer.get(input);
      if (source === undefined) {
        throw graphError(
          `Képkocka-gráf: a(z) ${pass.name} pass bemenete (${input}) senki nem állítja elő.`,
          { pass: pass.name, input },
        );
      }
      visit(source);
    }
    visiting.delete(pass.name);
    done.add(pass.name);
    ordered.push(pass);
  };
  for (const pass of passes) visit(pass);
  return ordered;
}

export interface TargetFactory<Target> {
  create(desc: TargetDesc, size: ResolvedSize): Target;
  resize(target: Target, desc: TargetDesc, size: ResolvedSize): void;
  dispose(target: Target): void;
  sizeOf(target: Target): ResolvedSize;
}

interface PooledTarget<Target> {
  readonly desc: TargetDesc;
  readonly target: Target;
  inUse: boolean;
}

function descKey(desc: TargetDesc): string {
  return `${desc.format}|${desc.scale}|${desc.samples}`;
}

/**
 * Átmeneti célpufferek készlete. Azonos leíró újrahasznosul, eltérő nem.
 * Átméretezés EGY helyen történik (itt): minden készletbeli célpuffer
 * új méretet kap, és az invariáns ellenőrizhető.
 */
export class TargetPool<Target> {
  private readonly factory: TargetFactory<Target>;
  private readonly entries: PooledTarget<Target>[] = [];
  private displaySize: ResolvedSize;
  private created = 0;

  constructor(factory: TargetFactory<Target>, displaySize: ResolvedSize) {
    this.factory = factory;
    this.displaySize = displaySize;
  }

  get size(): number {
    return this.entries.length;
  }

  /** Létrehozott célpufferek összesen (szivárgás-figyeléshez). */
  get createdCount(): number {
    return this.created;
  }

  get inUseCount(): number {
    return this.entries.filter((e) => e.inUse).length;
  }

  acquire(desc: TargetDesc): Target {
    const key = descKey(desc);
    for (const entry of this.entries) {
      if (!entry.inUse && descKey(entry.desc) === key) {
        entry.inUse = true;
        return entry.target;
      }
    }
    const target = this.factory.create(desc, expectedTargetSize(desc, this.displaySize));
    this.created += 1;
    this.entries.push({ desc, target, inUse: true });
    return target;
  }

  release(target: Target): void {
    const entry = this.entries.find((e) => e.target === target);
    if (entry === undefined || !entry.inUse) {
      throw graphError('TargetPool: ismeretlen vagy már visszaadott célpuffer visszaadása.', {});
    }
    entry.inUse = false;
  }

  /** Minden célpuffer átméretezése az új megjelenítési mérethez (W03 4.4). */
  resizeAll(displaySize: ResolvedSize): void {
    this.displaySize = displaySize;
    for (const entry of this.entries) {
      this.factory.resize(entry.target, entry.desc, expectedTargetSize(entry.desc, displaySize));
    }
  }

  /**
   * Invariáns: minden célpuffer mérete egyezik a leírója szerint várttal.
   * Fejlesztői buildben minden képkocka elején ellenőrizve.
   */
  assertInvariant(): void {
    for (const entry of this.entries) {
      const expected = expectedTargetSize(entry.desc, this.displaySize);
      const actual = this.factory.sizeOf(entry.target);
      if (actual.width !== expected.width || actual.height !== expected.height) {
        throw graphError(
          `Célpuffer-invariáns sérült: várt ${expected.width}×${expected.height}, kapott ${actual.width}×${actual.height}.`,
          { desc: descKey(entry.desc) },
        );
      }
    }
  }

  disposeAll(): void {
    for (const entry of this.entries) this.factory.dispose(entry.target);
    this.entries.length = 0;
  }
}

/** Visszaállítható render-állapot (célpuffer, nézetablak, vágóablak) leírója. */
export interface RenderStateSnapshot<Target> {
  readonly target: Target | undefined;
  readonly viewport: { x: number; y: number; width: number; height: number };
  readonly scissorTest: boolean;
}

export interface StateBackend<Target> {
  read(): RenderStateSnapshot<Target>;
  write(state: RenderStateSnapshot<Target>): void;
}

/**
 * Állapot-őr veremmel: a pass csak ezen át állíthat állapotot; kilépéskor
 * az előző állapot visszaáll. Kiegyensúlyozatlan verem képkocka-végén
 * kivétel (a szándékosan vissza nem állító pass tesztje ezt várja).
 */
export class StateGuard<Target> {
  private readonly backend: StateBackend<Target>;
  private readonly stack: RenderStateSnapshot<Target>[] = [];

  constructor(backend: StateBackend<Target>) {
    this.backend = backend;
  }

  get depth(): number {
    return this.stack.length;
  }

  /** Állapot beállítása őrrel; a visszaadott függvény állítja vissza. */
  push(next: RenderStateSnapshot<Target>): () => void {
    this.stack.push(this.backend.read());
    this.backend.write(next);
    let popped = false;
    return () => {
      if (popped) {
        throw graphError('StateGuard: ugyanaz a visszaállítás kétszer futott.', {});
      }
      popped = true;
      const previous = this.stack.pop();
      if (previous === undefined) {
        throw graphError('StateGuard: üres veremből visszaállítás.', {});
      }
      this.backend.write(previous);
    };
  }

  /** Képkocka vége: a veremnek üresnek kell lennie. */
  assertBalanced(): void {
    if (this.stack.length !== 0) {
      throw graphError(
        `StateGuard: a képkocka végén ${this.stack.length} vissza nem állított állapot maradt.`,
        { depth: String(this.stack.length) },
      );
    }
  }
}

/**
 * Egy képkocka végrehajtása: pass-ok sorban, kimenetek készletből,
 * képkocka végén minden átmeneti célpuffer visszakerül és a verem üres.
 * Hiba esetén is felszabadít, majd továbbdob (nincs elnyelt hiba).
 */
export class FrameGraph<Target> {
  private readonly passes: FramePass<Target>[];
  private readonly pool: TargetPool<Target>;
  private readonly guard: StateGuard<Target>;

  constructor(
    passes: readonly FramePass<Target>[],
    pool: TargetPool<Target>,
    guard: StateGuard<Target>,
  ) {
    this.passes = orderPasses(passes);
    this.pool = pool;
    this.guard = guard;
  }

  get passNames(): readonly string[] {
    return this.passes.map((p) => p.name);
  }

  execute(displaySize: ResolvedSize): void {
    const produced = new Map<string, Target>();
    const acquired: Target[] = [];
    try {
      for (const pass of this.passes) {
        let outputTarget: Target | undefined;
        if (pass.output !== 'screen' && pass.outputDesc !== undefined) {
          outputTarget = this.pool.acquire(pass.outputDesc);
          acquired.push(outputTarget);
          produced.set(pass.output, outputTarget);
        }
        const ctx: PassContext<Target> = {
          displaySize,
          guard: this.guard,
          input: (name) => {
            const target = produced.get(name);
            if (target === undefined) {
              throw graphError(`Képkocka-gráf: hiányzó bemenet futás közben: ${name}.`, {
                pass: pass.name,
                input: name,
              });
            }
            return target;
          },
          output: () => outputTarget,
        };
        pass.execute(ctx);
      }
      this.guard.assertBalanced();
    } finally {
      for (const target of acquired) this.pool.release(target);
    }
  }
}
