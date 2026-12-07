/**
 * Personalización de partida (RF-71 a RF-76, D-04): compone una
 * `ConfiguracionMotor` con límites validados y valida la lista propia con la
 * normalización única del proyecto. No conoce Vue, DOM ni persistencia.
 */
import { normalizar } from "../comun/normalizacion.ts";
import type { Diccionario, Idioma } from "../diccionarios/index.ts";
import type { ConfiguracionMotor, Direccion } from "../motor/index.ts";
import { crearPrng, DIRECCIONES_OCHO, ErrorGeneracion } from "../motor/index.ts";
import type { NivelDificultad } from "./niveles.ts";
import { alfabetoDeIdioma, parametrosDeNivel } from "./niveles.ts";

/**
 * Límites de la personalización (propuesta D-04, pendiente del PO). Las
 * dimensiones se mantienen en 7..20 y el total en 340 celdas para que el
 * tablero sea legible en móvil; el motor admite hasta 50 por lado.
 */
export const LIMITES_PERSONALIZACION = {
  filas: { minimo: 7, maximo: 20 },
  columnas: { minimo: 7, maximo: 20 },
  maximoCeldas: 340,
  palabras: { minimo: 1, maximo: 30 },
  longitud: { minimo: 3, maximo: 12 },
} as const;

/** Motivos por los que una entrada de la lista propia se rechaza (RF-75). */
export const MOTIVOS_ENTRADA = ["vacia", "duplicada", "longitud", "caracteres"] as const;

export type MotivoEntrada = (typeof MOTIVOS_ENTRADA)[number];

export interface EntradaRechazada {
  readonly texto: string;
  readonly motivo: MotivoEntrada;
}

export interface ResultadoListaPropia {
  readonly validas: readonly string[];
  readonly rechazadas: readonly EntradaRechazada[];
}

/**
 * Valida una lista propia entrada por entrada. No descarta entradas en
 * silencio: las inválidas vuelven marcadas con su motivo y solo las válidas
 * llegan a la partida. La clave de comparación es la normalización única.
 */
export function validarListaPropia(entradas: readonly string[]): ResultadoListaPropia {
  const validas: string[] = [];
  const rechazadas: EntradaRechazada[] = [];
  const vistas = new Set<string>();

  for (const original of entradas) {
    const texto = original.trim();
    if (texto.length === 0) {
      rechazadas.push({ texto: original, motivo: "vacia" });
      continue;
    }
    const clave = normalizar(texto);
    const largura = [...clave].length;
    if (
      largura < LIMITES_PERSONALIZACION.longitud.minimo ||
      largura > LIMITES_PERSONALIZACION.longitud.maximo
    ) {
      rechazadas.push({ texto, motivo: "longitud" });
      continue;
    }
    if (!/^[A-ZÑ]+$/u.test(clave)) {
      rechazadas.push({ texto, motivo: "caracteres" });
      continue;
    }
    if (vistas.has(clave)) {
      rechazadas.push({ texto, motivo: "duplicada" });
      continue;
    }
    vistas.add(clave);
    validas.push(texto);
  }

  return { validas, rechazadas };
}

/** Opciones de una partida personalizada; la longitud la fija el nivel. */
export interface OpcionesPersonalizacion {
  readonly filas: number;
  readonly columnas: number;
  readonly cantidadPalabras: number;
  readonly direcciones: readonly Direccion[];
  /** Lista propia opcional, una línea por entrada (la interpretación es de la vista). */
  readonly listaPropia?: readonly string[];
  readonly idioma: Idioma;
  readonly semilla: number;
  readonly nivel: NivelDificultad;
}

export interface ConfiguracionPersonalizada {
  readonly configuracion: ConfiguracionMotor;
  readonly rechazadas: readonly EntradaRechazada[];
}

function errorPersonalizacion(detalle: string, accion: string): ErrorGeneracion {
  return new ErrorGeneracion(
    "CONFIGURACION_INVALIDA",
    "Configuración personalizada inválida",
    detalle,
    accion,
  );
}

function enteroEnRango(valor: number, minimo: number, maximo: number): boolean {
  return Number.isInteger(valor) && valor >= minimo && valor <= maximo;
}

/**
 * Compone la configuración respetando los límites de D-04 y las reglas del
 * motor. La lista propia manda cuando tiene entradas; si no, se seleccionan
 * palabras del diccionario con el PRNG sembrado y el rango del nivel.
 */
