/**
 * Textos visibles de la interfaz (RF-43, RF-79, D-13): objeto plano de cadenas
 * por idioma, sin librería i18n. Las plantillas usan `{clave}` y se resuelven
 * con `interpolar`.
 */

import type { NivelDificultad } from "../dificultad/niveles.ts";
import type { ModoJuego } from "../dominio/partida.ts";

export type IdiomaInterfaz = "es" | "en";

const ES = {
  marca: "LEXIGRID",
  cambiarAOscuro: "Cambiar a tema oscuro",
  cambiarAClaro: "Cambiar a tema claro",
  tooltipTema: "Cambia la apariencia entre el modo claro y el oscuro.",
  configurar: "Configurar partida",
  tooltipConfigurar: "Elige modo, dificultad, personalización, sonido e idioma.",
  intro: "Encuentra las {n} palabras escondidas en la rejilla, en cualquier dirección.",
  tableroEtiqueta: "Tablero de sopa de letras. Flechas para moverse y Enter para seleccionar.",
  nuevaPartida: "Nueva partida",
  tooltipNueva: "Genera una partida nueva con las mismas opciones.",
  palabras: "Palabras",
  progreso: "{n} de {total} palabras",
  progresoResto: "de {total} palabras",
  encontrada: "(encontrada)",
  celebracionRotulo: "Completada",
  celebracionTitulo: "¡Partida completada!",
  celebracionTexto: "Has encontrado las {n} palabras.",
  verTablero: "Ver el tablero",
  modoActivo: "Modo {modo}",
  configuracionTitulo: "Configurar partida",
  cerrar: "Cerrar",
  modo: "Modo",
  nivel: "Dificultad",
  dimensiones: "Dimensiones",
  filas: "Filas",
  columnas: "Columnas",
  cantidadPalabras: "Cantidad de palabras",
  direcciones: "Direcciones",
  direccionesAyuda: "Elige al menos una de las ocho direcciones.",
  listaPropia: "Lista propia de palabras",
  listaPropiaAyuda:
    "Una palabra por línea, de 3 a 12 letras y sin duplicados. Las entradas inválidas se señalan y no se incluyen.",
  preferencias: "Preferencias",
  apariencia: "Apariencia",
  aparienciaSistema: "Seguir al sistema",
  aparienciaClaro: "Claro",
  aparienciaOscuro: "Oscuro",
  sonido: "Sonidos",
  idiomaInterfaz: "Idioma",
  empezar: "Empezar",
  cancelar: "Cancelar",
  errorTitulo: "No se puede iniciar la partida",
  rechazosTitulo: "Entradas rechazadas",
  motivoVacia: "Entrada vacía",
  motivoDuplicada: "Palabra duplicada",
  motivoLongitud: "Longitud fuera de 3 a 12 letras",
  motivoCaracteres: "Solo se admiten letras",
  nivelPrincipiante: "Principiante",
  nivelFacil: "Fácil",
  nivelNormal: "Normal",
  nivelDificil: "Difícil",
  nivelExperto: "Experto",
  modoClasico: "Clásico",
  modoContrarreloj: "Contrarreloj",
  modoRelajado: "Relajado",
  reglaClasico: "Sin límite de tiempo: juega a tu ritmo.",
  reglaContrarreloj: "Límite de {minutos} minutos. Al agotarse el tiempo, la partida termina.",
  reglaRelajado: "Sin presión temporal ni indicador de tiempo.",
} as const;

export type Textos = { readonly [Clave in keyof typeof ES]: string };
export type ClaveTexto = keyof Textos;

const EN: Textos = {
  marca: "LEXIGRID",
  cambiarAOscuro: "Switch to dark theme",
  cambiarAClaro: "Switch to light theme",
  tooltipTema: "Switches the appearance between light and dark mode.",
  configurar: "Set up game",
  tooltipConfigurar: "Choose mode, difficulty, customization, sound and language.",
  intro: "Find the {n} hidden words in the grid, in any direction.",
  tableroEtiqueta: "Word search board. Use the arrow keys to move and Enter to select.",
  nuevaPartida: "New game",
  tooltipNueva: "Generates a new game with the same options.",
  palabras: "Words",
  progreso: "{n} of {total} words",
  progresoResto: "of {total} words",
  encontrada: "(found)",
  celebracionRotulo: "Completed",
  celebracionTitulo: "Game completed!",
  celebracionTexto: "You found all {n} words.",
  verTablero: "View the board",
  modoActivo: "{modo} mode",
  configuracionTitulo: "Set up game",
  cerrar: "Close",
  modo: "Mode",
  nivel: "Difficulty",
  dimensiones: "Dimensions",
  filas: "Rows",
  columnas: "Columns",
  cantidadPalabras: "Number of words",
  direcciones: "Directions",
  direccionesAyuda: "Choose at least one of the eight directions.",
  listaPropia: "Custom word list",
  listaPropiaAyuda:
    "One word per line, 3 to 12 letters, no duplicates. Invalid entries are flagged and left out.",
  preferencias: "Preferences",
  apariencia: "Appearance",
  aparienciaSistema: "Follow the system",
  aparienciaClaro: "Light",
  aparienciaOscuro: "Dark",
  sonido: "Sound",
  idiomaInterfaz: "Language",
  empezar: "Start",
  cancelar: "Cancel",
  errorTitulo: "The game cannot start",
  rechazosTitulo: "Rejected entries",
  motivoVacia: "Empty entry",
  motivoDuplicada: "Duplicate word",
  motivoLongitud: "Length outside 3 to 12 letters",
  motivoCaracteres: "Letters only",
  nivelPrincipiante: "Beginner",
  nivelFacil: "Easy",
  nivelNormal: "Normal",
  nivelDificil: "Hard",
  nivelExperto: "Expert",
  modoClasico: "Classic",
  modoContrarreloj: "Time trial",
  modoRelajado: "Relaxed",
  reglaClasico: "No time limit: play at your own pace.",
  reglaContrarreloj: "{minutos}-minute limit. When time runs out, the game ends.",
  reglaRelajado: "No time pressure or time indicator.",
};

export const TEXTOS = { es: ES, en: EN } as const satisfies Record<IdiomaInterfaz, Textos>;

/** Claves de texto de cada nivel y modo, una sola fuente para las etiquetas. */
export const CLAVES_NIVEL = {
  principiante: "nivelPrincipiante",
  facil: "nivelFacil",
  normal: "nivelNormal",
  dificil: "nivelDificil",
  experto: "nivelExperto",
} as const satisfies Record<NivelDificultad, ClaveTexto>;

export const CLAVES_MODO = {
  clasico: "modoClasico",
  contrarreloj: "modoContrarreloj",
  relajado: "modoRelajado",
} as const satisfies Record<ModoJuego, ClaveTexto>;

/** Sustituye `{clave}` por su valor; una clave ausente se deja visible. */
export function interpolar(plantilla: string, valores: Record<string, string | number>): string {
  return plantilla.replace(/\{(\w+)\}/g, (coincidencia, clave: string) =>
    clave in valores ? String(valores[clave]) : coincidencia,
  );
}
