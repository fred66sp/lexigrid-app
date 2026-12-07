/** Superficie pública de progresión: puntuación, historial, estadísticas y logros. */

export type {
  Estadisticas,
  Grupo,
  Marca,
  Media,
  Precision,
  Rachas,
} from "./estadisticas.ts";
export {
  ayudasTotales,
  calcularEstadisticas,
  mejorPuntuacion,
  mejorTiempo,
  precision,
  rachas,
  tiempoMedio,
} from "./estadisticas.ts";
export type { DatosRegistro, RegistroPartida, ResultadoRegistrado } from "./historial.ts";
export {
  cargarHistorial,
  crearRegistro,
  esHistorial,
  guardarHistorial,
  RESULTADOS,
} from "./historial.ts";
export type { Logro } from "./logros.ts";
export {
  cargarLogros,
  esLogros,
  guardarLogros,
  IDS_LOGROS,
  logrosCumplidos,
  nuevosLogros,
} from "./logros.ts";
export type { EntradaPuntuacion } from "./puntuacion.ts";
export {
  calcularPuntuacion,
  PUNTOS_POR_PALABRA,
  PUNTOS_POR_PISTA,
  PUNTOS_POR_REVELADA,
  PUNTOS_POR_SEGUNDO,
  PUNTOS_POR_SOLUCION,
} from "./puntuacion.ts";
