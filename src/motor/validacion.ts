import { normalizar } from "../comun/normalizacion.ts";
import { DIRECCIONES_OCHO, direccionesDeLectura, vectorDe } from "./direcciones.ts";
import type { Colocacion, Coordenada, Direccion, Partida, ResultadoValidacion, Tablero } from "./tipos.ts";

/** Firma canónica e independiente del sentido de un recorrido de celdas. */
function firmaRecorrido(celdas: readonly Coordenada[]): string {
  return celdas
    .map((c) => `${c.fila},${c.columna}`)
    .sort()
    .join(";");
}

/**
 * Todos los recorridos del tablero que leen exactamente el texto normalizado.
 * Sirve de validador independiente: no mira las colocaciones declaradas.
 */
export function buscarTrayectorias(
  tablero: Tablero,
  textoNormalizado: string,
  direcciones: readonly Direccion[],
): Coordenada[][] {
  const letras = [...textoNormalizado];
  if (letras.length === 0) return [];
  const vistas = new Set<string>();
  const trayectorias: Coordenada[][] = [];

  for (const nombre of direcciones) {
    const vector = vectorDe(nombre);
    for (let fila = 0; fila < tablero.filas; fila += 1) {
      for (let columna = 0; columna < tablero.columnas; columna += 1) {
        const celdas: Coordenada[] = [];
        for (let paso = 0; paso < letras.length; paso += 1) {
          const f = fila + vector.fila * paso;
          const c = columna + vector.columna * paso;
          if (f < 0 || f >= tablero.filas || c < 0 || c >= tablero.columnas) {
            celdas.length = 0;
            break;
          }
          if (normalizar(tablero.celdas[f]?.[c] ?? "") !== letras[paso]) {
            celdas.length = 0;
            break;
          }
          celdas.push({ fila: f, columna: c });
        }
        if (celdas.length !== letras.length) continue;
        const firma = firmaRecorrido(celdas);
        if (vistas.has(firma)) continue;
        vistas.add(firma);
        trayectorias.push(celdas);
      }
    }
  }

  return trayectorias;
}

function iguales(a: readonly Coordenada[], b: readonly Coordenada[]): boolean {
  return a.length === b.length && a.every((c, i) => c.fila === b[i]?.fila && c.columna === b[i]?.columna);
}

function esCoordenadaEntera(c: Coordenada | undefined): c is Coordenada {
  return (
    c !== undefined &&
    Number.isInteger(c.fila) &&
    Number.isInteger(c.columna) &&
    c.fila >= 0 &&
    c.columna >= 0
  );
}

/**
 * Valida una partida contra las invariantes I-01 a I-08 sin confiar en las
 * colocaciones declaradas: recalcula cada palabra desde su inicio, fin y
 * dirección y busca todas sus trayectorias posibles.
 *
 * `direccionesPermitidas` por defecto son las ocho; pasar las de la
 * configuración reproduce la selección real (C-04: permitidas y sus sentidos).
 */
export function validarPartida(
  partida: Partida,
  direccionesPermitidas: readonly Direccion[] = DIRECCIONES_OCHO,
): ResultadoValidacion {
  const problemas: string[] = [];
  const { tablero } = partida;

  if (
    !Number.isInteger(tablero.filas) ||
    tablero.filas <= 0 ||
    !Number.isInteger(tablero.columnas) ||
    tablero.columnas <= 0
  ) {
    problemas.push("I-01: dimensiones de tablero inválidas");
    return { valida: false, problemas };
  }
  if (tablero.celdas.length !== tablero.filas) {
    problemas.push("I-01: el número de filas de la matriz no coincide con el tablero");
  }

  for (let fila = 0; fila < tablero.filas; fila += 1) {
    const filaCeldas = tablero.celdas[fila];
    if (!filaCeldas || filaCeldas.length !== tablero.columnas) {
      problemas.push(`I-01: la fila ${fila} no tiene ${tablero.columnas} celdas`);
      continue;
    }
    for (let columna = 0; columna < tablero.columnas; columna += 1) {
      const celda = filaCeldas[columna];
      if (typeof celda !== "string" || [...celda].length !== 1) {
        problemas.push(`I-01: la celda (${fila}, ${columna}) no contiene exactamente un carácter`);
      }
    }
  }

  const lectura = direccionesDeLectura(direccionesValidasSinDuplicados(direccionesPermitidas, problemas));

  for (const colocacion of tablero.colocaciones) {
    validarColocacion(tablero, colocacion, direccionesPermitidas, problemas);
  }

  const objetivos = new Set<string>();
  for (const colocacion of tablero.colocaciones) {
    if (objetivos.has(colocacion.textoNormalizado)) {
      problemas.push(`I-06: la palabra ${colocacion.textoNormalizado} está colocada más de una vez`);
      continue;
    }
    objetivos.add(colocacion.textoNormalizado);

    const trayectorias = buscarTrayectorias(tablero, colocacion.textoNormalizado, lectura);
    if (trayectorias.length === 0) {
      problemas.push(`I-05: ${colocacion.textoNormalizado} no tiene trayectoria en el tablero`);
    } else if (trayectorias.length > 1) {
      problemas.push(`I-06: ${colocacion.textoNormalizado} admite ${trayectorias.length} trayectorias`);
    } else if (!iguales(trayectorias[0] ?? [], colocacion.celdas)) {
      problemas.push(`I-02: ${colocacion.textoNormalizado} no coincide con sus celdas declaradas`);
    }
  }

  return { valida: problemas.length === 0, problemas };
}

