// @vitest-environment jsdom
/**
 * Accesibilidad del tablero y de la vista (RNF-14, RNF-16, RNF-17, RNF-18,
 * RNF-20, RNF-23 y RNF-25). jsdom no calcula estilos ni orden de tabulación:
 * las reglas CSS se comprueban sobre el texto fuente y la conducción real con
 * teclado en navegador queda en docs/accesibilidad.md (RNF-24).
 */
import { readFileSync } from "node:fs";
import type { VueWrapper } from "@vue/test-utils";
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import type { EstadoPartida } from "../dominio/partida.ts";
import { completarPartida, crearEstadoPartida } from "../dominio/partida.ts";
import type { Colocacion, Coordenada, Partida } from "../motor/tipos.ts";
import App from "./App.vue";
import appVue from "./App.vue?raw";

const temaCss = readFileSync("src/interfaz/tema.css", "utf8");

interface Vm {
  estado: EstadoPartida;
  cursor: Coordenada;
  pausar(): void;
  reanudar(): void;
  abandonar(): void;
}

function vm(wrapper: VueWrapper): Vm {
  return wrapper.vm as unknown as Vm;
}

const LUNA: Colocacion = {
  textoMostrado: "LUNA",
  textoNormalizado: "luna",
  inicio: { fila: 0, columna: 0 },
  fin: { fila: 0, columna: 3 },
  direccion: "E",
  celdas: [
    { fila: 0, columna: 0 },
    { fila: 0, columna: 1 },
    { fila: 0, columna: 2 },
    { fila: 0, columna: 3 },
  ],
};

const SOL: Colocacion = {
  textoMostrado: "SOL",
  textoNormalizado: "sol",
  inicio: { fila: 2, columna: 0 },
  fin: { fila: 4, columna: 0 },
  direccion: "S",
  celdas: [
    { fila: 2, columna: 0 },
    { fila: 3, columna: 0 },
    { fila: 4, columna: 0 },
  ],
};

/** Tablero 5×5 con dos palabras; las letras no intervienen en la geometría. */
function estadoDeDosPalabras(): EstadoPartida {
  const objetivos = [LUNA, SOL];
  const celdas = Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => "A"));
  const partida: Partida = {
    tablero: { filas: 5, columnas: 5, celdas, colocaciones: [...objetivos] },
    objetivos,
    semilla: 0,
    versionGenerador: "prueba",
    intentos: 1,
  };
  return crearEstadoPartida(partida, { pistasDisponibles: 3 });
}

async function asentar(wrapper: VueWrapper): Promise<void> {
  await wrapper.vm.$nextTick();
  await wrapper.vm.$nextTick();
}

async function montar(): Promise<{ wrapper: VueWrapper; svg: SVGSVGElement }> {
  const wrapper = mount(App, { attachTo: document.body });
  vm(wrapper).estado = estadoDeDosPalabras();
  await asentar(wrapper);
  const svg = wrapper.get("svg.tablero").element as SVGSVGElement;
  return { wrapper, svg };
}

function tecla(svg: SVGSVGElement, key: string): void {
  svg.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
}

function moverA(svg: SVGSVGElement, desde: Coordenada, hasta: Coordenada): void {
  const filas = hasta.fila - desde.fila;
  const columnas = hasta.columna - desde.columna;
  for (let paso = 0; paso < Math.abs(filas); paso += 1) tecla(svg, filas > 0 ? "ArrowDown" : "ArrowUp");
  for (let paso = 0; paso < Math.abs(columnas); paso += 1) {
    tecla(svg, columnas > 0 ? "ArrowRight" : "ArrowLeft");
  }
}

/** Selecciona una colocación real solo con flechas, Enter y Espacio. */
async function seleccionar(wrapper: VueWrapper, svg: SVGSVGElement, colocacion: Colocacion): Promise<void> {
  moverA(svg, vm(wrapper).cursor, colocacion.inicio);
  tecla(svg, "Enter");

  const pasoFila = Math.sign(colocacion.fin.fila - colocacion.inicio.fila);
  const pasoColumna = Math.sign(colocacion.fin.columna - colocacion.inicio.columna);
  const teclaPaso =
    pasoFila < 0 ? "ArrowUp" : pasoFila > 0 ? "ArrowDown" : pasoColumna < 0 ? "ArrowLeft" : "ArrowRight";
  for (let paso = 1; paso < colocacion.celdas.length; paso += 1) tecla(svg, teclaPaso);
  tecla(svg, " ");
  await asentar(wrapper);
}

/** Bloque CSS del selector (o de la marca) que empieza en `marca`. */
function reglaDesde(marca: string): string {
  const inicio = appVue.indexOf(marca);
  if (inicio === -1) throw new Error(`No existe la regla «${marca}» en App.vue`);
  return appVue.slice(inicio, appVue.indexOf("}", inicio));
}

