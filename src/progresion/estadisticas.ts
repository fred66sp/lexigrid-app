/**
 * Estadísticas derivadas solo del historial (RF-64 a RF-68, E-09, RNF-45).
 * Definiciones documentadas en docs/DESIGN.md:
 *
 * - Mejor puntuación: máximo de todas las partidas; empate a menor tiempo y,
 *   después, la más reciente.
 * - Mejor tiempo: mínimo de las completadas con tiempo > 0; empate a mayor
 *   puntuación y, después, la más reciente.
 * - Tiempo medio: media entera de las completadas con tiempo > 0; excluye las
 *   abandonadas e indica n.
 * - Precisión: aciertos / intentos reales × 100 (redondeada), sobre todas las
 *   partidas registradas; sin intentos no hay dato.
 * - Racha: días UTC consecutivos con al menos una partida completada. La
 *   actual termina hoy o ayer; un día completo sin completar la reinicia. La
 *   mejor es la cadena más larga del historial.
 * - Por categoría y dificultad: solo combinaciones con partidas.
 */
import type { NivelDificultad } from "../dificultad/niveles.ts";
import type { RegistroPartida } from "./historial.ts";

export interface Marca {
  readonly valor: number;
  readonly registro: RegistroPartida;
}

export interface Media {
  readonly mediaMs: number;
  readonly n: number;
}

export interface Precision {
  readonly aciertos: number;
  readonly intentos: number;
  readonly porcentaje: number;
}

export interface Rachas {
  readonly actual: number;
  readonly mejor: number;
}

export interface Grupo {
  readonly clave: string;
  readonly partidas: number;
  readonly completadas: number;
  readonly mejorPuntuacion: number;
}

export interface AyudasTotales {
  readonly pistas: number;
  readonly reveladas: number;
  readonly soluciones: number;
}

export interface Estadisticas {
  readonly partidas: number;
  readonly completadas: number;
  readonly abandonadas: number;
  readonly mejorPuntuacion: Marca | null;
  readonly mejorTiempo: Marca | null;
  readonly tiempoMedio: Media | null;
  readonly precision: Precision | null;
  readonly rachas: Rachas;
  readonly ayudas: AyudasTotales;
  readonly porCategoria: readonly Grupo[];
  readonly porNivel: readonly Grupo[];
}

function masReciente(a: RegistroPartida, b: RegistroPartida): number {
  return a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0;
}

export function mejorPuntuacion(registros: readonly RegistroPartida[]): Marca | null {
  let mejor: Marca | null = null;
  for (const registro of registros) {
    if (
      !mejor ||
      registro.puntuacion > mejor.valor ||
      (registro.puntuacion === mejor.valor &&
        (registro.tiempoMs < mejor.registro.tiempoMs ||
          (registro.tiempoMs === mejor.registro.tiempoMs && masReciente(registro, mejor.registro) < 0)))
    ) {
      mejor = { valor: registro.puntuacion, registro };
    }
  }
  return mejor;
}

export function mejorTiempo(registros: readonly RegistroPartida[]): Marca | null {
  let mejor: Marca | null = null;
  for (const registro of registros) {
    if (registro.resultado !== "completada" || registro.tiempoMs <= 0) continue;
    if (
      !mejor ||
      registro.tiempoMs < mejor.valor ||
      (registro.tiempoMs === mejor.valor &&
        (registro.puntuacion > mejor.registro.puntuacion ||
          (registro.puntuacion === mejor.registro.puntuacion && masReciente(registro, mejor.registro) < 0)))
    ) {
      mejor = { valor: registro.tiempoMs, registro };
    }
  }
  return mejor;
}

export function tiempoMedio(registros: readonly RegistroPartida[]): Media | null {
  const tiempos = registros
    .filter((registro) => registro.resultado === "completada" && registro.tiempoMs > 0)
    .map((registro) => registro.tiempoMs);
  if (tiempos.length === 0) return null;
  const total = tiempos.reduce((suma, tiempo) => suma + tiempo, 0);
  return { mediaMs: Math.round(total / tiempos.length), n: tiempos.length };
}

