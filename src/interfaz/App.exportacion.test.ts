// @vitest-environment jsdom
/**
 * Exportación desde la vista (RF-80 a RF-84): descarga del SVG autónomo y hoja
 * de impresión con y sin solución derivadas del estado canónico de la partida.
 */

import type { VueWrapper } from "@vue/test-utils";
import { flushPromises, mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EstadoPartida } from "../dominio/partida.ts";
import App from "./App.vue";

interface Vm {
  estado: EstadoPartida;
}

function vm(wrapper: VueWrapper): Vm {
  return wrapper.vm as unknown as Vm;
}

function boton(wrapper: VueWrapper, texto: string) {
  const encontrado = wrapper.findAll("button").find((candidato) => candidato.text().includes(texto));
  if (!encontrado) throw new Error(`No hay botón con texto ${texto}`);
  return encontrado;
}

const crearUrl = vi.fn<(blob: Blob) => string>(() => "blob:lexigrid");
const revocarUrl = vi.fn<(url: string) => void>(() => undefined);
const imprimir = vi.fn<() => void>(() => undefined);
const clicEnlace = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);

beforeEach(() => {
  crearUrl.mockClear();
  revocarUrl.mockClear();
  imprimir.mockClear();
  clicEnlace.mockClear();
  Object.defineProperty(window.URL, "createObjectURL", { configurable: true, value: crearUrl });
  Object.defineProperty(window.URL, "revokeObjectURL", { configurable: true, value: revocarUrl });
  Object.defineProperty(window, "print", { configurable: true, value: imprimir });
});

describe("exportación desde la vista (RF-80, RF-83, RF-84)", () => {
  it("la vista y la exportación comparten la geometría de la letra", () => {
    const wrapper = mount(App);
    for (const letra of wrapper.findAll("svg.tablero text.celda")) {
      const [, fila, columna] = /^celda-(\d+)-(\d+)$/.exec(letra.attributes("id") ?? "") ?? [];
      expect(letra.attributes("x")).toBe(String(Number(columna) + 0.5));
      expect(letra.attributes("y")).toBe(String(Number(fila) + 0.7));
    }
  });

  it("descarga un SVG autónomo del estado actual con la lista de palabras", async () => {
    const wrapper = mount(App);
    const { estado } = vm(wrapper);

    await boton(wrapper, "Descargar SVG").trigger("click");
    expect(crearUrl).toHaveBeenCalledOnce();

    const blob = crearUrl.mock.calls[0]?.[0] as Blob;
    expect(blob.type).toBe("image/svg+xml");
    const contenido = await blob.text();
    expect(contenido.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(contenido).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(contenido).not.toMatch(/\b(?:href|src)=/);

    const letras = [...contenido.matchAll(/<text class="lexi-letra"[^>]*>([^<]*)<\/text>/g)].map(
      (coincidencia) => coincidencia[1],
    );
    expect(letras).toEqual(estado.partida.tablero.celdas.flat());

    for (const objetivo of estado.objetivos) {
      expect(contenido).toContain(`>${objetivo.textoMostrado}</text>`);
    }
    expect(clicEnlace).toHaveBeenCalledOnce();
  });
});

describe("hoja de impresión (RF-81, RF-82, RF-83)", () => {
  it("no añade nada visible en pantalla hasta que se imprime", () => {
    const wrapper = mount(App);
    expect(wrapper.find(".hoja-impresion").exists()).toBe(false);
  });

  it("imprime sin solución con tablero y lista, sin revelar colocaciones", async () => {
    const wrapper = mount(App);
    const { estado } = vm(wrapper);

    await boton(wrapper, "Imprimir sin solución").trigger("click");
    await flushPromises();

    expect(imprimir).toHaveBeenCalledOnce();
    const hoja = wrapper.get(".hoja-impresion");
    expect(hoja.html()).toContain("@media print");
    expect(hoja.html()).toMatch(/\.lexi-hoja\s*\{\s*display: none/);
    expect(hoja.findAll(".lexi-letra").map((letra) => letra.text())).toEqual(
      estado.partida.tablero.celdas.flat(),
    );
    expect(hoja.findAll(".lexi-lista").map((palabra) => palabra.text())).toEqual(
      estado.objetivos.map((objetivo) => objetivo.textoMostrado),
    );
    expect(hoja.html()).not.toMatch(/<line class="lexi-colocacion"/);
    expect(hoja.findAll("line")).toHaveLength(0);
  });

  it("imprime con solución mostrando las colocaciones reales", async () => {
    const wrapper = mount(App);
    const { estado } = vm(wrapper);

    await boton(wrapper, "Imprimir con solución").trigger("click");
    await flushPromises();

    const hoja = wrapper.get(".hoja-impresion");
    expect(hoja.findAll("line")).toHaveLength(estado.objetivos.length);
    expect(hoja.findAll(".lexi-lista").map((palabra) => palabra.text())).toEqual(
      estado.objetivos.map((objetivo) => objetivo.textoMostrado),
    );
  });
});
