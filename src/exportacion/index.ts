/**
 * Exportación (RF-80 a RF-84, C-09): SVG autónomo e impresión con y sin
 * solución, derivados del mismo estado canónico que representa la vista.
 * Devuelve cadenas: sin Vue, sin DOM, sin almacenamiento ni red.
 */
import type { EstadoPartida } from "../dominio/partida.ts";
import { posicionDeLetra } from "../interfaz/coordenadas.ts";

export type VarianteImpresion = "sin-solucion" | "con-solucion";

/** Cadenas visibles que aporta la interfaz ya resueltas por idioma (C-10). */
export interface TextoExportacion {
  /** Título visible y nombre accesible del documento. */
  readonly titulo: string;
  /** Encabezado de la lista de palabras objetivo (RF-83). */
  readonly lista: string;
}

/**
 * Paleta clara de la exportación. Un SVG autónomo no puede leer las variables
 * de `tema.css`; se fija aquí la instantánea del tema claro (docs/DESIGN.md).
 */
const PALETA = {
  fondo: "#fbf7f0",
  letra: "#24352c",
  texto: "#1d2b24",
  textoSuave: "#4f5d51",
  colocacion: "#1a6b45",
} as const;

const FUENTE_LETRAS = "Inconsolata, ui-monospace, SFMono-Regular, Menlo, monospace";
const FUENTE_INTERFAZ = "Fira Sans, system-ui, sans-serif";

function escapar(texto: string): string {
  return texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function numero(valor: number): string {
  return String(Number(valor.toFixed(3)));
}

/**
 * SVG del tablero con la lista de palabras a la derecha. Las letras usan la
 * geometría de la vista y, con `solucion`, se añaden las colocaciones reales.
 */
function svgTablero(estado: EstadoPartida, texto: TextoExportacion, solucion: boolean): string {
  const { filas, columnas, celdas } = estado.partida.tablero;
  const palabras = estado.objetivos.map((objetivo) => objetivo.textoMostrado);
  const anchoLista = Math.max(6, Math.max(0, ...palabras.map((palabra) => palabra.length)) * 0.42);
  const xLista = columnas + 1.4;
  const yLista = 1.4;
  const pasoLista = 0.85;
  const ancho = numero(xLista + anchoLista);
  const alto = numero(Math.max(filas + 0.4, yLista + palabras.length * pasoLista));

  const letras = celdas
    .map((fila, indiceFila) =>
      fila
        .map((letra, indiceColumna) => {
          const { x, y } = posicionDeLetra(indiceFila, indiceColumna);
          return `<text class="lexi-letra" data-fila="${indiceFila}" data-columna="${indiceColumna}" x="${x}" y="${y}" text-anchor="middle" font-size="0.7">${escapar(letra)}</text>`;
        })
        .join(""),
    )
    .join("");

  const colocaciones = solucion
    ? estado.objetivos
        .map((objetivo) => {
          const inicio = posicionDeLetra(objetivo.inicio.fila, objetivo.inicio.columna);
          const fin = posicionDeLetra(objetivo.fin.fila, objetivo.fin.columna);
          return `<line class="lexi-colocacion" data-palabra="${escapar(objetivo.textoMostrado)}" x1="${inicio.x}" y1="${inicio.y}" x2="${fin.x}" y2="${fin.y}" />`;
        })
        .join("")
    : "";

  const lista = palabras
    .map(
      (palabra, indice) =>
        `<text class="lexi-lista" x="${numero(xLista)}" y="${numero(yLista + indice * pasoLista)}">${escapar(palabra)}</text>`,
    )
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ancho} ${alto}" role="img" aria-label="${escapar(texto.titulo)}">
<title>${escapar(texto.titulo)}</title>
<style>
  .lexi-fondo { fill: ${PALETA.fondo}; }
  .lexi-letra { fill: ${PALETA.letra}; font-family: ${FUENTE_LETRAS}; }
  .lexi-lista { fill: ${PALETA.texto}; font-family: ${FUENTE_INTERFAZ}; font-size: 0.62px; }
  .lexi-lista-titulo { fill: ${PALETA.textoSuave}; font-family: ${FUENTE_INTERFAZ}; font-size: 0.56px; font-weight: 600; }
  .lexi-colocacion { stroke: ${PALETA.colocacion}; stroke-width: 0.12; stroke-linecap: round; opacity: 0.8; }
</style>
<rect class="lexi-fondo" x="0" y="0" width="${ancho}" height="${alto}" />
${letras}
${colocaciones}
<text class="lexi-lista-titulo" x="${numero(xLista)}" y="0.7">${escapar(texto.lista)}</text>
${lista}
</svg>`;
}

/**
 * SVG autónomo (RF-80): declaración XML, estilos embebidos y ningún recurso
 * externo. `solucion` permite verificar las colocaciones contra el canónico.
 */
export function svgAutonomo(
  estado: EstadoPartida,
  texto: TextoExportacion & { readonly solucion?: boolean },
): string {
  return `<?xml version="1.0" encoding="UTF-8"?>\n${svgTablero(estado, texto, texto.solucion ?? false)}\n`;
}

/**
 * Hoja de impresión (RF-81 a RF-83, D-19): registro oculto en pantalla y
 * visible al imprimir. Las variantes solo difieren en las colocaciones (C-09).
 */
export function hojaImpresion(
  estado: EstadoPartida,
  variante: VarianteImpresion,
  texto: TextoExportacion,
): string {
  const svg = svgTablero(estado, texto, variante === "con-solucion");
  return `<style>
  .lexi-hoja { display: none; }
  @media print {
    @page { margin: 12mm; }
    body * { visibility: hidden; }
    .lexi-hoja, .lexi-hoja * { visibility: visible; }
    .lexi-hoja { display: block; position: absolute; inset: 0; width: 100%; }
    .lexi-hoja svg { width: 100%; height: auto; }
  }
</style>
<section class="lexi-hoja" aria-label="${escapar(texto.titulo)}">
  <h1 class="lexi-hoja-titulo" style="margin: 0 0 6mm; color: ${PALETA.texto}; font-family: ${FUENTE_INTERFAZ}; font-size: 14pt">${escapar(texto.titulo)}</h1>
  ${svg}
</section>`;
}
