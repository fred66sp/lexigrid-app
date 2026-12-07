/** Superficie pública de persistencia (C-07): puerto, registros y esquemas. */
export type { Almacen } from "./almacen.ts";
export { crearAlmacenMemoria } from "./almacen.ts";
export type { ConfiguracionInstantanea, EstadoInstantanea, Instantanea } from "./instantanea.ts";
export { cargarInstantanea, esInstantanea, guardarInstantanea } from "./instantanea.ts";
export type { Apariencia, Preferencias } from "./preferencias.ts";
export {
  cargarPreferencias,
  esPreferencias,
  guardarPreferencias,
  PREFERENCIAS_POR_DEFECTO,
} from "./preferencias.ts";
export type { MotivoDescarte, ResultadoRegistro } from "./registro.ts";
export { CLAVES, VERSION_ESQUEMA } from "./registro.ts";
