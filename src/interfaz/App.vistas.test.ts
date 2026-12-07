// @vitest-environment jsdom
/**
 * Vistas del corte B (RF-85 a RF-89): selector de apariencia, panel de
 * palabras, progreso, celebración, tooltips, iconos y layout.
 *
 * Límite declarado: jsdom no calcula layout. La comprobación de «sin
 * desbordamiento a 320 px» se hace sobre la estructura y las reglas CSS
 * (columnas `minmax(0, 1fr)`, `width: 100%`, sin anchos fijos mayores que el
 * viewport y sin `overflow-x: hidden` como parche); la medición real de píxeles
 * queda pendiente de navegador (docs/DESIGN.md).
 */
import { readFileSync } from "node:fs";
import type { VueWrapper } from "@vue/test-utils";
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import type { EstadoPartida } from "../dominio/partida.ts";
import App from "./App.vue";
import appVue from "./App.vue?raw";
import { crearPartidaInicial } from "./partida-inicial.ts";

const temaCss = readFileSync("src/interfaz/tema.css", "utf8");

type Vm = { estado: EstadoPartida; descartada: boolean };

function vm(wrapper: VueWrapper): Vm {
  return wrapper.vm as unknown as Vm;
}

/** Estado recortado a `total` objetivos con `encontradas` ya resueltas. */
function estadoCon(encontradas: number, total = 4): EstadoPartida {
  const base = crearPartidaInicial();
  const objetivos = base.objetivos.slice(0, total);
  return { ...base, objetivos, encontradas: objetivos.slice(0, encontradas) };
}

async function asentar(wrapper: VueWrapper): Promise<void> {
  // Dos ticks: la vista se aplica y el watcher de la celebración enfoca después.
  await wrapper.vm.$nextTick();
  await wrapper.vm.$nextTick();
}

async function montar(estado?: EstadoPartida): Promise<VueWrapper> {
  // `attachTo` conecta al documento: jsdom solo enfoca elementos conectados.
  const wrapper = mount(App, { attachTo: document.body });
  if (estado) {
    vm(wrapper).estado = estado;
    await asentar(wrapper);
  }
  return wrapper;
}

afterEach(() => {
  delete document.documentElement.dataset.theme;
});

describe("selector de apariencia (RF-85, RF-88)", () => {
  it("cambia data-theme en <html> y la vista reacciona al modo", async () => {
    document.documentElement.dataset.theme = "light";
    const wrapper = await montar();

    await wrapper.get('button[aria-label="Cambiar a tema oscuro"]').trigger("click");
    expect(document.documentElement.dataset.theme).toBe("dark");

    const haciaClaro = wrapper.get('button[aria-label="Cambiar a tema claro"]');
    expect(haciaClaro.attributes("aria-describedby")).toBe("tooltip-tema");
    await haciaClaro.trigger("click");
    expect(document.documentElement.dataset.theme).toBe("light");

    wrapper.unmount();
  });

  it("no persiste la apariencia (declarado para tk-7)", () => {
    expect(appVue).not.toContain("localStorage");
  });

  it("la cabecera mantiene la marca y el control de apariencia", async () => {
    const wrapper = await montar();
    expect(wrapper.get("header.cabecera h1").text()).toBe("LEXIGRID");
    expect(wrapper.find("header.cabecera button[aria-label]").exists()).toBe(true);
    wrapper.unmount();
  });
});