export function configuracionPersonalizada(
  opciones: OpcionesPersonalizacion,
  diccionario: Diccionario,
): ConfiguracionPersonalizada {
  const { filas, columnas, cantidadPalabras, direcciones, semilla, nivel } = opciones;

  if (!enteroEnRango(filas, LIMITES_PERSONALIZACION.filas.minimo, LIMITES_PERSONALIZACION.filas.maximo)) {
    throw errorPersonalizacion(
      `Las filas deben ser enteros entre ${LIMITES_PERSONALIZACION.filas.minimo} y ${LIMITES_PERSONALIZACION.filas.maximo}; recibido ${filas}`,
      `Elige entre ${LIMITES_PERSONALIZACION.filas.minimo} y ${LIMITES_PERSONALIZACION.filas.maximo} filas`,
    );
  }
  if (
    !enteroEnRango(columnas, LIMITES_PERSONALIZACION.columnas.minimo, LIMITES_PERSONALIZACION.columnas.maximo)
  ) {
    throw errorPersonalizacion(
      `Las columnas deben ser enteros entre ${LIMITES_PERSONALIZACION.columnas.minimo} y ${LIMITES_PERSONALIZACION.columnas.maximo}; recibido ${columnas}`,
      `Elige entre ${LIMITES_PERSONALIZACION.columnas.minimo} y ${LIMITES_PERSONALIZACION.columnas.maximo} columnas`,
    );
  }
  if (filas * columnas > LIMITES_PERSONALIZACION.maximoCeldas) {
    throw errorPersonalizacion(
      `El tablero tiene ${filas * columnas} celdas y el máximo legible es ${LIMITES_PERSONALIZACION.maximoCeldas}`,
      "Reduce las dimensiones del tablero",
    );
  }

  if (direcciones.length === 0) {
    throw errorPersonalizacion(
      "No hay direcciones permitidas",
      "Permite al menos una de las ocho direcciones",
    );
  }
  const unicas = new Set<Direccion>();
  for (const direccion of direcciones) {
    if (!DIRECCIONES_OCHO.includes(direccion)) {
      throw errorPersonalizacion(
        `Dirección desconocida: ${String(direccion)}`,
        `Usa solo estas direcciones: ${DIRECCIONES_OCHO.join(", ")}`,
      );
    }
    unicas.add(direccion);
  }

  const parametros = parametrosDeNivel(nivel);
  const listaPropia = opciones.listaPropia ?? [];
  const usaListaPropia = listaPropia.some((entrada) => entrada.trim().length > 0);
  let palabras: readonly string[];
  let rechazadas: readonly EntradaRechazada[] = [];

  if (usaListaPropia) {
    const resultado = validarListaPropia(listaPropia);
    rechazadas = resultado.rechazadas;
    if (resultado.validas.length === 0) {
      throw errorPersonalizacion(
        "La lista propia no contiene ninguna entrada válida",
        "Corrige las entradas señaladas o vacía la lista para usar el diccionario",
      );
    }
    if (resultado.validas.length > LIMITES_PERSONALIZACION.palabras.maximo) {
      throw errorPersonalizacion(
        `La lista propia tiene ${resultado.validas.length} palabras y el máximo es ${LIMITES_PERSONALIZACION.palabras.maximo}`,
        "Reduce la lista propia",
      );
    }
    palabras = resultado.validas;
  } else {
    if (
      !enteroEnRango(
        cantidadPalabras,
        LIMITES_PERSONALIZACION.palabras.minimo,
        LIMITES_PERSONALIZACION.palabras.maximo,
      )
    ) {
      throw errorPersonalizacion(
        `La cantidad de palabras debe ser un entero entre ${LIMITES_PERSONALIZACION.palabras.minimo} y ${LIMITES_PERSONALIZACION.palabras.maximo}; recibido ${cantidadPalabras}`,
        "Ajusta la cantidad de palabras",
      );
    }
    const candidatas = diccionario.palabras.filter(
      (palabra) =>
        palabra.longitud >= parametros.longitudMinima && palabra.longitud <= parametros.longitudMaxima,
    );
    if (candidatas.length < cantidadPalabras) {
      throw errorPersonalizacion(
        `Se piden ${cantidadPalabras} palabras de ${parametros.longitudMinima} a ${parametros.longitudMaxima} letras y el diccionario tiene ${candidatas.length}`,
        "Reduce la cantidad de palabras o elige otra dificultad",
      );
    }
    palabras = crearPrng(semilla)
      .mezclar(candidatas)
      .slice(0, cantidadPalabras)
      .map((palabra) => palabra.texto);
  }

  return {
    configuracion: {
      filas,
      columnas,
      palabras,
      direcciones: [...unicas],
      relleno: [...alfabetoDeIdioma(diccionario.idioma)],
      semilla,
    },
    rechazadas,
  };
}
