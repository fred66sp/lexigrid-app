/**
 * Catálogo de categorías y datos bilingües. Los diccionarios son datos puros,
 * independientes del motor: aquí solo se reúnen las listas y sus nombres (C-03).
 */
import { ESPANOL as NATURALEZA_ES, INGLES as NATURALEZA_EN } from "./datos/nature.ts";
import { ESPANOL as ANIMALES_ES, INGLES as ANIMALES_EN } from "./datos/animals.ts";
import { ESPANOL as UNIVERSO_ES, INGLES as UNIVERSO_EN } from "./datos/universe.ts";
import { ESPANOL as CIENCIA_ES, INGLES as CIENCIA_EN } from "./datos/science.ts";
import { ESPANOL as TECNOLOGIA_ES, INGLES as TECNOLOGIA_EN } from "./datos/technology.ts";
import { ESPANOL as HISTORIA_ES, INGLES as HISTORIA_EN } from "./datos/history.ts";
import { ESPANOL as GEOGRAFIA_ES, INGLES as GEOGRAFIA_EN } from "./datos/geography.ts";
import { ESPANOL as LITERATURA_ES, INGLES as LITERATURA_EN } from "./datos/literature.ts";
import { ESPANOL as ARTE_ES, INGLES as ARTE_EN } from "./datos/art.ts";
import { ESPANOL as MUSICA_ES, INGLES as MUSICA_EN } from "./datos/music.ts";
import { ESPANOL as DEPORTES_ES, INGLES as DEPORTES_EN } from "./datos/sports.ts";
import { ESPANOL as GASTRONOMIA_ES, INGLES as GASTRONOMIA_EN } from "./datos/gastronomy.ts";

/** Idiomas admitidos por el producto (RF-47). */
export const IDIOMAS = ["es", "en"] as const;
export type Idioma = (typeof IDIOMAS)[number];

/**
 * Identificador de la versión del contenido. Se incrementa al añadir o cambiar
 * palabras porque las partidas guardadas y el desafío diario lo referencian.
 */
export const VERSION_CONTENIDO = "2026.12.1";

/** Una categoría con su nombre por idioma y sus dos listas de palabras. */
export interface Categoria {
  /** Identificador estable, sin tildes, usado por la configuración de partida. */
  id: string;
  nombre: Record<Idioma, string>;
  palabras: Record<Idioma, readonly string[]>;
}

/** Las doce categorías mínimas del producto (RF-44), en orden de presentación. */
export const CATEGORIAS: readonly Categoria[] = [
  { id: "naturaleza", nombre: { es: "Naturaleza", en: "Nature" }, palabras: { es: NATURALEZA_ES, en: NATURALEZA_EN } },
  { id: "animales", nombre: { es: "Animales", en: "Animals" }, palabras: { es: ANIMALES_ES, en: ANIMALES_EN } },
  { id: "universo", nombre: { es: "Universo", en: "Universe" }, palabras: { es: UNIVERSO_ES, en: UNIVERSO_EN } },
  { id: "ciencia", nombre: { es: "Ciencia", en: "Science" }, palabras: { es: CIENCIA_ES, en: CIENCIA_EN } },
  { id: "tecnologia", nombre: { es: "Tecnología", en: "Technology" }, palabras: { es: TECNOLOGIA_ES, en: TECNOLOGIA_EN } },
  { id: "historia", nombre: { es: "Historia", en: "History" }, palabras: { es: HISTORIA_ES, en: HISTORIA_EN } },
  { id: "geografia", nombre: { es: "Geografía", en: "Geography" }, palabras: { es: GEOGRAFIA_ES, en: GEOGRAFIA_EN } },
  { id: "literatura", nombre: { es: "Literatura", en: "Literature" }, palabras: { es: LITERATURA_ES, en: LITERATURA_EN } },
  { id: "arte", nombre: { es: "Arte", en: "Art" }, palabras: { es: ARTE_ES, en: ARTE_EN } },
  { id: "musica", nombre: { es: "Música", en: "Music" }, palabras: { es: MUSICA_ES, en: MUSICA_EN } },
  { id: "deportes", nombre: { es: "Deportes", en: "Sports" }, palabras: { es: DEPORTES_ES, en: DEPORTES_EN } },
  { id: "gastronomia", nombre: { es: "Gastronomía", en: "Gastronomy" }, palabras: { es: GASTRONOMIA_ES, en: GASTRONOMIA_EN } },
] as const;
