/**
 * Registro versionado del almacén (C-07, RF-57, D-10). Cada clave guarda un
 * envoltorio `{version, datos}`; al cargar se valida la versión y la forma del
 * dato. Un registro corrupto o incompatible se descarta solo a sí mismo y se
 * informa con un motivo: nunca se sobrescribe un dato válido con uno inválido.
 */
import type { Almacen } from "./almacen.ts";

/** Versión del esquema de todos los registros de esta aplicación. */
export const VERSION_ESQUEMA = 1;

export const CLAVES = {
  instantanea: "lexigrid.instantanea",
  preferencias: "lexigrid.preferencias",
  historial: "lexigrid.historial",
  logros: "lexigrid.logros",
} as const;

export type MotivoDescarte = "ausente" | "corrupto" | "incompatible";

export type ResultadoRegistro<T> =
  | { readonly ok: true; readonly valor: T }
  | { readonly ok: false; readonly motivo: MotivoDescarte };

interface Envoltorio {
  readonly version: number;
  readonly datos: unknown;
}

function esEnvoltorio(valor: unknown): valor is Envoltorio {
  return (
    typeof valor === "object" &&
    valor !== null &&
    "version" in valor &&
    typeof valor.version === "number" &&
    Number.isInteger(valor.version) &&
    "datos" in valor
  );
}

/** Guarda un dato bajo el envoltorio versionado actual. */
export function guardarRegistro(almacen: Almacen, clave: string, datos: unknown): void {
  almacen.poner(clave, JSON.stringify({ version: VERSION_ESQUEMA, datos }));
}

/**
 * Carga y valida un registro. Devuelve el valor validado o el motivo del
 * descarte; un registro descartado se elimina del almacén para no reincidir.
 */
export function cargarRegistro<T>(
  almacen: Almacen,
  clave: string,
  validar: (valor: unknown) => valor is T,
): ResultadoRegistro<T> {
  const crudo = almacen.obtener(clave);
  if (crudo === null) return { ok: false, motivo: "ausente" };

  let parseado: unknown;
  try {
    parseado = JSON.parse(crudo);
  } catch {
    almacen.quitar(clave);
    return { ok: false, motivo: "corrupto" };
  }

  if (!esEnvoltorio(parseado)) {
    almacen.quitar(clave);
    return { ok: false, motivo: "corrupto" };
  }
  if (parseado.version !== VERSION_ESQUEMA) {
    almacen.quitar(clave);
    return { ok: false, motivo: "incompatible" };
  }
  if (!validar(parseado.datos)) {
    almacen.quitar(clave);
    return { ok: false, motivo: "corrupto" };
  }
  return { ok: true, valor: parseado.datos };
}