export function precision(registros: readonly RegistroPartida[]): Precision | null {
  let aciertos = 0;
  let intentos = 0;
  for (const registro of registros) {
    aciertos += registro.intentos.acertados;
    intentos += registro.intentos.total;
  }
  if (intentos === 0) return null;
  return { aciertos, intentos, porcentaje: Math.round((aciertos / intentos) * 100) };
}

function diaUtc(fecha: string): string {
  return fecha.slice(0, 10);
}

function diaAnterior(dia: string): string {
  const fecha = new Date(`${dia}T00:00:00.000Z`);
  fecha.setUTCDate(fecha.getUTCDate() - 1);
  return fecha.toISOString().slice(0, 10);
}

function diasCompletados(registros: readonly RegistroPartida[]): readonly string[] {
  const dias = new Set<string>();
  for (const registro of registros) {
    if (registro.resultado === "completada") dias.add(diaUtc(registro.fecha));
  }
  return [...dias].sort();
}

/** `hoy` en `AAAA-MM-DD` UTC, inyectado para que la racha sea reproducible. */
export function rachas(registros: readonly RegistroPartida[], hoy: string): Rachas {
  const dias = diasCompletados(registros);
  let mejor = 0;
  let cadena = 0;
  let anterior: string | null = null;
  for (const dia of dias) {
    cadena = anterior !== null && diaAnterior(dia) === anterior ? cadena + 1 : 1;
    mejor = Math.max(mejor, cadena);
    anterior = dia;
  }

  const ultimo = dias.at(-1);
  let actual = 0;
  if (ultimo === hoy || ultimo === diaAnterior(hoy)) {
    actual = 1;
    for (let indice = dias.length - 2; indice >= 0; indice -= 1) {
      const siguiente = dias[indice + 1];
      if (!siguiente || diaAnterior(siguiente) !== dias[indice]) break;
      actual += 1;
    }
  }
  return { actual, mejor };
}

function agrupar(
  registros: readonly RegistroPartida[],
  claveDe: (registro: RegistroPartida) => string,
): readonly Grupo[] {
  const grupos = new Map<string, RegistroPartida[]>();
  for (const registro of registros) {
    const clave = claveDe(registro);
    const lista = grupos.get(clave);
    if (lista) lista.push(registro);
    else grupos.set(clave, [registro]);
  }
  return [...grupos.entries()]
    .map(([clave, lista]) => {
      const marca = mejorPuntuacion(lista);
      return {
        clave,
        partidas: lista.length,
        completadas: lista.filter((registro) => registro.resultado === "completada").length,
        mejorPuntuacion: marca ? marca.valor : 0,
      };
    })
    .sort((a, b) => a.clave.localeCompare(b.clave));
}

export function ayudasTotales(registros: readonly RegistroPartida[]): AyudasTotales {
  let pistas = 0;
  let reveladas = 0;
  let soluciones = 0;
  for (const registro of registros) {
    pistas += registro.ayudas.pistasUsadas;
    reveladas += registro.ayudas.reveladas;
    soluciones += registro.ayudas.solucionUsada ? 1 : 0;
  }
  return { pistas, reveladas, soluciones };
}

export function calcularEstadisticas(registros: readonly RegistroPartida[], hoy: string): Estadisticas {
  return {
    partidas: registros.length,
    completadas: registros.filter((registro) => registro.resultado === "completada").length,
    abandonadas: registros.filter((registro) => registro.resultado === "abandonada").length,
    mejorPuntuacion: mejorPuntuacion(registros),
    mejorTiempo: mejorTiempo(registros),
    tiempoMedio: tiempoMedio(registros),
    precision: precision(registros),
    rachas: rachas(registros, hoy),
    ayudas: ayudasTotales(registros),
    porCategoria: agrupar(registros, (registro) => registro.categoria),
    porNivel: agrupar(registros, (registro: RegistroPartida): NivelDificultad => registro.nivel),
  };
}
