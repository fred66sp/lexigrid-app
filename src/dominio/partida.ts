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

/** Modos de juego (RF-37 a RF-39, D-06). El modo no percibe el reloj. */
export const MODOS_JUEGO = ["clasico", "contrarreloj", "relajado"] as const;

export type ModoJuego = (typeof MODOS_JUEGO)[number];

/** Límite del Contrarreloj en segundos; la vista lo consume con reloj inyectado. */
export const LIMITE_CONTRARRELOJ_SEGUNDOS = 180;

/**
 * Ciclo de vida documentado (C-05, E-02):
 * preparada → en_curso → pausada → en_curso → completada | abandonada.
 * Completada y abandonada son finales.
 */
export const ESTADOS_CICLO = ["preparada", "en_curso", "pausada", "completada", "abandonada"] as const;

export type EstadoCiclo = (typeof ESTADOS_CICLO)[number];

/** Ayudas de la partida (RF-58 a RF-61). La pista consume una disponible. */
export interface AyudasPartida {
  readonly pistasDisponibles: number;
  readonly pistasUsadas: number;
  readonly reveladas: number;
  readonly solucionUsada: boolean;
}

/** Intentos reales de selección, para la precisión (RF-66). */
export interface IntentosSeleccion {
  readonly total: number;
  readonly acertados: number;
}

export interface OpcionesEstadoPartida {
  readonly modo?: ModoJuego;
  /** `null` sin límite; en Contrarreloj el valor por defecto es el documentado. */
  readonly limiteTiempoSegundos?: number | null;
  readonly ciclo?: EstadoCiclo;
  /** Pistas que concede el nivel; por defecto ninguna. */
  readonly pistasDisponibles?: number;
  /** Ayudas ya consumidas al restaurar una instantánea. */
  readonly ayudas?: AyudasPartida;
  /** Intentos ya registrados al restaurar una instantánea. */
  readonly intentos?: IntentosSeleccion;
}

export interface EstadoPartida {
  readonly partida: Partida;
  readonly objetivos: readonly Colocacion[];
  readonly encontradas: readonly Colocacion[];
  readonly provisional: Trayectoria;
  readonly ciclo: EstadoCiclo;
  readonly modo: ModoJuego;
  /** Límite temporal del modo; solo Contrarreloj lo usa. */
  readonly limiteTiempoSegundos: number | null;
  readonly ayudas: AyudasPartida;
  readonly intentos: IntentosSeleccion;
}

/**
 * Estado inicial de una partida generada. Por defecto queda `en_curso` porque
 * la pantalla de configuración vive fuera del dominio; `preparada` está
 * disponible para una partida generada que aún no se ha empezado.
 */
