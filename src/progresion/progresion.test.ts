/**
 * Puntuación, historial, estadísticas y logros derivados de partidas reales
 * (RF-62 a RF-70, E-05, E-09). Casos de partición y valores límite de las
 * definiciones documentadas en docs/DESIGN.md.
 */
import { describe, expect, it } from "vitest";
import { crearEstadoPartida } from "../dominio/partida.ts";
import type { Partida } from "../motor/index.ts";
import { DIRECCIONES_OCHO, generar } from "../motor/index.ts";
import { crearAlmacenMemoria } from "../persistencia/almacen.ts";
import {
  calcularEstadisticas,
  mejorPuntuacion,
  mejorTiempo,
  precision,
  rachas,
  tiempoMedio,
} from "./estadisticas.ts";
import type { RegistroPartida } from "./historial.ts";
import { cargarHistorial, crearRegistro, esHistorial, guardarHistorial } from "./historial.ts";
import {
  cargarLogros,
  esLogros,
  guardarLogros,
  IDS_LOGROS,
  logrosCumplidos,
  nuevosLogros,
} from "./logros.ts";
import { calcularPuntuacion } from "./puntuacion.ts";

const SIN_AYUDAS = { pistasDisponibles: 1, pistasUsadas: 0, reveladas: 0, solucionUsada: false };

function registro(parcial: Partial<RegistroPartida> = {}): RegistroPartida {
  return {
    fecha: "2026-12-01T12:00:00.000Z",
    modo: "clasico",
    categoria: "animales",
    nivel: "normal",
    idioma: "es",
    resultado: "completada",
    tiempoMs: 60_000,
    puntuacion: 500,
    encontradas: 6,
    totalObjetivos: 6,
    ayudas: SIN_AYUDAS,
    intentos: { total: 10, acertados: 6 },
    ...parcial,
  };
}

describe("puntuación reproducible (RF-62, E-05)", () => {
  it("aplica la fórmula documentada con segundos completos", () => {
    const ayudas = { pistasDisponibles: 2, pistasUsadas: 1, reveladas: 1, solucionUsada: false };
    const entrada = { encontradas: 6, transcurridoMs: 90_999, ayudas };
    expect(calcularPuntuacion(entrada)).toBe(6 * 100 - 90 - 25 - 50);
    expect(calcularPuntuacion(entrada)).toBe(calcularPuntuacion(entrada));
  });

  it("la solución resta una penalización única y nunca baja de cero", () => {
    expect(
      calcularPuntuacion({
        encontradas: 3,
        transcurridoMs: 10_000,
        ayudas: { pistasDisponibles: 0, pistasUsadas: 0, reveladas: 0, solucionUsada: true },
      }),
    ).toBe(300 - 10 - 100);
    expect(
      calcularPuntuacion({
        encontradas: 0,
        transcurridoMs: 600_000,
        ayudas: { pistasDisponibles: 0, pistasUsadas: 0, reveladas: 0, solucionUsada: true },
      }),
    ).toBe(0);
  });

  it("el registro deriva la puntuación del estado real", () => {
    const partida: Partida = generar({
      filas: 10,
      columnas: 10,
      palabras: ["CASA", "PERRO", "LUNA"],
      direcciones: [...DIRECCIONES_OCHO],
      relleno: [..."ABCDEFGHIJKLMNÑOPQRSTUVWXYZ"],
      semilla: 5,
    });
    const estado = crearEstadoPartida(partida, {
      pistasDisponibles: 1,
      ayudas: { pistasDisponibles: 1, pistasUsadas: 1, reveladas: 0, solucionUsada: false },
    });
    const entrada = crearRegistro({
      estado,
      categoria: "animales",
      nivel: "normal",
      idioma: "es",
      resultado: "abandonada",
      transcurridoMs: 30_000,
      fecha: "2026-12-08T10:00:00.000Z",
    });

    expect(entrada.resultado).toBe("abandonada");
    expect(entrada.puntuacion).toBe(0);
    expect(entrada.encontradas).toBe(0);
    expect(entrada.totalObjetivos).toBe(estado.objetivos.length);
    expect(esHistorial([entrada])).toBe(true);
  });
});

