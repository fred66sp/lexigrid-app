// @vitest-environment jsdom
/**
 * Render estático del tablero (RF-17, RF-18, RF-33, RF-34): SVG nativo, letras
 * como elementos text, viewBox proporcional y sin canvas, imágenes ni tablas.
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import App from "./App.vue";
import { crearPartidaInicial } from "./partida-inicial.ts";

describe("tablero estático", () => {
  it("representa el tablero del dominio con una caja SVG y letras text", () => {
    const { partida } = crearPartidaInicial();
    const wrapper = mount(App);
    const svg = wrapper.get("svg");

    expect(svg.attributes("viewBox")).toBe(
      `0 0 ${partida.tablero.columnas} ${partida.tablero.filas}`,
    );

    const letras = wrapper.findAll("text");
    expect(letras).toHaveLength(partida.tablero.filas * partida.tablero.columnas);
    expect(letras.map((letra) => letra.text()).join("")).toBe(
      partida.tablero.celdas.flat().join(""),
    );
    for (const letra of letras) {
      expect(letra.attributes("x")).toBeDefined();
      expect(letra.attributes("y")).toBeDefined();
    }
  });

  it("no usa canvas, imágenes rasterizadas ni tablas HTML (RF-18)", () => {
    const wrapper = mount(App);
    expect(wrapper.find("canvas").exists()).toBe(false);
    expect(wrapper.find("img").exists()).toBe(false);
    expect(wrapper.find("table").exists()).toBe(false);
  });

  it("el resaltado se deriva del estado de dominio, sin encontradas al inicio", () => {
    const wrapper = mount(App);
    expect(wrapper.findAll("text.encontrada")).toHaveLength(0);
    expect(wrapper.findAll("text")).toHaveLength(
      crearPartidaInicial().partida.tablero.celdas.flat().length,
    );
  });
});
