// @vitest-environment jsdom
/**
 * Sistema de diseño (RF-87, RNF-02): tokens de ambos modos, mecanismo de tema,
 * contraste AA verificable (WCAG 2.2) y aplicación sin colores hard-codeados.
 */
import { readFileSync } from "node:fs";
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import App from "./App.vue";
import appVue from "./App.vue?raw";
import { relacionContraste } from "./contraste.ts";

const temaCss = readFileSync("src/interfaz/tema.css", "utf8");

type Declaraciones = Map<string, string>;

const SELECTOR_CLARO = `:root, [data-theme="light"]`;
const SELECTOR_OSCURO = `[data-theme="dark"]`;
const SELECTOR_OSCURO_MEDIA = `:root:not([data-theme="light"])`;

/** Extrae `selector → declaraciones` de los bloques del CSS, sin comentarios. */
function analizarBloques(css: string): Map<string, Declaraciones> {
  const sinComentarios = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const bloques = new Map<string, Declaraciones>();
  for (const coincidencia of sinComentarios.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = coincidencia[1]?.trim().replace(/\s+/g, " ");
    const cuerpo = coincidencia[2];
    if (!selector || cuerpo === undefined) continue;

    const declaraciones: Declaraciones = new Map();
    for (const linea of cuerpo.split(";")) {
      const separador = linea.indexOf(":");
      if (separador === -1) continue;
      declaraciones.set(linea.slice(0, separador).trim(), linea.slice(separador + 1).trim());
    }
    bloques.set(selector, declaraciones);
  }
  return bloques;
}

function exigirBloque(bloques: Map<string, Declaraciones>, selector: string): Declaraciones {
  const bloque = bloques.get(selector);
  if (!bloque) throw new Error(`No existe el bloque «${selector}» en tema.css`);
  return bloque;
}

const bloques = analizarBloques(temaCss);
const temaClaro = exigirBloque(bloques, SELECTOR_CLARO);
const temaOscuro = exigirBloque(bloques, SELECTOR_OSCURO);
const temaOscuroMedia = exigirBloque(bloques, SELECTOR_OSCURO_MEDIA);

const PAREJAS: ReadonlyArray<readonly [string, string, string]> = [
  ["texto primario sobre fondo", "--lexi-texto", "--lexi-fondo"],
  ["texto secundario sobre fondo", "--lexi-texto-suave", "--lexi-fondo"],
  ["texto primario sobre la superficie del panel", "--lexi-texto", "--lexi-superficie"],
  ["texto secundario sobre la superficie del panel", "--lexi-texto-suave", "--lexi-superficie"],
  ["texto primario sobre la superficie secundaria", "--lexi-texto", "--lexi-superficie-2"],
  ["letras del tablero sobre su celda", "--lexi-letra", "--lexi-celda"],
  ["letras del tablero sobre su superficie", "--lexi-letra", "--lexi-superficie"],
  ["encontrada 1 sobre la superficie del tablero", "--lexi-encontrada-1", "--lexi-superficie"],
  ["encontrada 2 sobre la superficie del tablero", "--lexi-encontrada-2", "--lexi-superficie"],
  ["encontrada 3 sobre la superficie del tablero", "--lexi-encontrada-3", "--lexi-superficie"],
  ["provisional sobre la superficie del tablero", "--lexi-provisional", "--lexi-superficie"],
  ["tinta de acento sobre acento", "--lexi-acento-tinta", "--lexi-acento"],
  ["foco sobre fondo", "--lexi-foco", "--lexi-fondo"],
  ["foco sobre superficie", "--lexi-foco", "--lexi-superficie"],
];

function tokens(bloque: Declaraciones, nombre: string): string {
  const valor = bloque.get(nombre);
  if (!valor) throw new Error(`Falta el token ${nombre}`);
  return valor;
}

describe("contraste WCAG 2.2", () => {
  it("la fórmula reproduce los valores de referencia", () => {
    expect(relacionContraste("#000000", "#ffffff")).toBeCloseTo(21, 2);
    expect(relacionContraste("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
    expect(relacionContraste("#1d2b24", "#1d2b24")).toBe(1);
    expect(() => relacionContraste("#12345", "#ffffff")).toThrow();
  });

  for (const [modo, bloque] of [
    ["claro", temaClaro],
    ["oscuro", temaOscuro],
  ] as const) {
    for (const [descripcion, primerToken, segundoToken] of PAREJAS) {
      it(`${modo}: ${descripcion} alcanza 4.5:1`, () => {
        const relacion = relacionContraste(tokens(bloque, primerToken), tokens(bloque, segundoToken));
        expect(relacion, `${descripcion}: ${relacion.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
      });
    }
  }
});

describe("contraste de elementos gráficos (WCAG 2.2, 1.4.11)", () => {
  const PAREJAS_GRAFICAS: ReadonlyArray<readonly [string, string, string]> = [
    ["relleno de progreso sobre su pista", "--lexi-encontrada-1", "--lexi-borde"],
    ["encontrada 1 sobre la celda", "--lexi-encontrada-1", "--lexi-celda"],
    ["encontrada 2 sobre la celda", "--lexi-encontrada-2", "--lexi-celda"],
    ["encontrada 3 sobre la celda", "--lexi-encontrada-3", "--lexi-celda"],
    ["provisional sobre la celda", "--lexi-provisional", "--lexi-celda"],
    ["borde fuerte de control sobre superficie secundaria", "--lexi-borde-fuerte", "--lexi-superficie-2"],
  ];

  for (const [modo, bloque] of [
    ["claro", temaClaro],
    ["oscuro", temaOscuro],
  ] as const) {
    for (const [descripcion, primerToken, segundoToken] of PAREJAS_GRAFICAS) {
      it(`${modo}: ${descripcion} alcanza 3:1`, () => {
        const relacion = relacionContraste(tokens(bloque, primerToken), tokens(bloque, segundoToken));
        expect(relacion, `${descripcion}: ${relacion.toFixed(2)}:1`).toBeGreaterThanOrEqual(3);
      });
    }
  }
});

describe("tokens de tema", () => {
  it("ambos modos declaran el mismo juego de tokens, todos en hexadecimal", () => {
    const tokensDe = (bloque: Declaraciones) =>
      [...bloque.keys()].filter((clave) => clave.startsWith("--lexi-"));
    expect(tokensDe(temaOscuro).sort()).toEqual(tokensDe(temaClaro).sort());
    for (const nombre of tokensDe(temaClaro)) {
      expect(tokens(temaClaro, nombre)).toMatch(/^#[0-9a-f]{6}$/i);
      expect(tokens(temaOscuro, nombre)).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it("el modo oscuro forzado coincide con el de prefers-color-scheme", () => {
    expect([...temaOscuroMedia.entries()].sort()).toEqual([...temaOscuro.entries()].sort());
  });
});

describe("aplicación del sistema en la vista", () => {
  it("App.vue no conserva colores hard-codeados", () => {
    expect(appVue).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });

  it("la cabecera mantiene el h1 y añade el logotipo SVG", () => {
    const wrapper = mount(App);
    const titulo = wrapper.get("h1");
    expect(titulo.text()).toBe("LEXIGRID");
    const logo = titulo.get("svg");
    expect(logo.attributes("aria-hidden")).toBe("true");
    expect(logo.findAll("rect").length).toBeGreaterThan(0);
  });
});
