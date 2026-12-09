import { normalizar } from "../comun/normalizacion.ts";
import { DIRECCIONES_OCHO, direccionesDeLectura, vectorDe } from "./direcciones.ts";
import { ErrorGeneracion } from "./errores.ts";
import type { Prng } from "./prng.ts";
import { crearPrng, derivarSemilla } from "./prng.ts";
import type { Colocacion, ConfiguracionMotor, Coordenada, Direccion, Partida, Tablero } from "./tipos.ts";
import { buscarTrayectorias } from "./validacion.ts";

/**
 * Versión del algoritmo de generación (RF-15). Cualquier cambio que altere los
 * tableros debe incrementarla: la partida guardada registra la versión usada y
 * reproducir con otra versión no se presenta como reproducción (RF-14).
 */
export const VERSION_GENERADOR = "1.1.0";

/** Presupuesto por defecto de intentos completos (I-09, D-03). */
export const INTENTOS_MAXIMOS_POR_DEFECTO = 200;

/** Límites que garantizan una terminación acotada y evitan consumos abusivos. */
const MAXIMO_LADO = 50;
const MAXIMO_CELDAS = 2500;
const MAXIMO_INTENTOS = 1000;

interface PalabraResuelta {
  mostrado: string;
  normalizado: string;
}

interface Candidata {
  inicio: Coordenada;
  fin: Coordenada;
  direccion: Direccion;
  celdas: Coordenada[];
  intersecciones: number;
}

interface TableroIntentado {
  celdas: string[][];
  colocaciones: Colocacion[];
}

interface FalloIntento {
  motivo: string;
}

function errorConfiguracion(detalle: string, accion: string): ErrorGeneracion {
  return new ErrorGeneracion("CONFIGURACION_INVALIDA", "Configuración de partida inválida", detalle, accion);
}

function enteroEnRango(valor: number, minimo: number, maximo: number): boolean {
  return Number.isInteger(valor) && valor >= minimo && valor <= maximo;
}

function cabeEnDireccion(largo: number, direccion: Direccion, filas: number, columnas: number): boolean {
  const vector = vectorDe(direccion);
  return Math.abs(vector.fila) * (largo - 1) < filas && Math.abs(vector.columna) * (largo - 1) < columnas;
}

