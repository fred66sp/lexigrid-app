/** Guardas mínimas compartidas por los validadores de los registros. */

export function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

export function esCadenaNoVacia(valor: unknown): valor is string {
  return typeof valor === "string" && valor.length > 0;
}

export function esEnteroNoNegativo(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isInteger(valor) && valor >= 0;
}

export function esCadenaDeLista(valor: unknown, permitidos: readonly string[]): valor is string {
  return typeof valor === "string" && permitidos.includes(valor);
}

export function esListaDeCadenas(valor: unknown): valor is readonly string[] {
  return Array.isArray(valor) && valor.every((elemento) => typeof elemento === "string");
}