describe("mejores marcas con desempate (RF-64)", () => {
  it("puntuación máxima; empate a menor tiempo; después, la más reciente", () => {
    const lento = registro({ puntuacion: 500, tiempoMs: 90_000, fecha: "2026-12-01T10:00:00.000Z" });
    const rapido = registro({ puntuacion: 500, tiempoMs: 60_000, fecha: "2026-12-02T10:00:00.000Z" });
    const reciente = registro({
      puntuacion: 500,
      tiempoMs: 60_000,
      fecha: "2026-12-03T10:00:00.000Z",
    });
    const baja = registro({ puntuacion: 499, tiempoMs: 1_000 });

    expect(mejorPuntuacion([lento, rapido, reciente, baja])?.registro).toBe(reciente);
    expect(mejorPuntuacion([])).toBeNull();
  });

  it("mejor tiempo solo entre completadas con tiempo; empate a mayor puntuación", () => {
    const abandonada = registro({ resultado: "abandonada", tiempoMs: 1_000 });
    const rapida = registro({ tiempoMs: 50_000, puntuacion: 600 });
    const rapidaPeor = registro({ tiempoMs: 50_000, puntuacion: 550 });
    const lenta = registro({ tiempoMs: 70_000, puntuacion: 900 });

    expect(mejorTiempo([abandonada, rapidaPeor, rapida, lenta])?.registro).toBe(rapida);
    expect(mejorTiempo([abandonada])).toBeNull();
  });
});

describe("tiempo medio y precisión (RF-65, RF-66)", () => {
  it("la media excluye abandonadas e indica n", () => {
    const registros = [
      registro({ tiempoMs: 60_000 }),
      registro({ tiempoMs: 90_000 }),
      registro({ resultado: "abandonada", tiempoMs: 10_000 }),
    ];
    expect(tiempoMedio(registros)).toEqual({ mediaMs: 75_000, n: 2 });
    expect(tiempoMedio([registro({ resultado: "abandonada" })])).toBeNull();
    expect(tiempoMedio([])).toBeNull();
  });

  it("la precisión suma intentos y aciertos reales y no inventa sin intentos", () => {
    const registros = [
      registro({ intentos: { total: 10, acertados: 6 } }),
      registro({ intentos: { total: 5, acertados: 4 } }),
    ];
    expect(precision(registros)).toEqual({ aciertos: 10, intentos: 15, porcentaje: 67 });
    expect(precision([registro({ intentos: { total: 0, acertados: 0 } })])).toBeNull();
  });
});

describe("rachas con día de reinicio (RF-67)", () => {
  const dias = [
    registro({ fecha: "2026-12-01T09:00:00.000Z" }),
    registro({ fecha: "2026-12-02T09:00:00.000Z" }),
    registro({ fecha: "2026-12-02T20:00:00.000Z" }),
    registro({ fecha: "2026-12-04T09:00:00.000Z" }),
  ];

  it("cuenta días UTC consecutivos con al menos una completada", () => {
    expect(rachas(dias, "2026-12-04")).toEqual({ actual: 1, mejor: 2 });
  });

  it("la actual sigue viva si la última es hoy o ayer y se reinicia al pasar un día", () => {
    const dosDias = [dias[0], dias[1]].filter((elemento) => elemento !== undefined);
    expect(rachas(dosDias, "2026-12-02").actual).toBe(2);
    expect(rachas(dosDias, "2026-12-03").actual).toBe(2);
    expect(rachas(dosDias, "2026-12-04").actual).toBe(0);
    expect(rachas(dosDias, "2026-12-04").mejor).toBe(2);
  });

  it("las abandonadas no cuentan", () => {
    const mixto = [registro({ resultado: "abandonada", fecha: "2026-12-01T09:00:00.000Z" })];
    expect(rachas(mixto, "2026-12-01")).toEqual({ actual: 0, mejor: 0 });
  });
});

