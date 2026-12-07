/**
 * Exportación (RF-80 a RF-84, C-09): el SVG y las hojas imprimibles coinciden
 * con el estado canónico, son autónomos y no revelan la solución salvo en la
 * variante con solución.
 */
import { describe, expect, it } from "vitest";
import type { EstadoPartida } from "../dominio/partida.ts";
import { crearEstadoPartida } from "../dominio/partida.ts";
import type { Colocacion, Partida } from "../motor/tipos.ts";
import { hojaImpresion, svgAutonomo } from "./index.ts";

const SOL: Colocacion = {
  textoMostrado: "SOL",
  textoNormalizado: "SOL",
  inicio: { fila: 0, columna: 0 },
  fin: { fila: 0, columna: 2 },
  direccion: "E",
  celdas: [
    { fila: 0, columna: 0 },
    { fila: 0, columna: 1 },
    { fila: 0, columna: 2 },
  ],
};

const LUN: Colocacion = {
  textoMostrado: "LUN",
  textoNormalizado: "LUN",
  inicio: { fila: 1, columna: 0 },
  fin: { fila: 1, columna: 2 },
  direccion: "E",
  celdas: [
    { fila: 1, columna: 0 },
    { fila: 1, columna: 1 },
    { fila: 1, columna: 2 },
  ],
};

const PARTIDA: Partida = {
  tablero: {
    filas: 2,
    columnas: 3,
    celdas: [
      ["S", "O", "L"],
      ["L", "U", "N"],
    ],
    colocaciones: [SOL, LUN],
  },
  objetivos: [SOL, LUN],
  semilla: 7,
  versionGenerador: "prueba",
  intentos: 1,
};

const ESTADO: EstadoPartida = crearEstadoPartida(PARTIDA);
const TEXTO = { titulo: "LEXIGRID · Prueba", lista: "Palabras" };

interface LetraExportada {
  readonly fila: number;
  readonly columna: number;
  readonly x: string;
  readonly y: string;
  readonly letra: string;
}

function letras(svg: string): LetraExportada[] {
  const patron =
    /<text class="lexi-letra" data-fila="(\d+)" data-columna="(\d+)" x="([^"]+)" y="([^"]+)" text-anchor="middle" font-size="0\.7">([^<]*)<\/text>/g;
  return [...svg.matchAll(patron)].map((coincidencia) => ({
    fila: Number(coincidencia[1]),
    columna: Number(coincidencia[2]),
    x: coincidencia[3] ?? "",
    y: coincidencia[4] ?? "",
    letra: coincidencia[5] ?? "",
  }));
}

function lista(svg: string): string[] {
  return [...svg.matchAll(/<text class="lexi-lista" x="[^"]+" y="[^"]+">([^<]*)<\/text>/g)].map(
    (coincidencia) => coincidencia[1] ?? "",
  );
}

interface LineaExportada {
  readonly palabra: string;
  readonly x1: string;
  readonly y1: string;
  readonly x2: string;
  readonly y2: string;
}

function lineas(svg: string): LineaExportada[] {
  const patron =
    /<line class="lexi-colocacion" data-palabra="([^"]+)" x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)" \/>/g;
  return [...svg.matchAll(patron)].map((coincidencia) => ({
    palabra: coincidencia[1] ?? "",
    x1: coincidencia[2] ?? "",
    y1: coincidencia[3] ?? "",
    x2: coincidencia[4] ?? "",
    y2: coincidencia[5] ?? "",
  }));
}

