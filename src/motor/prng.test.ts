import { describe, expect, it } from "vitest";
import { crearPrng, derivarSemilla } from "./prng.ts";

describe("PRNG sembrado (C-12, D-02)", () => {
  it("la misma semilla produce la misma secuencia", () => {
    const a = crearPrng(123456);
    const b = crearPrng(123456);
    const secuenciaA = Array.from({ length: 50 }, () => a.siguiente());
    const secuenciaB = Array.from({ length: 50 }, () => b.siguiente());
    expect(secuenciaA).toEqual(secuenciaB);
  });

  it("semillas distintas producen secuencias distintas", () => {
    const prngA = crearPrng(1);
    const prngB = crearPrng(2);
    const a = Array.from({ length: 20 }, () => prngA.siguiente());
    const b = Array.from({ length: 20 }, () => prngB.siguiente());
    expect(a).not.toEqual(b);
  });

  it("entero respeta el rango solicitado", () => {
    const prng = crearPrng(99);
    for (let i = 0; i < 500; i += 1) {
      const valor = prng.entero(7);
      expect(valor).toBeGreaterThanOrEqual(0);
      expect(valor).toBeLessThan(7);
      expect(Number.isInteger(valor)).toBe(true);
    }
  });

  it("mezclar no muta la entrada y es determinista para la semilla", () => {
    const entrada = [1, 2, 3, 4, 5, 6, 7, 8];
    const copia = [...entrada];
    const uno = crearPrng(42).mezclar(entrada);
    const dos = crearPrng(42).mezclar(entrada);
    expect(entrada).toEqual(copia);
    expect(uno).toEqual(dos);
    expect([...uno].sort((x, y) => x - y)).toEqual(copia);
  });

  it("derivarSemilla separa los intentos de una misma semilla", () => {
    const semillas = new Set(Array.from({ length: 100 }, (_, i) => derivarSemilla(7, i)));
    expect(semillas.size).toBe(100);
  });

  it("rechaza límites inválidos en vez de devolver valores fuera de rango", () => {
    const prng = crearPrng(1);
    expect(() => prng.entero(0)).toThrow(RangeError);
    expect(() => prng.elegir([])).toThrow(RangeError);
  });
});