describe("panel de palabras (RF-85, RF-86, RF-89)", () => {
  it("lista todos los objetivos y diferencia encontradas de pendientes", async () => {
    const estado = estadoCon(2);
    const wrapper = await montar(estado);

    const items = wrapper.findAll("li.objetivo");
    expect(items).toHaveLength(4);
    expect(items.map((item) => item.get(".objetivo-texto").text())).toEqual(
      estado.objetivos.map((objetivo) => objetivo.textoMostrado),
    );
    expect(items.filter((item) => item.classes("encontrada"))).toHaveLength(2);

    // Lo encontrado no depende solo del color: icono y texto para el lector.
    expect(items[0]?.find("svg.icono").exists()).toBe(true);
    expect(items[0]?.find(".visualmente-oculto").text()).toContain("encontrada");
    expect(items[2]?.find("svg.icono").exists()).toBe(false);
    expect(items[2]?.find(".visualmente-oculto").exists()).toBe(false);

    wrapper.unmount();
  });

  it("el indicador gráfico y textual derivan de encontradas sobre objetivos", async () => {
    const wrapper = await montar(estadoCon(2));

    const barra = wrapper.get('[role="progressbar"]');
    expect(barra.attributes("aria-valuemin")).toBe("0");
    expect(barra.attributes("aria-valuemax")).toBe("4");
    expect(barra.attributes("aria-valuenow")).toBe("2");
    expect(barra.attributes("aria-labelledby")).toBe("progreso-texto");
    expect(wrapper.get("#progreso-texto").text().replace(/\s+/g, " ").trim()).toBe("2 de 4 palabras");
    expect((wrapper.get(".progreso-relleno").element as HTMLElement).style.transform).toBe("scaleX(0.5)");

    vm(wrapper).estado = estadoCon(3);
    await asentar(wrapper);
    expect(barra.attributes("aria-valuenow")).toBe("3");
    expect(wrapper.get("#progreso-texto").text().replace(/\s+/g, " ").trim()).toBe("3 de 4 palabras");
    expect((wrapper.get(".progreso-relleno").element as HTMLElement).style.transform).toBe("scaleX(0.75)");

    wrapper.unmount();
  });
});

describe("celebración al completar (RF-88)", () => {
  it("aparece al completar, toma el foco y desaparece al reiniciar", async () => {
    const wrapper = await montar(estadoCon(4));

    const dialogo = wrapper.get("section.celebracion");
    expect(dialogo.attributes("role")).toBe("dialog");
    expect(dialogo.attributes("aria-labelledby")).toBe("celebracion-titulo");
    expect(wrapper.get("#celebracion-titulo").text()).toContain("completada");
    expect(wrapper.get("#celebracion-texto").text()).toContain("4");
    expect(document.activeElement).toBe(dialogo.element);

    await wrapper.get(".celebracion .boton-primario").trigger("click");
    await asentar(wrapper);

    expect(wrapper.find("section.celebracion").exists()).toBe(false);
    expect(vm(wrapper).estado.encontradas).toHaveLength(0);
    expect(document.activeElement).toBe(wrapper.get(".controles button").element);

    wrapper.unmount();
  });

  it("se puede descartar sin reiniciar y devuelve el foco al tablero", async () => {
    const wrapper = await montar(estadoCon(4));

    await wrapper.get(".celebracion .boton:not(.boton-primario)").trigger("click");
    await asentar(wrapper);

    expect(wrapper.find("section.celebracion").exists()).toBe(false);
    expect(vm(wrapper).estado.encontradas).toHaveLength(4);
    expect(document.activeElement).toBe(wrapper.get("svg.tablero").element);

    wrapper.unmount();
  });
});

