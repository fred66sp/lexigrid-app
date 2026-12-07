/**
 * Política de normalización D-12 (decisión Alfredo, 2026-12-07):
 * NFD; Ñ como letra propia; tildes y diéresis eliminadas; mayúsculas.
 * Ejemplos: niño→NIÑO, pingüino→PINGUINO, árbol→ARBOL.
 *
 * I-12: esta función única sirve para diccionario, generación, validación y
 * selección. El texto mostrado conserva siempre los caracteres originales (RF-09).
 */
const PLACEHOLDER_Ñ = "\uE000"; // punto de la Zona de Uso Privado, sin uso en vocabulario

export function normalizar(texto: string): string {
  const protegida = texto.normalize("NFD").replace(/n\u0303/gi, PLACEHOLDER_Ñ);
  const sinMarcas = protegida.replace(/\p{M}/gu, "");
  return sinMarcas.replace(/./gu, (ch) =>
    ch === PLACEHOLDER_Ñ ? "Ñ" : ch.toUpperCase(),
  );
}