/** Valida la configuración completa antes de gastar presupuesto (RF-11). */
function validarConfiguracion(config: ConfiguracionMotor): {
  palabras: PalabraResuelta[];
  intentosMaximos: number;
  semilla: number;
} {
  if (!enteroEnRango(config.filas, 1, MAXIMO_LADO) || !enteroEnRango(config.columnas, 1, MAXIMO_LADO)) {
    throw errorConfiguracion(
      `Las dimensiones deben ser enteros entre 1 y ${MAXIMO_LADO}; recibido ${config.filas}×${config.columnas}`,
      `Usa un tablero de entre 1 y ${MAXIMO_LADO} filas y columnas`,
    );
  }
  if (config.filas * config.columnas > MAXIMO_CELDAS) {
    throw errorConfiguracion(
      `El tablero tiene ${config.filas * config.columnas} celdas y el máximo es ${MAXIMO_CELDAS}`,
      "Reduce las dimensiones del tablero",
    );
  }
  if (!Number.isInteger(config.semilla)) {
    throw errorConfiguracion(
      `La semilla debe ser un entero de 32 bits; recibido ${String(config.semilla)}`,
      "Entrega una semilla entera, por ejemplo la derivada de la fecha o del contador de partidas",
    );
  }
  if (!Array.isArray(config.direcciones) || config.direcciones.length === 0) {
    throw errorConfiguracion("No hay direcciones permitidas", "Permite al menos una de las ocho direcciones");
  }
  const direcciones = new Set<Direccion>();
  for (const nombre of config.direcciones) {
    if (!DIRECCIONES_OCHO.includes(nombre)) {
      throw errorConfiguracion(
        `Dirección desconocida: ${String(nombre)}`,
        `Usa solo estas direcciones: ${DIRECCIONES_OCHO.join(", ")}`,
      );
    }
    direcciones.add(nombre);
  }

  if (!Array.isArray(config.relleno) || config.relleno.length === 0) {
    throw new ErrorGeneracion(
      "RELLENO_INVALIDO",
      "Lista de relleno vacía",
      "No hay caracteres con los que rellenar las celdas libres",
      "Aporta al menos un carácter de relleno en mayúsculas, por ejemplo A…Z o el alfabeto del idioma",
    );
  }
  for (const caracter of config.relleno) {
    if (typeof caracter !== "string" || [...caracter].length !== 1 || normalizar(caracter) !== caracter) {
      throw new ErrorGeneracion(
        "RELLENO_INVALIDO",
        "Carácter de relleno inválido",
        `${JSON.stringify(caracter)} no es un único carácter normalizado en mayúsculas`,
        'Usa caracteres sueltos ya normalizados, como "A" o "Ñ"',
      );
    }
  }

  if (!Array.isArray(config.palabras) || config.palabras.length === 0) {
    throw errorConfiguracion(
      "No hay palabras objetivo",
      "Aporta al menos una palabra ya resuelta por idioma y categoría",
    );
  }

  const resueltas: PalabraResuelta[] = [];
  const porClave = new Map<string, string>();
  for (const mostrado of config.palabras) {
    if (typeof mostrado !== "string" || mostrado.length === 0) {
      throw errorConfiguracion(
        "Hay una palabra vacía o que no es texto",
        "Retira las entradas vacías de la lista de palabras",
      );
    }
    if (/\s/u.test(mostrado)) {
      throw errorConfiguracion(
        `La palabra ${JSON.stringify(mostrado)} contiene espacios`,
        "Usa palabras contiguas; una sopa de letras no admite espacios",
      );
    }
    const normalizado = normalizar(mostrado);
    if ([...normalizado].length < 2) {
      throw errorConfiguracion(
        `La palabra ${JSON.stringify(mostrado)} tiene menos de dos letras normalizadas`,
        "Usa palabras de dos letras o más",
      );
    }
    // La celda muestra un carácter original por letra normalizada. Una forma
    // descompuesta (n + tilde combinable) o una ligadura que se expanda rompe
    // esa correspondencia: se rechaza en vez de alinear en silencio.
    if ([...mostrado].length !== [...normalizado].length) {
      throw errorConfiguracion(
        `La palabra ${JSON.stringify(mostrado)} no está en forma compuesta (NFC) o se expande al normalizar`,
        "Entrega las palabras en forma compuesta; una celda muestra un único carácter original por letra",
      );
    }
    const anterior = porClave.get(normalizado);
    if (anterior !== undefined) {
      throw new ErrorGeneracion(
        "PALABRA_DUPLICADA",
        "Palabra duplicada bajo la normalización única",
        `${JSON.stringify(anterior)} y ${JSON.stringify(mostrado)} comparten la clave ${normalizado}`,
        "Retira una de las dos entradas; dos palabras con la misma clave hacen ambigua la selección",
      );
    }
    porClave.set(normalizado, mostrado);

    const cabe = [...direcciones].some((direccion) =>
      cabeEnDireccion(normalizado.length, direccion, config.filas, config.columnas),
    );
    if (!cabe) {
      throw new ErrorGeneracion(
        "PALABRA_NO_CABE",
        "Palabra imposible de colocar",
        `${JSON.stringify(mostrado)} (${normalizado.length} letras) no cabe en ningún sentido de las direcciones permitidas sobre un tablero de ${config.filas}×${config.columnas}`,
        "Acorta la palabra, amplía el tablero o permite una dirección en la que quepa",
      );
    }

    resueltas.push({ mostrado, normalizado });
  }

  const intentosMaximos = config.intentosMaximos ?? INTENTOS_MAXIMOS_POR_DEFECTO;
  if (!enteroEnRango(intentosMaximos, 1, MAXIMO_INTENTOS)) {
    throw errorConfiguracion(
      `intentosMaximos debe ser un entero entre 1 y ${MAXIMO_INTENTOS}; recibido ${String(intentosMaximos)}`,
      `Ajusta intentosMaximos dentro de esos límites`,
    );
  }

  return { palabras: resueltas, intentosMaximos, semilla: config.semilla >>> 0 };
}

/** Busca todas las posiciones legales para una palabra y prefiere intersecciones. */
function candidatasDe(
  celdas: readonly (string | null)[][],
  filas: number,
  columnas: number,
  palabra: PalabraResuelta,
  direcciones: readonly Direccion[],
): Candidata[] {
  const letras = [...palabra.normalizado];
  const candidatas: Candidata[] = [];

  for (const nombre of direcciones) {
    const vector = vectorDe(nombre);
    for (let fila = 0; fila < filas; fila += 1) {
      for (let columna = 0; columna < columnas; columna += 1) {
        const finFila = fila + vector.fila * (letras.length - 1);
        const finColumna = columna + vector.columna * (letras.length - 1);
        if (finFila < 0 || finFila >= filas || finColumna < 0 || finColumna >= columnas) {
          continue;
        }
        const recorrido: Coordenada[] = [];
        let intersecciones = 0;
        let compatible = true;
        for (let paso = 0; paso < letras.length; paso += 1) {
          const f = fila + vector.fila * paso;
          const c = columna + vector.columna * paso;
          const ocupada = celdas[f]?.[c] ?? null;
          if (ocupada !== null) {
            // I-04: la intersección comparte el carácter normalizado, única
            // representación que hay en el tablero (las celdas no llevan
            // minúsculas ni diacríticos; el texto mostrado vive en las listas).
            if (ocupada !== letras[paso]) {
              compatible = false;
              break;
            }
            intersecciones += 1;
          }
          recorrido.push({ fila: f, columna: c });
        }
        if (!compatible) continue;
        candidatas.push({
          inicio: { fila, columna },
          fin: { fila: finFila, columna: finColumna },
          direccion: nombre,
          celdas: recorrido,
          intersecciones,
        });
      }
    }
  }

  return candidatas;
}

