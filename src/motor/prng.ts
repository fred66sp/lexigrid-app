/**
 * PRNG determinista y sembrado (C-12, D-02). Implementación propia de
 * mulberry32: entero de 32 bits, sin dependencias, sin reloj y sin estado global.
 * La misma semilla produce la misma secuencia en cualquier plataforma.
 */

export interface Prng {
  /** Entero sin signo de 32 bits; secuencia reproducible. */
  siguiente(): number;
  /** Entero en `[0, maximoExclusivo)`. */
  entero(maximoExclusivo: number): number;
  /** Elemento uniforme de una lista no vacía. */
  elegir<T>(lista: readonly T[]): T;
  /** Copia mezclada de la lista (Fisher-Yates), sin mutar la entrada. */
  mezclar<T>(lista: readonly T[]): T[];
}

export function crearPrng(semilla: number): Prng {
  let estado = semilla >>> 0;

  const siguiente = (): number => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  };

  const entero = (maximoExclusivo: number): number => {
    if (!Number.isInteger(maximoExclusivo) || maximoExclusivo <= 0) {
      throw new RangeError(`Máximo inválido para el PRNG: ${maximoExclusivo}`);
    }
    return siguiente() % maximoExclusivo;
  };

  const elegir = <T>(lista: readonly T[]): T => {
    if (lista.length === 0) throw new RangeError("No se puede elegir de una lista vacía");
    return lista[entero(lista.length)] as T;
  };

  const mezclar = <T>(lista: readonly T[]): T[] => {
    const copia = [...lista];
    for (let i = copia.length - 1; i > 0; i -= 1) {
      const j = entero(i + 1);
      const temporal = copia[i] as T;
      copia[i] = copia[j] as T;
      copia[j] = temporal;
    }
    return copia;
  };

  return { siguiente, entero, elegir, mezclar };
}

/**
 * Deriva la semilla de un intento a partir de la semilla de la partida.
 * Mezcla entera (estilo murmur3) para que intentos consecutivos no compartan
 * secuencias correlacionadas. Determinista y sin estado.
 */
export function derivarSemilla(semilla: number, intento: number): number {
  let h = ((semilla >>> 0) ^ Math.imul(intento + 1, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}
