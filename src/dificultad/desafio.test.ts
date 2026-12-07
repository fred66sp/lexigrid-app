/**
 * Desafío diario (RF-40, RF-41, D-11): misma clave → misma semilla, misma
 * configuración y mismo tablero; frontera UTC, idioma y versión del contenido.
 */
import { describe, expect, it } from "vitest";
import { obtenerDiccionario } from "../diccionarios/index.ts";
import { generar } from "../motor/index.ts";
import type { ClaveDesafioDiario } from "./desafio.ts";
import { configuracionDesafioDiario, fechaUtc, semillaDesafioDiario } from "./desafio.ts";

const DICCIONARIO = obtenerDiccionario("animales", "es");
const CLAVE: ClaveDesafioDiario = {
  fecha: "2026-12-08",
  idioma: "es",
  versionContenido: DICCIONARIO.version,
};

describe("política de fecha UTC (RF-41)", () => {
  it("la fecha de corte es UTC en formato AAAA-MM-DD", () => {
    expect(fechaUtc(new Date("2026-12-08T00:00:00.000Z"))).toBe("2026-12-08");
    expect(fechaUtc(new Date("2026-12-08T23:59:59.999Z"))).toBe("2026-12-08");
    expect(fechaUtc(new Date("2026-12-09T00:00:00.000Z"))).toBe("2026-12-09");
    // 00:30 con desfase +01:00 sigue siendo el día anterior en UTC.
    expect(fechaUtc(new Date("2026-12-09T00:30:00.000+01:00"))).toBe("2026-12-08");
  });

  it("la frontera del día cambia la semilla", () => {
    const antes = semillaDesafioDiario({ ...CLAVE, fecha: fechaUtc(new Date("2026-12-08T23:59:59.999Z")) });
    const despues = semillaDesafioDiario({ ...CLAVE, fecha: fechaUtc(new Date("2026-12-09T00:00:00.000Z")) });
    expect(antes).not.toBe(despues);
  });
});

describe("determinismo del desafío (RF-40)", () => {
  it("la misma clave produce la misma semilla, configuración y tablero", () => {
    const fecha = new Date("2026-12-08T12:00:00.000Z");
    const primera = configuracionDesafioDiario(DICCIONARIO, fecha);
    const segunda = configuracionDesafioDiario(DICCIONARIO, fecha);

    expect(primera.semilla).toBe(segunda.semilla);
    expect(primera.fecha).toBe("2026-12-08");
    expect(primera.configuracion).toEqual(segunda.configuracion);
    expect(generar(primera.configuracion)).toEqual(generar(segunda.configuracion));
  });

  it("cambiar la fecha, el idioma o la versión cambia la semilla", () => {
    const ingles = obtenerDiccionario("animales", "en");
    const versionDistinta = { ...DICCIONARIO, version: "9999.1.1" };

    const base = semillaDesafioDiario(CLAVE);
    const otraFecha = semillaDesafioDiario({ ...CLAVE, fecha: "2026-12-09" });
    const otroIdioma = semillaDesafioDiario({ ...CLAVE, idioma: "en" });
    const otraVersion = semillaDesafioDiario({ ...CLAVE, versionContenido: versionDistinta.version });

    expect(new Set([base, otraFecha, otroIdioma, otraVersion]).size).toBe(4);
    expect(
      configuracionDesafioDiario(ingles, new Date("2026-12-08T12:00:00.000Z")).configuracion,
    ).not.toEqual(
      configuracionDesafioDiario(DICCIONARIO, new Date("2026-12-08T12:00:00.000Z")).configuracion,
    );
  });
});
