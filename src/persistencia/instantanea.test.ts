/**
 * Esquema de instantánea (C-06, RF-53, RF-54, RF-57): ida y vuelta exacta de
 * configuración, versiones y estado; cualquier forma inválida se rechaza.
 */
import { describe, expect, it } from "vitest";
import { crearAlmacenMemoria } from "./almacen.ts";
import type { Instantanea } from "./instantanea.ts";
import { cargarInstantanea, esInstantanea, guardarInstantanea } from "./instantanea.ts";

const INSTANTANEA: Instantanea = {
  configuracion: {
    idioma: "es",
    categoriaId: "animales",
    nivel: "normal",
    modo: "clasico",
    filas: 10,
    columnas: 10,
    palabras: ["CASA", "PERRO"],
    relleno: ["A", "B", "C"],
    direcciones: ["N", "E", "S", "O"],
    listaPropia: [],
    semilla: 42,
  },
  versionGenerador: "generador-1",
  versionContenido: "contenido-1",
  estado: {
    ciclo: "pausada",
    encontradas: ["CASA", "PERRO"],
    ayudas: { pistasDisponibles: 1, pistasUsadas: 0, reveladas: 1, solucionUsada: false },
    intentos: { total: 7, acertados: 2 },
    transcurridoMs: 12_345,
  },
};

function clonar(modificar: (copia: Instantanea) => unknown): unknown {
  return modificar(JSON.parse(JSON.stringify(INSTANTANEA)) as Instantanea);
}

describe("instantánea (C-06, RF-54)", () => {
  it("guarda y restaura la misma instantánea", () => {
    const almacen = crearAlmacenMemoria();
    guardarInstantanea(almacen, INSTANTANEA);
    expect(cargarInstantanea(almacen)).toEqual({ ok: true, valor: INSTANTANEA });
  });

  it("acepta la forma completa", () => {
    expect(esInstantanea(INSTANTANEA)).toBe(true);
  });

  it.each<[string, unknown]>([
    ["configuración ausente", clonar((copia) => ({ ...copia, configuracion: null }))],
    [
      "idioma desconocido",
      clonar((copia) => ({ ...copia, configuracion: { ...copia.configuracion, idioma: "fr" } })),
    ],
    [
      "modo desconocido",
      clonar((copia) => ({ ...copia, configuracion: { ...copia.configuracion, modo: "zen" } })),
    ],
    [
      "direcciones vacías",
      clonar((copia) => ({ ...copia, configuracion: { ...copia.configuracion, direcciones: [] } })),
    ],
    [
      "dirección desconocida",
      clonar((copia) => ({
        ...copia,
        configuracion: { ...copia.configuracion, direcciones: ["X"] },
      })),
    ],
    [
      "semilla negativa",
      clonar((copia) => ({ ...copia, configuracion: { ...copia.configuracion, semilla: -1 } })),
    ],
    ["versión de generador vacía", clonar((copia) => ({ ...copia, versionGenerador: "" }))],
    ["versión de contenido vacía", clonar((copia) => ({ ...copia, versionContenido: "" }))],
    ["ciclo desconocido", clonar((copia) => ({ ...copia, estado: { ...copia.estado, ciclo: "volando" } }))],
    [
      "encontradas no textuales",
      clonar((copia) => ({ ...copia, estado: { ...copia.estado, encontradas: [1, 2] } })),
    ],
    [
      "pistas usadas por encima de las disponibles",
      clonar((copia) => ({
        ...copia,
        estado: {
          ...copia.estado,
          ayudas: { ...copia.estado.ayudas, pistasDisponibles: 1, pistasUsadas: 2 },
        },
      })),
    ],
    [
      "aciertos por encima de intentos",
      clonar((copia) => ({
        ...copia,
        estado: { ...copia.estado, intentos: { total: 1, acertados: 2 } },
      })),
    ],
    ["tiempo negativo", clonar((copia) => ({ ...copia, estado: { ...copia.estado, transcurridoMs: -5 } }))],
    [
      "tiempo no finito",
      clonar((copia) => ({ ...copia, estado: { ...copia.estado, transcurridoMs: null } })),
    ],
  ])("rechaza %s", (_caso, invalida) => {
    expect(esInstantanea(invalida)).toBe(false);
  });

  it("un registro con forma inválida se descarta y se informa", () => {
    const almacen = crearAlmacenMemoria();
    guardarInstantanea(almacen, INSTANTANEA);
    almacen.poner("lexigrid.instantanea", JSON.stringify({ version: 1, datos: { estado: {} } }));
    expect(cargarInstantanea(almacen)).toEqual({ ok: false, motivo: "corrupto" });
  });
});