describe("estadísticas por categoría y dificultad (RF-68)", () => {
  it("sin partidas no hay grupos ni ceros inventados", () => {
    const estadisticas = calcularEstadisticas([], "2026-12-08");
    expect(estadisticas.partidas).toBe(0);
    expect(estadisticas.mejorPuntuacion).toBeNull();
    expect(estadisticas.tiempoMedio).toBeNull();
    expect(estadisticas.precision).toBeNull();
    expect(estadisticas.ayudas).toEqual({ pistas: 0, reveladas: 0, soluciones: 0 });
    expect(estadisticas.porCategoria).toEqual([]);
    expect(estadisticas.porNivel).toEqual([]);
  });

  it("agrupa solo combinaciones con partidas y cuenta abandonadas", () => {
    const estadisticas = calcularEstadisticas(
      [
        registro({ categoria: "animales", nivel: "normal", puntuacion: 500 }),
        registro({ categoria: "animales", nivel: "experto", resultado: "abandonada", puntuacion: 90 }),
      ],
      "2026-12-08",
    );
    expect(estadisticas.porCategoria).toEqual([
      { clave: "animales", partidas: 2, completadas: 1, mejorPuntuacion: 500 },
    ]);
    expect(estadisticas.porNivel.map((grupo) => grupo.clave)).toEqual(["experto", "normal"]);
  });
});

describe("logros una sola vez (RF-69, RF-70)", () => {
  it("el catálogo tiene identificadores únicos y un perfil nuevo no desbloquea nada", () => {
    expect(new Set(IDS_LOGROS).size).toBe(IDS_LOGROS.length);
    expect(logrosCumplidos([], "2026-12-08")).toEqual([]);
    expect(nuevosLogros([], "2026-12-08", [])).toEqual([]);
  });

  it("desbloquea por condiciones documentadas y no repite lo ya persistido", () => {
    const victoria = registro({ ayudas: SIN_AYUDAS });
    const experto = registro({ nivel: "experto", ayudas: { ...SIN_AYUDAS, pistasUsadas: 1 } });
    const historia = [victoria, experto, registro({ fecha: "2026-12-02T12:00:00.000Z" })];

    const cumplidos = logrosCumplidos(historia, "2026-12-02");
    expect(cumplidos).toEqual(["primera_victoria", "sin_ayudas", "tablero_experto", "racha_dos"]);
    expect(nuevosLogros(historia, "2026-12-02", ["primera_victoria"])).toEqual([
      "sin_ayudas",
      "tablero_experto",
      "racha_dos",
    ]);
    expect(nuevosLogros(historia, "2026-12-02", cumplidos)).toEqual([]);
  });

  it("una partida con ayuda no desbloquea «sin ayudas»", () => {
    const conPista = registro({ ayudas: { ...SIN_AYUDAS, pistasUsadas: 1 } });
    expect(logrosCumplidos([conPista], "2026-12-01")).toEqual(["primera_victoria"]);
  });

  it("historial y logros se persisten tras el envoltorio versionado", () => {
    const almacen = crearAlmacenMemoria();
    const historia = [registro()];
    guardarHistorial(almacen, historia);
    guardarLogros(almacen, ["primera_victoria"]);
    expect(cargarHistorial(almacen)).toEqual({ ok: true, valor: historia });
    expect(cargarLogros(almacen)).toEqual({ ok: true, valor: ["primera_victoria"] });
    expect(esLogros(["primera_victoria", "inventado"])).toBe(false);
    expect(esHistorial([{ ...registro(), fecha: "ayer" }])).toBe(false);
  });
});
