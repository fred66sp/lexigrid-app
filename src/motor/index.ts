/**
 * Superficie pública del motor de LEXIGRID. Sin frameworks, sin DOM, sin almacenamiento ni red
 * (RNF-03, ADR-002): solo TypeScript puro y la normalización única del proyecto.
 */
export { normalizar } from "../comun/normalizacion.ts";
export type { VectorDireccion } from "./direcciones.ts";
export {
  DIRECCIONES,
  DIRECCIONES_OCHO,
  direccionesDeLectura,
  vectorDe,
} from "./direcciones.ts";
export type { CodigoErrorMotor } from "./errores.ts";
export { ErrorGeneracion, esErrorGeneracion } from "./errores.ts";
export {
  generar,
  generarPartida,
  INTENTOS_MAXIMOS_POR_DEFECTO,
  VERSION_GENERADOR,
} from "./generacion.ts";
export type { Prng } from "./prng.ts";
export { crearPrng, derivarSemilla } from "./prng.ts";
export type {
  Colocacion,
  ConfiguracionMotor,
  Coordenada,
  Direccion,
  Partida,
  ResultadoValidacion,
  Tablero,
} from "./tipos.ts";
export { buscarTrayectorias, validarPartida } from "./validacion.ts";
