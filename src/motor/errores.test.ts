import { describe, expect, it } from "vitest";
import { DIRECCIONES_OCHO } from "./direcciones.ts";
import { ErrorGeneracion, esErrorGeneracion } from "./errores.ts";
import { generar } from "./generacion.ts";
import type { CodigoErrorMotor } from "./errores.ts";
import type { ConfiguracionMotor, Partida } from "./tipos.ts";

const ALFABETO = [..."ABCDEFGHIJKLMNÑOPQRSTUVWXYZ"];

function configuracion(cambios: Partial<ConfiguracionMotor> = {}): ConfiguracionMotor {
  return {
    filas: 3,
    columnas: 3,
    palabras: ["SOL"],
    direcciones: [...DIRECCIONES_OCHO],
    relleno: ALFABETO,
    semilla: 1,
    ...cambios,
  };
}

function capturar(config: ConfiguracionMotor): ErrorGeneracion {
  try {
    generar(config);
  } catch (error) {
    expect(esErrorGeneracion(error)).toBe(true);
    const tipado = error as ErrorGeneracion;
    expect(tipado).toBeInstanceOf(Error);
    expect(tipado.detalle.length).toBeGreaterThan(0);
    expect(tipado.accionSugerida.length).toBeGreaterThan(0);
    return tipado;
  }
  throw new Error("La generación debía fallar y devolvió una partida");
}

function esperarCodigo(config: ConfiguracionMotor, codigo: CodigoErrorMotor): ErrorGeneracion {
  const error = capturar(config);
  expect(error.codigo).toBe(codigo);
  return error;
}

describe("errores comprensibles (RF-11, I-10)", () => {
  it("rechaza una palabra que no cabe en ninguna dirección", () => {
    const error = esperarCodigo(configuracion({ palabras: ["ABCD"] }), "PALABRA_NO_CABE");
    expect(error.message).toContain("ABCD");
  });

  it("rechaza duplicados bajo la normalización única", () => {
    const error = esperarCodigo(
      configuracion({ palabras: ["niño", "NIÑO"], filas: 8, columnas: 8 }),
      "PALABRA_DUPLICADA",
    );
    expect(error.message).toContain("NIÑO");
  });

  it("rechaza dimensiones fuera de rango", () => {
    esperarCodigo(configuracion({ filas: 0 }), "CONFIGURACION_INVALIDA");
    esperarCodigo(configuracion({ columnas: 51 }), "CONFIGURACION_INVALIDA");
  });

  it("rechaza una lista de direcciones vacía", () => {
    esperarCodigo(configuracion({ direcciones: [] }), "CONFIGURACION_INVALIDA");
  });

  it("rechaza una dirección desconocida", () => {
    esperarCodigo(
      configuracion({ direcciones: ["NORTE" as never] }),
      "CONFIGURACION_INVALIDA",
    );
  });

  it("rechaza palabras vacías o con espacios", () => {
    esperarCodigo(configuracion({ palabras: [""] }), "CONFIGURACION_INVALIDA");
    esperarCodigo(configuracion({ palabras: ["CASA GRANDE"] }), "CONFIGURACION_INVALIDA");
  });

  it("rechaza una palabra descompuesta que rompería la correspondencia de celdas", () => {
    esperarCodigo(configuracion({ palabras: ["nin\u0303o"] }), "CONFIGURACION_INVALIDA");
  });

  it("rechaza una semilla no entera", () => {
    esperarCodigo(configuracion({ semilla: 1.5 }), "CONFIGURACION_INVALIDA");
  });

  it("rechaza relleno que no es un carácter normalizado", () => {
    esperarCodigo(configuracion({ relleno: ["a"] }), "RELLENO_INVALIDO");
    esperarCodigo(configuracion({ relleno: ["AB"] }), "RELLENO_INVALIDO");
    esperarCodigo(configuracion({ relleno: [] }), "RELLENO_INVALIDO");
  });

  it("una configuración imposible de completar agota el presupuesto sin colgarse", () => {
    const inicio = Date.now();
    const error = esperarCodigo(
      configuracion({
        filas: 2,
        columnas: 2,
        palabras: ["AB", "CD", "EF"],
        intentosMaximos: 200,
      }),
      "GENERACION_AGOTADA",
    );
    const duracion = Date.now() - inicio;

    expect(duracion).toBeLessThan(500);
    expect(error.message).toContain("200 intentos");
    expect(error.detalle).toContain("última causa");
    expect(error.accionSugerida).toContain("Amplía el tablero");
  });

  it("respeta el presupuesto de intentos configurado", () => {
    const error = esperarCodigo(
      configuracion({
        filas: 2,
        columnas: 2,
        palabras: ["AB", "CD", "EF"],
        intentosMaximos: 3,
      }),
      "GENERACION_AGOTADA",
    );
    expect(error.message).toContain("3 intentos");
  });

  it("es determinista también al fallar", () => {
    const config = configuracion({
      filas: 2,
      columnas: 2,
      palabras: ["AB", "CD", "EF"],
      intentosMaximos: 5,
    });
    const primero = capturar(config);
    const segundo = capturar(config);
    expect(segundo.codigo).toBe(primero.codigo);
    expect(segundo.detalle).toBe(primero.detalle);
  });

  it("no entrega ninguna partida parcial cuando falla", () => {
    let partida: Partida | undefined;
    try {
      partida = generar(configuracion({ filas: 2, palabras: ["ABCD"] }));
    } catch {
      expect(partida).toBeUndefined();
    }
  });
});
