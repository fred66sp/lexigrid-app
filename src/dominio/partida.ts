/**
 * Estado de partida como datos puros (PRD §11.2, C-04, C-05, C-08). No conoce
 * Vue, DOM, SVG, reloj, red ni almacenamiento: solo recibe la partida del motor
 * y coordenadas de rejilla (RNF-03). La selección provisional y las encontradas
 * son estado de dominio; la vista se limita a derivarlo.
 */
import type { Colocacion, Coordenada, Partida } from "../motor/tipos.ts";

/** Motivos de rechazo de una trayectoria; el llamante puede comunicarlos. */
export const MOTIVOS_RECHAZO = [
  "trayectoria_vacia",
  "fuera_del_tablero",
  "trayectoria_discontinua",
  "trayectoria_no_recta",
  "sin_coincidencia",
] as const;

export type MotivoRechazo = (typeof MOTIVOS_RECHAZO)[number];

/** Resultado tipado de validar una trayectoria: coincide o se rechaza con causa. */
export type ResultadoSeleccion =
  | { readonly valida: true; readonly colocacion: Colocacion }
  | { readonly valida: false; readonly motivo: MotivoRechazo };

/** Recorrido de celdas en orden de selección. */
export type Trayectoria = readonly Coordenada[];

export interface EstadoPartida {
  readonly partida: Partida;
  readonly objetivos: readonly Colocacion[];
  readonly encontradas: readonly Colocacion[];
  readonly provisional: Trayectoria;
}

/** Estado inicial de una partida recién generada: nada encontrado ni provisional. */
export function crearEstadoPartida(partida: Partida): EstadoPartida {
  return {
    partida,
    objetivos: partida.objetivos,
    encontradas: [],
    provisional: [],
  };
}

function iguales(a: Coordenada, b: Coordenada): boolean {
  return a.fila === b.fila && a.columna === b.columna;
}

function recorridoIgual(a: readonly Coordenada[], b: readonly Coordenada[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    const celdaA = a[i];
    const celdaB = b[i];
    if (!celdaA || !celdaB || !iguales(celdaA, celdaB)) return false;
  }
  return true;
}

function estaDentro(tablero: Partida["tablero"], celda: Coordenada): boolean {
  return (
    Number.isInteger(celda.fila) &&
    Number.isInteger(celda.columna) &&
    celda.fila >= 0 &&
    celda.fila < tablero.filas &&
    celda.columna >= 0 &&
    celda.columna < tablero.columnas
  );
}

/** Comprueba geometría: celdas contiguas, alineadas en una sola de las ocho direcciones. */
function esTrayectoriaRecta(trayectoria: Trayectoria): MotivoRechazo | null {
  let pasoFila = 0;
  let pasoColumna = 0;
  for (let i = 1; i < trayectoria.length; i += 1) {
    const anterior = trayectoria[i - 1];
    const actual = trayectoria[i];
    if (!anterior || !actual) return "trayectoria_vacia";
    const deltaFila = actual.fila - anterior.fila;
    const deltaColumna = actual.columna - anterior.columna;
    if (Math.abs(deltaFila) > 1 || Math.abs(deltaColumna) > 1) {
      return "trayectoria_discontinua";
    }
    if (deltaFila === 0 && deltaColumna === 0) return "trayectoria_discontinua";
    if (i === 1) {
      pasoFila = deltaFila;
      pasoColumna = deltaColumna;
    } else if (deltaFila !== pasoFila || deltaColumna !== pasoColumna) {
      return "trayectoria_no_recta";
    }
  }
  return null;
}

/** La trayectoria recorre exactamente la colocación objetivo, en un sentido o en el inverso. */
function coincideConObjetivo(trayectoria: Trayectoria, objetivo: Colocacion): boolean {
  if (recorridoIgual(trayectoria, objetivo.celdas)) return true;
  const inversa = [...objetivo.celdas].reverse();
  return recorridoIgual(trayectoria, inversa);
}

/**
 * Valida una trayectoria de selección sin cambiar el estado. Debe ser una línea
 * recta continua dentro del tablero y coincidir con una colocación objetivo en
 * cualquiera de las ocho direcciones y en ambos sentidos (RF-26, RF-27).
 */
export function validarTrayectoria(
  estado: EstadoPartida,
  trayectoria: Trayectoria,
): ResultadoSeleccion {
  if (trayectoria.length === 0) return { valida: false, motivo: "trayectoria_vacia" };
  for (const celda of trayectoria) {
    if (!estaDentro(estado.partida.tablero, celda)) {
      return { valida: false, motivo: "fuera_del_tablero" };
    }
  }

  const problema = esTrayectoriaRecta(trayectoria);
  if (problema) return { valida: false, motivo: problema };

  const colocacion = estado.objetivos.find((objetivo) =>
    coincideConObjetivo(trayectoria, objetivo),
  );
  if (!colocacion) return { valida: false, motivo: "sin_coincidencia" };
  return { valida: true, colocacion };
}

/** Guarda la trayectoria provisional mientras se selecciona (RF-25). */
export function iniciarSeleccion(estado: EstadoPartida, trayectoria: Trayectoria): EstadoPartida {
  return { ...estado, provisional: [...trayectoria] };
}

/** Cancela la selección provisional sin tocar encontradas (RF-30, RF-31). */
export function cancelarSeleccion(estado: EstadoPartida): EstadoPartida {
  return estado.provisional.length === 0 ? estado : { ...estado, provisional: [] };
}

/**
 * Cierra una selección: si coincide, registra la colocación como encontrada y
 * limpia la provisional; si no coincide, cancela sin tocar encontradas (RF-30).
 */
export function completarSeleccion(
  estado: EstadoPartida,
  trayectoria: Trayectoria,
): EstadoPartida {
  const resultado = validarTrayectoria(estado, trayectoria);
  if (!resultado.valida) return cancelarSeleccion(estado);

  const yaEncontrada = estado.encontradas.some((encontrada) =>
    recorridoIgual(encontrada.celdas, resultado.colocacion.celdas),
  );
  if (yaEncontrada) return cancelarSeleccion(estado);

  return {
    ...estado,
    encontradas: [...estado.encontradas, resultado.colocacion],
    provisional: [],
  };
}

/** Pertenencia de una celda a las encontradas, para derivar el resaltado (RF-28, RF-34). */
export function esCeldaEncontrada(estado: EstadoPartida, celda: Coordenada): boolean {
  return estado.encontradas.some((encontrada) =>
    encontrada.celdas.some((ocupada) => iguales(ocupada, celda)),
  );
}