describe("SVG autónomo (RF-80, RF-83, RF-84)", () => {
  it("declara XML, embebe estilos y no referencia ningún recurso externo", () => {
    const svg = svgAutonomo(ESTADO, TEXTO);
    expect(svg.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toContain("<style>");
    expect(svg).not.toMatch(/\b(?:href|src)=/);
    expect(svg).not.toContain("url(");
    expect(svg).not.toContain("@import");
    expect(svg.match(/https?:\/\//g)).toEqual(["http://"]);
  });

  it("reproduce letras, posiciones y lista del estado canónico", () => {
    const svg = svgAutonomo(ESTADO, TEXTO);
    const exportadas = letras(svg);
    const canonicas = PARTIDA.tablero.celdas.flatMap((fila, indiceFila) =>
      fila.map((letra, indiceColumna) => ({ fila: indiceFila, columna: indiceColumna, letra })),
    );

    expect(exportadas.map(({ fila, columna, letra }) => ({ fila, columna, letra }))).toEqual(canonicas);
    for (const exportada of exportadas) {
      expect(exportada.x).toBe(String(exportada.columna + 0.5));
      expect(exportada.y).toBe(String(exportada.fila + 0.7));
    }
    expect(lista(svg)).toEqual(ESTADO.objetivos.map((objetivo) => objetivo.textoMostrado));
  });

  it("con solución, las colocaciones coinciden con inicio y fin canónicos", () => {
    const exportadas = lineas(svgAutonomo(ESTADO, { ...TEXTO, solucion: true }));
    expect(exportadas).toHaveLength(ESTADO.objetivos.length);
    for (const [indice, objetivo] of ESTADO.objetivos.entries()) {
      const linea = exportadas[indice];
      expect(linea?.palabra).toBe(objetivo.textoMostrado);
      expect(linea?.x1).toBe(String(objetivo.inicio.columna + 0.5));
      expect(linea?.y1).toBe(String(objetivo.inicio.fila + 0.7));
      expect(linea?.x2).toBe(String(objetivo.fin.columna + 0.5));
      expect(linea?.y2).toBe(String(objetivo.fin.fila + 0.7));
    }
  });

  it("sin solución no revela las colocaciones", () => {
    const svg = svgAutonomo(ESTADO, TEXTO);
    expect(lineas(svg)).toHaveLength(0);
    expect(svg).not.toContain("data-palabra");
  });

  it("neutraliza el texto introducido por la persona usuaria (RNF-29)", () => {
    const svg = svgAutonomo(ESTADO, { titulo: 'X <&> "y"', lista: "Palabras" });
    expect(svg).toContain("X &lt;&amp;&gt; &quot;y&quot;");
    expect(svg).not.toContain('X <&> "y"');
  });
});

describe("hoja de impresión (RF-81, RF-82, RF-83, C-09)", () => {
  it("se oculta en pantalla y se muestra solo en @media print", () => {
    const hoja = hojaImpresion(ESTADO, "sin-solucion", TEXTO);
    expect(hoja).toContain(".lexi-hoja { display: none; }");
    expect(hoja).toMatch(/@media print[\s\S]*\.lexi-hoja \{ display: block;/);
    expect(hoja).toMatch(/@media print[\s\S]*\.lexi-hoja, \.lexi-hoja \* \{ visibility: visible; \}/);
    expect(hoja).toContain('<section class="lexi-hoja"');
  });

  it("sin solución incluye tablero y lista sin revelar colocaciones", () => {
    const hoja = hojaImpresion(ESTADO, "sin-solucion", TEXTO);
    expect(letras(hoja)).toHaveLength(PARTIDA.tablero.filas * PARTIDA.tablero.columnas);
    expect(lista(hoja)).toEqual(ESTADO.objetivos.map((objetivo) => objetivo.textoMostrado));
    expect(hoja).not.toMatch(/<line class="lexi-colocacion"/);
    expect(hoja).not.toContain("data-palabra");
  });

  it("con solución muestra las colocaciones reales y conserva la lista", () => {
    const hoja = hojaImpresion(ESTADO, "con-solucion", TEXTO);
    expect(lineas(hoja)).toHaveLength(ESTADO.objetivos.length);
    expect(lista(hoja)).toEqual(ESTADO.objetivos.map((objetivo) => objetivo.textoMostrado));
  });

  it("las dos variantes solo difieren en las colocaciones (C-09)", () => {
    const sin = hojaImpresion(ESTADO, "sin-solucion", TEXTO);
    const con = hojaImpresion(ESTADO, "con-solucion", TEXTO);
    expect(con.replace(/<line class="lexi-colocacion"[^>]*\/>/g, "")).toBe(sin);
  });
});