describe("tooltips e iconos (RF-87, RF-88)", () => {
  it("cada control de icono describe su acción con un tooltip asociado", async () => {
    const wrapper = await montar();

    const apariencia = wrapper.get("button[aria-label]");
    expect(apariencia.attributes("aria-describedby")).toBe("tooltip-tema");
    expect(wrapper.get("#tooltip-tema").attributes("role")).toBe("tooltip");
    expect(wrapper.get("#tooltip-tema").text()).toContain("apariencia");

    const nueva = wrapper.get(".controles button");
    expect(nueva.attributes("aria-describedby")).toBe("tooltip-nueva");
    expect(wrapper.get("#tooltip-nueva").attributes("role")).toBe("tooltip");
    expect(wrapper.get("#tooltip-nueva").text()).toContain("partida nueva");

    // Se muestran en hover y en foco (CSS), no solo al pasar el ratón.
    expect(appVue).toMatch(/\.control:hover\s+\.tooltip/);
    expect(appVue).toMatch(/\.control:focus-within\s+\.tooltip/);

    wrapper.unmount();
  });

  it("los iconos son SVG en línea, decorativos y con currentColor", async () => {
    const wrapper = await montar();
    const iconos = wrapper.findAll("svg.icono");
    expect(iconos.length).toBeGreaterThanOrEqual(2);

    for (const icono of iconos) {
      expect(icono.attributes("aria-hidden")).toBe("true");
      expect(icono.attributes("viewBox")).toBe("0 0 24 24");
      expect(icono.attributes("stroke")).toBe("currentColor");
      expect(icono.findAll("path, circle").length).toBeGreaterThan(0);
    }

    wrapper.unmount();
  });
});

describe("layout de escritorio y móvil (RF-85, RF-86)", () => {
  it("compone cabecera, título de categoría, tablero, controles y panel lateral", async () => {
    const wrapper = await montar();

    expect(wrapper.find("header.cabecera").exists()).toBe(true);
    expect(wrapper.get("h2#categoria-titulo").text()).toBe("Animales");
    expect(wrapper.get(".titulo-categoria p").text()).toContain("6 palabras");
    expect(wrapper.find(".juego").element.firstElementChild?.className).toContain("zona-tablero");
    expect(wrapper.find("aside.panel").exists()).toBe(true);
    expect(wrapper.find(".controles button").exists()).toBe(true);

    wrapper.unmount();
  });

  it("las reglas CSS evitan desbordamiento horizontal a 320 px (jsdom no mide layout)", () => {
    // Columnas que pueden encogerse y tablero fluido.
    expect(appVue).toMatch(/grid-template-columns:\s*minmax\(0,\s*1fr\)/);
    expect(appVue).toMatch(/\.tablero \{[\s\S]*?width: 100%/);
    expect(appVue).toContain("min-width: 0");
    // Un único punto de cambio: una columna por debajo de 54rem, lateral encima.
    expect(appVue).toMatch(/@media \(min-width: 54rem\)/);
    // Sin anchos fijos mayores que el viewport ni recorte como parche.
    for (const coincidencia of appVue.matchAll(/width:\s*(\d+)px/g)) {
      expect(Number(coincidencia[1])).toBeLessThanOrEqual(320);
    }
    expect(appVue).not.toContain("overflow-x: hidden");
    expect(temaCss).toContain("box-sizing: border-box");
  });
});

describe("movimiento y reduced-motion (RF-88)", () => {
  it("tema.css declara la red de seguridad de movimiento reducido", () => {
    const desdeReducido = temaCss.slice(temaCss.lastIndexOf("@media (prefers-reduced-motion: reduce)"));
    expect(desdeReducido).toMatch(/--lexi-duracion-micro:\s*0\.01ms/);
    expect(desdeReducido).toMatch(/--lexi-duracion-entrada:\s*0\.01ms/);
  });

  it("las transiciones de estado duran entre 120 y 200 ms con token", () => {
    const duracion = temaCss.match(/--lexi-duracion-micro:\s*(\d+)ms/);
    expect(duracion).not.toBeNull();
    const milisegundos = Number(duracion?.[1]);
    expect(milisegundos).toBeGreaterThanOrEqual(120);
    expect(milisegundos).toBeLessThanOrEqual(200);
    expect(appVue).toMatch(/\.celda \{[\s\S]*?transition: fill var\(--lexi-duracion-micro\)/);
  });

  it("App.vue da una alternativa estática a celdas, progreso y celebración", () => {
    const desdeReducido = appVue.slice(appVue.lastIndexOf("@media (prefers-reduced-motion: reduce)"));
    expect(desdeReducido).toContain("transition: none");
    expect(desdeReducido).toContain("animation: none");
  });
});