function direccionesValidasSinDuplicados(
  direcciones: readonly Direccion[],
  problemas: string[],
): Direccion[] {
  const unicas: Direccion[] = [];
  for (const nombre of direcciones) {
    if (!DIRECCIONES_OCHO.includes(nombre)) {
      problemas.push(`I-07: dirección desconocida ${String(nombre)}`);
      continue;
    }
    if (!unicas.includes(nombre)) unicas.push(nombre);
  }
  return unicas;
}

function validarColocacion(
  tablero: Tablero,
  colocacion: Colocacion,
  direccionesPermitidas: readonly Direccion[],
  problemas: string[],
): void {
  const etiqueta = colocacion.textoNormalizado || "(sin normalizar)";
  const esperado = normalizar(colocacion.textoMostrado);
  if (esperado !== colocacion.textoNormalizado) {
    problemas.push(`I-12: ${etiqueta} no usa la normalización única (${esperado})`);
  }
  if (!direccionesPermitidas.includes(colocacion.direccion)) {
    problemas.push(`I-07: ${etiqueta} usa la dirección ${colocacion.direccion}, no permitida`);
  }
  if (!DIRECCIONES_OCHO.includes(colocacion.direccion)) {
    problemas.push(`I-07: ${etiqueta} usa una dirección desconocida: ${String(colocacion.direccion)}`);
    return;
  }

  const letras = [...colocacion.textoNormalizado];
  const vector = vectorDe(colocacion.direccion);
  const celdas = letras.map((_, paso) => ({
    fila: colocacion.inicio.fila + vector.fila * paso,
    columna: colocacion.inicio.columna + vector.columna * paso,
  }));

  if (colocacion.celdas.length !== celdas.length) {
    problemas.push(
      `I-02: ${etiqueta} declara ${colocacion.celdas.length} celdas y tiene ${celdas.length} letras`,
    );
  }
  if (!esCoordenadaEntera(colocacion.inicio) || !esCoordenadaEntera(colocacion.fin)) {
    problemas.push(`I-03: ${etiqueta} tiene coordenadas no enteras o negativas`);
    return;
  }
  if (
    colocacion.fin.fila !== celdas[celdas.length - 1]?.fila ||
    colocacion.fin.columna !== celdas[celdas.length - 1]?.columna
  ) {
    problemas.push(`I-02: ${etiqueta} declara un final incoherente con su dirección`);
  }
  if (!iguales(colocacion.celdas, celdas)) {
    problemas.push(`I-02: ${etiqueta} declara celdas incoherentes con inicio, fin y dirección`);
  }

  const tableroCompleto =
    tablero.celdas.length >= tablero.filas && tablero.celdas.every((fila) => fila.length >= tablero.columnas);
  celdas.forEach((celda, paso) => {
    if (
      celda.fila < 0 ||
      celda.fila >= tablero.filas ||
      celda.columna < 0 ||
      celda.columna >= tablero.columnas
    ) {
      problemas.push(`I-03: ${etiqueta} sale de los límites en (${celda.fila}, ${celda.columna})`);
      return;
    }
    if (!tableroCompleto) return;
    const caracter = tablero.celdas[celda.fila]?.[celda.columna] ?? "";
    if (normalizar(caracter) !== letras[paso]) {
      problemas.push(`I-02: ${etiqueta} no coincide con la celda (${celda.fila}, ${celda.columna})`);
    }
  });
}
