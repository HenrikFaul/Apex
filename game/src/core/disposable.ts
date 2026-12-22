/**
 * Erőforrás-hatókörök és szivárgás-számláló (W02, QG-MEM-02 előkészítése).
 *
 * Minden figyelő, időzítő, GPU-erőforrás `Disposable`-t ad vissza; a tulajdonos
 * `DisposableStore`-ba gyűjti őket, és egy helyen szabadít fel mindent.
 * A `LeakRegistry` számolja az élő, regisztrált erőforrásokat címkénként,
 * így tesztben bizonyítható: 100 újraindítás után 0 maradó figyelő/időzítő.
 */

import { ApexError, ErrorCode, err, ok } from './result';
import type { Result } from './result';

export interface Disposable {
  dispose(): void;
}

export function toDisposable(fn: () => void): Disposable {
  let disposed = false;
  return {
    dispose(): void {
      if (disposed) return;
      disposed = true;
      fn();
    },
  };
}

/** LIFO sorrendben szabadít fel; a dispose idempotens. */
export class DisposableStore implements Disposable {
  private items: Disposable[] = [];
  private isDisposed = false;

  get disposed(): boolean {
    return this.isDisposed;
  }

  get size(): number {
    return this.items.length;
  }

  add<T extends Disposable>(item: T): T {
    if (this.isDisposed) {
      // Nem nyeljük el: felszabadítjuk, amit kaptunk, és hibát dobunk,
      // mert ez életciklus-hiba a hívónál.
      item.dispose();
      throw new ApexError({
        code: ErrorCode.ResourceDisposed,
        category: 'resource',
        message: 'DisposableStore: már felszabadított tárolóhoz nem lehet hozzáadni.',
      });
    }
    this.items.push(item);
    return item;
  }

  addCallback(fn: () => void): Disposable {
    return this.add(toDisposable(fn));
  }

  dispose(): void {
    if (this.isDisposed) return;
    this.isDisposed = true;
    const errors: string[] = [];
    for (let i = this.items.length - 1; i >= 0; i -= 1) {
      try {
        this.items[i]?.dispose();
      } catch (thrown) {
        errors.push(thrown instanceof Error ? thrown.message : String(thrown));
      }
    }
    this.items = [];
    if (errors.length > 0) {
      throw new ApexError({
        code: ErrorCode.Internal,
        category: 'resource',
        message: 'DisposableStore: felszabadítás közben hiba történt.',
        issues: errors,
      });
    }
  }
}

/**
 * Élő erőforrások nyilvántartása. A `register` visszaadott Disposable-ja
 * felszabadításkor kiveszi magát a nyilvántartásból.
 */
export class LeakRegistry {
  private readonly live = new Map<string, number>();
  private totalRegistered = 0;

  register(label: string): Disposable {
    this.live.set(label, (this.live.get(label) ?? 0) + 1);
    this.totalRegistered += 1;
    return toDisposable(() => {
      const count = (this.live.get(label) ?? 0) - 1;
      if (count <= 0) this.live.delete(label);
      else this.live.set(label, count);
    });
  }

  /** Meglévő Disposable becsomagolása: felszabadításkor mindkettő lefut. */
  track<T extends Disposable>(item: T, label: string): Disposable {
    const token = this.register(label);
    return toDisposable(() => {
      try {
        item.dispose();
      } finally {
        token.dispose();
      }
    });
  }

  get liveCount(): number {
    let sum = 0;
    for (const count of this.live.values()) sum += count;
    return sum;
  }

  get totalCount(): number {
    return this.totalRegistered;
  }

  liveByLabel(): Readonly<Record<string, number>> {
    return Object.fromEntries(this.live);
  }

  /** Result-ként jelent, hogy kapuban és tesztben egyaránt használható legyen. */
  assertNoLeaks(): Result<void, ApexError> {
    if (this.liveCount === 0) return ok(undefined);
    const issues = [...this.live.entries()].map(([label, count]) => `${label}: ${count} élő`);
    return err(
      new ApexError({
        code: ErrorCode.ResourceLeak,
        category: 'resource',
        message: `Szivárgás: ${this.liveCount} erőforrás nem lett felszabadítva.`,
        issues,
        context: { liveCount: this.liveCount },
      }),
    );
  }

  /** Csak teszthez: a nyilvántartás ürítése a tokenek érintése nélkül. */
  resetForTests(): void {
    this.live.clear();
    this.totalRegistered = 0;
  }
}

/** Folyamat-szintű nyilvántartás; tesztekben saját példány ajánlott. */
export const leakRegistry = new LeakRegistry();