function remHastaPx(marca: string, propiedad: string): number {
  const bloque = reglaDesde(marca);
  const valor = bloque.match(new RegExp(`${propiedad}:\\s*([\\d.]+)rem`));
  if (!valor?.[1]) throw new Error(`Falta «${propiedad}» en la regla «${marca}»`);
  return Number(valor[1]) * 16;
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("semántica del tablero (RNF-17)", () => {
  it("cada celda expone fila, columna, letra y estado en su nombre accesible", async () => {
    const { wrapper, svg } = await montar();
    const celda = wrapper.get("#celda-0-0");
    expect(celda.attributes("aria-label")).toBe("fila 1, columna 1, letra A, cursor");

    tecla(svg, "Enter");
    await asentar(wrapper);
    expect(wrapper.get("#celda-0-0").attributes("aria-label")).toContain("selección provisional");
    tecla(svg, "Enter");
    await asentar(wrapper);

    await seleccionar(wrapper, svg, LUNA);
    expect(wrapper.get("#celda-0-0").attributes("aria-label")).toBe("fila 1, columna 1, letra A, encontrada");
    expect(wrapper.get("#celda-0-3").attributes("aria-label")).toContain("cursor");
  });

  it("la pista se anuncia como estado de la celda", async () => {
    const { wrapper } = await montar();
    (wrapper.vm as unknown as { pedirPista: () => void }).pedirPista();
    await asentar(wrapper);
    expect(wrapper.get("#celda-0-0").attributes("aria-label")).toContain("pista");
  });
});

describe("alternativas a la identificación por color (RNF-18)", () => {
  it("encontrada, provisional, pista y cursor usan geometría distinta del relleno", () => {
    // Encontradas: tres patrones de trazo (sólido, discontinuo y punteado).
    expect(reglaDesde(".trazo-1 .trazo-linea")).toMatch(/stroke-dasharray: none/);
    expect(reglaDesde(".trazo-2 .trazo-linea")).toMatch(/stroke-dasharray:/);
    expect(reglaDesde(".trazo-3 .trazo-linea")).toMatch(/stroke-dasharray:/);
    // Provisional: banda con agarres; pista: anillo discontinuo; cursor: doble anillo.
    expect(reglaDesde(".trazo-provisional .provisional-linea")).toMatch(/stroke-dasharray:/);
    expect(reglaDesde(".pista-aro")).toMatch(/stroke-dasharray:/);
    expect(reglaDesde(".cursor-anillo {")).toMatch(/fill: none/);
    expect(reglaDesde(".cursor-anillo-interior")).toMatch(/fill: none/);
  });

  it("los estados producen clases distintas en el DOM", async () => {
    const { wrapper, svg } = await montar();
    expect(wrapper.get("#celda-0-0").classes()).toContain("cursor");

    tecla(svg, "Enter");
    await asentar(wrapper);
    expect(wrapper.get("#celda-0-0").classes()).toContain("provisional");
    tecla(svg, "Enter");
    await asentar(wrapper);

    await seleccionar(wrapper, svg, LUNA);
    const encontrada = wrapper.get("#celda-0-0");
    expect(encontrada.classes()).toContain("encontrada");
    expect(encontrada.classes()).not.toContain("provisional");
    expect(wrapper.get("#celda-0-3").classes()).toContain("cursor");
  });
});

describe("instrucciones accesibles (RNF-16, RF-85)", () => {
  it("son un despliegue nativo con texto alcanzable y sin ocultar", async () => {
    const { wrapper } = await montar();
    const detalles = wrapper.get("details.instrucciones");
    expect(detalles.element.tagName).toBe("DETAILS");
    expect(detalles.attributes("aria-hidden")).toBeUndefined();

    const resumen = detalles.get("summary");
    expect(resumen.text()).toBe("Cómo jugar");
    expect(resumen.attributes("tabindex")).toBeUndefined();

    const texto = detalles.text();
    expect(texto).toContain("teclado");
    expect(texto).toContain("tacto");
    expect(detalles.findAll("li").length).toBeGreaterThanOrEqual(3);
    expect(reglaDesde(".instrucciones summary:focus-visible")).toMatch(/outline: 2px solid/);
  });
});

describe("anuncios accesibles (RNF-23)", () => {
  it("anuncia el hallazgo, el error de selección y el fin de partida", async () => {
    const { wrapper, svg } = await montar();
    expect(wrapper.get("#anuncio").attributes("aria-live")).toBe("polite");
    expect(wrapper.get("#anuncio-fin").attributes("aria-live")).toBe("assertive");

    await seleccionar(wrapper, svg, LUNA);
    expect(wrapper.get("#anuncio").text()).toContain("LUNA");
    expect(wrapper.get("#anuncio").text()).toContain("1 de 2");

    // Trayectoria sin palabra desde (1,1) a (1,2): se anuncia el error.
    moverA(svg, vm(wrapper).cursor, { fila: 1, columna: 1 });
    tecla(svg, "Enter");
    tecla(svg, "ArrowRight");
    tecla(svg, " ");
    await asentar(wrapper);
    expect(wrapper.get("#anuncio").text()).toContain("no corresponde");

    await seleccionar(wrapper, svg, SOL);
    expect(wrapper.get("#anuncio-fin").text()).toContain("completada");
  });
});

describe("D-02 la pausa no es terminal", () => {
  it("solo declara la pausa cuando el ciclo es pausada", async () => {
    const { wrapper } = await montar();
    expect(wrapper.find(".estado-pausa").exists()).toBe(false);
    expect(wrapper.text()).not.toContain("Partida en pausa");

    vm(wrapper).pausar();
    await asentar(wrapper);
    const pausa = wrapper.get(".estado-pausa");
    expect(pausa.attributes("role")).toBe("status");
    expect(pausa.text()).toBe("Partida en pausa");
    expect(wrapper.find('button[aria-label="Reanudar"]').exists()).toBe(true);

    vm(wrapper).reanudar();
    await asentar(wrapper);
    expect(wrapper.find(".estado-pausa").exists()).toBe(false);
    wrapper.unmount();
  });

  it("completada y abandonada no muestran pausa ni reanudar", async () => {
    const completo = await montar();
    const estado = vm(completo.wrapper).estado;
    const resultado = completarPartida({ ...estado, encontradas: [...estado.objetivos] });
    if (!resultado.ok) throw new Error("El estado de prueba no se puede completar");
    vm(completo.wrapper).estado = resultado.estado;
    await asentar(completo.wrapper);

    expect(vm(completo.wrapper).estado.ciclo).toBe("completada");
    expect(completo.wrapper.find(".estado-pausa").exists()).toBe(false);
    expect(completo.wrapper.text()).not.toContain("Partida en pausa");
    expect(completo.wrapper.find('button[aria-label="Reanudar"]').exists()).toBe(false);
    expect(completo.wrapper.find('button[aria-label="Pausar"]').exists()).toBe(false);
    completo.wrapper.unmount();

    const abandonado = await montar();
    vm(abandonado.wrapper).abandonar();
    await asentar(abandonado.wrapper);

    expect(vm(abandonado.wrapper).estado.ciclo).toBe("abandonada");
    expect(abandonado.wrapper.find(".estado-pausa").exists()).toBe(false);
    expect(abandonado.wrapper.text()).not.toContain("Partida en pausa");
    expect(abandonado.wrapper.find('button[aria-label="Reanudar"]').exists()).toBe(false);
    expect(abandonado.wrapper.find('button[aria-label="Pausar"]').exists()).toBe(false);
    abandonado.wrapper.unmount();
  });
});

describe("tamaños de interacción (RNF-20)", () => {
  it("los controles declaran al menos 24×24 CSS px", () => {
    const objetivos = [
      remHastaPx(".boton {", "min-height"),
      remHastaPx(".boton-icono {", "width"),
      remHastaPx(".boton-en-linea {", "min-height"),
      remHastaPx('.configuracion input[type="checkbox"]', "width"),
      remHastaPx('.configuracion input[type="checkbox"]', "height"),
      remHastaPx(".instrucciones summary {", "min-height"),
      remHastaPx(".configuracion select,", "min-height"),
    ];
    for (const pixeles of objetivos) expect(pixeles).toBeGreaterThanOrEqual(24);
  });
});

describe("recorrido completo solo con teclado (RNF-14, RF-21)", () => {
  it("completa la partida con flechas, Enter y Espacio y revisa el resumen", async () => {
    const { wrapper, svg } = await montar();
    svg.focus();
    expect(document.activeElement).toBe(svg);

    await seleccionar(wrapper, svg, LUNA);
    await seleccionar(wrapper, svg, SOL);

    expect(vm(wrapper).estado.encontradas).toHaveLength(2);
    expect(vm(wrapper).estado.ciclo).toBe("completada");

    const resumen = wrapper.get("section.celebracion");
    expect(document.activeElement).toBe(resumen.element);
    expect(resumen.text()).toContain("2 de 2");
    for (const boton of resumen.findAll("button")) {
      expect(boton.attributes("tabindex")).toBeUndefined();
    }
  });

  it("los controles de la partida tienen nombre accesible y no se ocultan del tabulador", async () => {
    const { wrapper } = await montar();
    for (const control of wrapper.findAll("button")) {
      const nombre = control.attributes("aria-label") ?? control.text();
      expect(nombre.trim().length).toBeGreaterThan(0);
      expect(control.attributes("tabindex")).toBeUndefined();
    }
  });
});

describe("adaptación y ampliación (RNF-25)", () => {
  it("el layout es fluido, sin anchos fijos mayores que 320 px ni recorte", () => {
    expect(reglaDesde(".tablero {")).toMatch(/width: 100%/);
    expect(appVue).not.toMatch(/min-width:\s*\d{3,}px/);
    expect(appVue).not.toContain("overflow-x: hidden");
    expect(temaCss).toContain("box-sizing: border-box");
  });

  it("la cabecera se repliega en dos filas bajo ampliación extrema", () => {
    expect(reglaDesde(".acciones-cabecera {")).toMatch(/flex-wrap: wrap/);
    expect(appVue).toMatch(/@media \(max-width: 19rem\)[\s\S]*?\.cabecera \{[\s\S]*?flex-wrap: wrap/);
  });
});
