/**
 * Sonidos sintéticos con Web Audio (RF-78, D-16): sin ficheros ni licencias.
 * El `AudioContext` se crea de forma perezosa en el primer tono con el sonido
 * activo; desactivado no se construye ni se reproduce nada.
 */

export type EventoSonido = "acierto" | "fin";

interface ParametroAudio {
  value: number;
  setValueAtTime(valor: number, cuando: number): void;
  exponentialRampToValueAtTime(valor: number, cuando: number): void;
}

interface NodoAudio {
  connect(destino: unknown): unknown;
}

interface OsciladorAudio extends NodoAudio {
  type: string;
  frequency: ParametroAudio;
  start(cuando?: number): void;
  stop(cuando?: number): void;
}

interface GananciaAudio extends NodoAudio {
  gain: ParametroAudio;
}

/** Frontera mínima con Web Audio; el contexto real se adapta en el borde. */
export interface ContextoAudio {
  readonly currentTime: number;
  readonly destination: unknown;
  createOscillator(): OsciladorAudio;
  createGain(): GananciaAudio;
}

export type CreadorContextoAudio = () => ContextoAudio | null;

export interface ReproductorSonido {
  reproducir(evento: EventoSonido): void;
}

export interface OpcionesReproductor {
  /** Se consulta en cada tono: apagado no construye ni usa el contexto. */
  activo: () => boolean;
  crearContexto?: CreadorContextoAudio;
}

const DURACION_MAXIMA_SEGUNDOS = 0.4;

/**
 * El contexto real solo implementa la superficie que usamos; el `as` vive en
 * esta frontera con la API del navegador y no se propaga.
 */
const crearContextoDelNavegador: CreadorContextoAudio = () => {
  if (typeof AudioContext !== "function") return null;
  try {
    return new AudioContext() as unknown as ContextoAudio;
  } catch {
    return null;
  }
};

function emitir(contexto: ContextoAudio, frecuencia: number, inicio: number, duracion: number): void {
  const oscilador = contexto.createOscillator();
  const ganancia = contexto.createGain();
  oscilador.type = "sine";
  oscilador.frequency.value = frecuencia;
  ganancia.gain.setValueAtTime(0.0001, inicio);
  ganancia.gain.exponentialRampToValueAtTime(0.18, inicio + 0.02);
  ganancia.gain.exponentialRampToValueAtTime(0.0001, inicio + duracion);
  oscilador.connect(ganancia);
  ganancia.connect(contexto.destination);
  oscilador.start(inicio);
  oscilador.stop(inicio + duracion);
}

function reproducirEvento(contexto: ContextoAudio, evento: EventoSonido): void {
  const ahora = contexto.currentTime;
  if (evento === "acierto") {
    emitir(contexto, 660, ahora, 0.14);
    emitir(contexto, 880, ahora + 0.12, 0.16);
    return;
  }
  emitir(contexto, 523.25, ahora, 0.18);
  emitir(contexto, 659.25, ahora + 0.14, 0.2);
}

/**
 * Crea un reproductor con estado de activación consultable. Cada reproductor
 * cachea su propio contexto, de modo que apagado antes del primer tono no
 * construye ninguno.
 */
export function crearReproductorSonido(opciones: OpcionesReproductor): ReproductorSonido {
  const crearContexto = opciones.crearContexto ?? crearContextoDelNavegador;
  let contexto: ContextoAudio | null | undefined;

  const obtenerContexto = (): ContextoAudio | null => {
    if (contexto === undefined) contexto = crearContexto();
    return contexto;
  };

  return {
    reproducir(evento) {
      if (!opciones.activo()) return;
      const actual = obtenerContexto();
      if (!actual) return;
      reproducirEvento(actual, evento);
    },
  };
}

/** Límite de duración documentado en las pruebas; los tonos son breves. */
export const MAXIMA_DURACION_TONO_SEGUNDOS = DURACION_MAXIMA_SEGUNDOS;
