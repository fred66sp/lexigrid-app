/**
 * Extensión de RNF-03 al dominio: en Node, sin DOM, sin Vue y sin
 * almacenamiento, el módulo carga y valida una trayectoria real.
 */
import { describe, expect, it } from "vitest";
import { DIRECCIONES_OCHO, generar } from "../motor/index.ts";

const ALFABETO = [..."ABCDEFGHIJKLMNÑOPQRSTUVWXYZ"];
const ALMACENAMIENTO = "localStorage";

describe("pureza del dominio (RNF-03)", () => {
  it("carga y opera en Node sin document, window ni almacenamiento", async () => {
    expect(globalThis).not.toHaveProperty("document");
    expect(globalThis).not.toHaveProperty("window");

    const descriptor = Object.getOwnPropertyDescriptor(globalThis, ALMACENAMIENTO);
    Object.defineProperty(globalThis, ALMACENAMIENTO, {
      configurable: true,
      get() {
        throw new Error("El dominio no puede acceder al almacenamiento");
      },
    });

    try {
      const dominio = await import("./partida.ts");
      const partida = generar({
        filas: 10,
        columnas: 10,
        palabras: ["CASA", "PERRO", "LUNA"],
        direcciones: [...DIRECCIONES_OCHO],
        relleno: ALFABETO,
        semilla: 3,
      });
      const estado = dominio.crearEstadoPartida(partida);
      const objetivo = estado.objetivos[0];
      expect(objetivo).toBeDefined();
      if (!objetivo) return;

      expect(dominio.validarTrayectoria(estado, objetivo.celdas)).toEqual({
        valida: true,
        colocacion: objetivo,
      });
    } finally {
      if (descriptor) Object.defineProperty(globalThis, ALMACENAMIENTO, descriptor);
      else Reflect.deleteProperty(globalThis, ALMACENAMIENTO);
    }
  });
});