/**
 * Un intento completo: coloca todas las palabras en el orden ya mezclado,
 * rellena y exige que cada objetivo tenga una única trayectoria (I-05, I-06).
 */
function intentarTablero(
  palabras: readonly PalabraResuelta[],
  config: ConfiguracionMotor,
  prng: Prng,
): TableroIntentado | FalloIntento {
  const filas = config.filas;
  const columnas = config.columnas;
  const celdas: (string | null)[][] = Array.from({ length: filas }, () =>
    Array.from({ length: columnas }, () => null),
  );
  const colocaciones: Colocacion[] = [];

  for (const palabra of palabras) {
    const candidatas = candidatasDe(celdas, filas, columnas, palabra, config.direcciones);
    if (candidatas.length === 0) {
      return {
        motivo: `no queda ninguna posición compatible para ${JSON.stringify(palabra.mostrado)}`,
      };
    }
    const maximo = Math.max(...candidatas.map((c) => c.intersecciones));
    const mejores = candidatas.filter((c) => c.intersecciones === maximo);
    const elegida = prng.elegir(mejores) as Candidata;

    const letras = [...palabra.normalizado];
    elegida.celdas.forEach((celda, paso) => {
      if (celdas[celda.fila]?.[celda.columna] === null) {
        const fila = celdas[celda.fila] as (string | null)[];
        // El tablero solo contiene la representación normalizada (mayúsculas,
        // sin diacríticos): ni palabras objetivo ni relleno se distinguen por
        // la forma del carácter. El texto original vive en textoMostrado.
        fila[celda.columna] = letras[paso] ?? "";
      }
    });
    colocaciones.push({
      textoMostrado: palabra.mostrado,
      textoNormalizado: palabra.normalizado,
      inicio: elegida.inicio,
      fin: elegida.fin,
      direccion: elegida.direccion,
      celdas: elegida.celdas,
    });
  }

  const completas = celdas.map((fila) => fila.map((celda) => celda ?? prng.elegir(config.relleno)));
  const tablero: Tablero = { filas, columnas, celdas: completas, colocaciones };
  const lectura = direccionesDeLectura(config.direcciones);

  for (const colocacion of colocaciones) {
    const trayectorias = buscarTrayectorias(tablero, colocacion.textoNormalizado, lectura);
    if (trayectorias.length === 0) {
      return { motivo: `${JSON.stringify(colocacion.textoMostrado)} no tiene trayectoria válida` };
    }
    if (trayectorias.length > 1) {
      return {
        motivo: `${JSON.stringify(colocacion.textoMostrado)} admite ${trayectorias.length} trayectorias ambiguas`,
      };
    }
  }

  return { celdas: completas, colocaciones };
}

/**
 * Genera una partida determinista o lanza `ErrorGeneracion`.
 *
 * El presupuesto se mide en intentos, nunca en tiempo de reloj: el motor no lee
 * el reloj (C-01) y la misma entrada consume exactamente el mismo presupuesto.
 *
 * @throws {ErrorGeneracion} configuración imposible o presupuesto agotado.
 */
export function generar(config: ConfiguracionMotor): Partida {
  const { palabras, intentosMaximos, semilla } = validarConfiguracion(config);
  let ultimoMotivo = "ningún intento completó un tablero válido";

  for (let intento = 0; intento < intentosMaximos; intento += 1) {
    const prng = crearPrng(derivarSemilla(semilla, intento));
    // El orden es mezcla sembrada y luego longitud descendente, para que las
    // palabras largas tengan más libertad y el resultado dependa de la semilla.
    const ordenadas = prng.mezclar(palabras).sort((a, b) => b.normalizado.length - a.normalizado.length);
    const resultado = intentarTablero(ordenadas, config, prng);
    if ("motivo" in resultado) {
      ultimoMotivo = resultado.motivo;
      continue;
    }
    return {
      tablero: {
        filas: config.filas,
        columnas: config.columnas,
        celdas: resultado.celdas,
        colocaciones: resultado.colocaciones,
      },
      objetivos: resultado.colocaciones,
      semilla,
      versionGenerador: VERSION_GENERADOR,
      intentos: intento + 1,
    };
  }

  throw new ErrorGeneracion(
    "GENERACION_AGOTADA",
    `No se pudo generar un tablero válido en ${intentosMaximos} intentos`,
    `Semilla ${semilla}; última causa: ${ultimoMotivo}`,
    "Amplía el tablero, reduce el número o la longitud de las palabras, permite más direcciones o aumenta intentosMaximos",
  );
}

/** Alias explícito del verbo del contrato; misma función, mismo determinismo. */
export const generarPartida = generar;