export function crearEstadoPartida(partida: Partida, opciones: OpcionesEstadoPartida = {}): EstadoPartida {
  const modo = opciones.modo ?? "clasico";
  const ayudas: AyudasPartida = opciones.ayudas ?? {
    pistasDisponibles: opciones.pistasDisponibles ?? 0,
    pistasUsadas: 0,
    reveladas: 0,
    solucionUsada: false,
  };
  return {
    partida,
    objetivos: partida.objetivos,
    encontradas: [],
    provisional: [],
    ciclo: opciones.ciclo ?? "en_curso",
    modo,
    limiteTiempoSegundos:
      opciones.limiteTiempoSegundos !== undefined
        ? opciones.limiteTiempoSegundos
        : modo === "contrarreloj"
          ? LIMITE_CONTRARRELOJ_SEGUNDOS
          : null,
    ayudas,
    intentos: opciones.intentos ?? { total: 0, acertados: 0 },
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
export function validarTrayectoria(estado: EstadoPartida, trayectoria: Trayectoria): ResultadoSeleccion {
  if (trayectoria.length === 0) return { valida: false, motivo: "trayectoria_vacia" };
  for (const celda of trayectoria) {
    if (!estaDentro(estado.partida.tablero, celda)) {
      return { valida: false, motivo: "fuera_del_tablero" };
    }
  }

  const problema = esTrayectoriaRecta(trayectoria);
  if (problema) return { valida: false, motivo: problema };

  const colocacion = estado.objetivos.find((objetivo) => coincideConObjetivo(trayectoria, objetivo));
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

function yaEncontrada(estado: EstadoPartida, colocacion: Colocacion): boolean {
  return estado.encontradas.some((encontrada) => recorridoIgual(encontrada.celdas, colocacion.celdas));
}

/**
 * Cierra una selección: si coincide, registra la colocación como encontrada y
 * limpia la provisional; si no coincide, cancela sin tocar encontradas (RF-30).
 * En pausa o en un estado final la selección queda bloqueada (RF-50).
 */
export function completarSeleccion(estado: EstadoPartida, trayectoria: Trayectoria): EstadoPartida {
  if (estado.ciclo !== "en_curso") return cancelarSeleccion(estado);
  const resultado = validarTrayectoria(estado, trayectoria);
  if (!resultado.valida) return cancelarSeleccion(estado);
  if (yaEncontrada(estado, resultado.colocacion)) return cancelarSeleccion(estado);

  return {
    ...estado,
    encontradas: [...estado.encontradas, resultado.colocacion],
    provisional: [],
  };
}

/**
 * Variante de `completarSeleccion` que registra el intento real (RF-66): cada
 * cierre de selección cuenta como intento y solo cuenta como acierto si añade
 * una palabra nueva. Un cierre bloqueado por pausa no es un intento.
 */
export function completarSeleccionConIntento(estado: EstadoPartida, trayectoria: Trayectoria): EstadoPartida {
  if (estado.ciclo !== "en_curso") return estado;
  const resultado = validarTrayectoria(estado, trayectoria);
  const acertado = resultado.valida && !yaEncontrada(estado, resultado.colocacion);
  return {
    ...completarSeleccion(estado, trayectoria),
    intentos: {
      total: estado.intentos.total + 1,
      acertados: estado.intentos.acertados + (acertado ? 1 : 0),
    },
  };
}

/** Motivos de rechazo de una ayuda (RF-58 a RF-61). */
export const MOTIVOS_AYUDA = ["transicion_no_permitida", "sin_pistas", "sin_objetivos_pendientes"] as const;

export type MotivoAyuda = (typeof MOTIVOS_AYUDA)[number];

/** Resultado de una ayuda: el estado nuevo y, en la pista, la colocación señalada. */
export type ResultadoAyuda =
  | { readonly ok: true; readonly estado: EstadoPartida; readonly colocacion: Colocacion | null }
  | { readonly ok: false; readonly motivo: MotivoAyuda };

function primeraPendiente(estado: EstadoPartida): Colocacion | null {
  return estado.objetivos.find((objetivo) => !yaEncontrada(estado, objetivo)) ?? null;
}

/**
 * Pista de localización (RF-58): señala el inicio real de la primera palabra no
 * encontrada y consume una pista disponible. Sin pistas o sin pendientes se
 * rechaza con motivo y sin consumir nada.
 */
export function usarPista(estado: EstadoPartida): ResultadoAyuda {
  if (estado.ciclo !== "en_curso") return { ok: false, motivo: "transicion_no_permitida" };
  if (estado.ayudas.pistasUsadas >= estado.ayudas.pistasDisponibles) {
    return { ok: false, motivo: "sin_pistas" };
  }
  const colocacion = primeraPendiente(estado);
  if (!colocacion) return { ok: false, motivo: "sin_objetivos_pendientes" };
  return {
    ok: true,
    colocacion,
    estado: {
      ...estado,
      ayudas: { ...estado.ayudas, pistasUsadas: estado.ayudas.pistasUsadas + 1 },
    },
  };
}

/**
 * Revela una palabra (RF-59): la primera pendiente queda encontrada y se
 * registra la ayuda. No consume pistas: la penalización es de puntuación.
 */
export function revelarPalabra(estado: EstadoPartida): ResultadoAyuda {
  if (estado.ciclo !== "en_curso") return { ok: false, motivo: "transicion_no_permitida" };
  const colocacion = primeraPendiente(estado);
  if (!colocacion) return { ok: false, motivo: "sin_objetivos_pendientes" };
  return {
    ok: true,
    colocacion,
    estado: {
      ...estado,
      encontradas: [...estado.encontradas, colocacion],
      provisional: [],
      ayudas: { ...estado.ayudas, reveladas: estado.ayudas.reveladas + 1 },
    },
  };
}

/**
 * Solución completa (RF-60): todas las colocaciones quedan encontradas y la
 * partida termina como completada. Se registra la ayuda; la penalización es de
 * puntuación. Documentado en docs/DESIGN.md.
 */
export function mostrarSolucion(estado: EstadoPartida): ResultadoAyuda {
  if (estado.ciclo !== "en_curso") return { ok: false, motivo: "transicion_no_permitida" };
  if (primeraPendiente(estado) === null) return { ok: false, motivo: "sin_objetivos_pendientes" };
  return {
    ok: true,
    colocacion: null,
    estado: {
      ...estado,
      encontradas: [...estado.objetivos],
      provisional: [],
      ciclo: "completada",
      ayudas: { ...estado.ayudas, solucionUsada: true },
    },
  };
}

/** Pertenencia de una celda a las encontradas, para derivar el resaltado (RF-28, RF-34). */
export function esCeldaEncontrada(estado: EstadoPartida, celda: Coordenada): boolean {
  return estado.encontradas.some((encontrada) =>
    encontrada.celdas.some((ocupada) => iguales(ocupada, celda)),
  );
}

/** Motivos de rechazo de una transición de ciclo de vida (E-02). */
export const MOTIVOS_TRANSICION = [
  "transicion_no_permitida",
  "objetivos_pendientes",
  "sin_objetivos",
] as const;

export type MotivoTransicion = (typeof MOTIVOS_TRANSICION)[number];

export type ResultadoTransicion =
  | { readonly ok: true; readonly estado: EstadoPartida }
  | { readonly ok: false; readonly motivo: MotivoTransicion };

function rechazo(motivo: MotivoTransicion): ResultadoTransicion {
  return { ok: false, motivo };
}

function permite(desde: EstadoCiclo, hacia: EstadoCiclo): boolean {
  switch (desde) {
    case "preparada":
      return hacia === "en_curso" || hacia === "abandonada";
    case "en_curso":
      return hacia === "pausada" || hacia === "completada" || hacia === "abandonada";
    case "pausada":
      return hacia === "en_curso" || hacia === "abandonada";
    case "completada":
    case "abandonada":
      return false;
    default: {
      const inalcanzable: never = desde;
      return inalcanzable;
    }
  }
}

function transicion(estado: EstadoPartida, hacia: EstadoCiclo): ResultadoTransicion {
  if (!permite(estado.ciclo, hacia)) return rechazo("transicion_no_permitida");
  return { ok: true, estado: { ...estado, ciclo: hacia, provisional: [] } };
}

/** preparada → en_curso. */
export function iniciarPartida(estado: EstadoPartida): ResultadoTransicion {
  return transicion(estado, "en_curso");
}

/** en_curso → pausada. El tiempo solo avanza en curso (E-03). */
export function pausarPartida(estado: EstadoPartida): ResultadoTransicion {
  return transicion(estado, "pausada");
}

/** pausada → en_curso. */
export function reanudarPartida(estado: EstadoPartida): ResultadoTransicion {
  return transicion(estado, "en_curso");
}

/** en_curso | pausada → abandonada. Estado final. */
export function abandonarPartida(estado: EstadoPartida): ResultadoTransicion {
  return transicion(estado, "abandonada");
}

/**
 * en_curso → completada. Exige objetivos declarados y todos encontrados
 * (E-04: completar nunca reduce las encontradas).
 */
export function completarPartida(estado: EstadoPartida): ResultadoTransicion {
  if (estado.ciclo !== "en_curso") return rechazo("transicion_no_permitida");
  if (estado.objetivos.length === 0) return rechazo("sin_objetivos");
  if (estado.encontradas.length < estado.objetivos.length) return rechazo("objetivos_pendientes");
  return transicion(estado, "completada");
}

/**
 * Regla de fin del Contrarreloj consultable por la vista con reloj inyectado
 * (RF-38, C-11). El dominio no lee el reloj: recibe el tiempo transcurrido en
 * curso. En pausa o en estados finales no ha expirado.
 */
export function haExpirado(estado: EstadoPartida, transcurridoMs: number): boolean {
  if (estado.modo !== "contrarreloj" || estado.ciclo !== "en_curso") return false;
  if (estado.limiteTiempoSegundos === null) return false;
  return Number.isFinite(transcurridoMs) && transcurridoMs >= estado.limiteTiempoSegundos * 1000;
}
