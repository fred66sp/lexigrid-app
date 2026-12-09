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

type Vm = { estado: EstadoPartida; descartada: boolean; pausar(): void };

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

describe("D-03 tooltips sin recorte", () => {
  it("limita el ancho, se ancla centrado y no usa right:0", () => {
    const inicio = appVue.indexOf(".tooltip {");
    expect(inicio).toBeGreaterThan(-1);
    const bloque = appVue.slice(inicio, appVue.indexOf("}", inicio) + 1);
    expect(bloque).toMatch(/left: 50%/);
    expect(bloque).toMatch(/max-width: min\(17\.5rem, calc\(100vw - 1\.5rem\)\)/);
    expect(bloque).not.toMatch(/right:\s*0(?:[;}\s])/);
    expect(bloque).not.toContain("overflow: hidden");
    // En pantallas estrechas pasa a pieza fija con márgenes laterales.
    expect(appVue).toMatch(/@media \(max-width: 30rem\)[\s\S]*?\.tooltip \{[\s\S]*?position: fixed/);
  });

  it("ordena las superficies para que un tooltip visible no quede enterrado", () => {
    const zIndexDe = (marca: string): number => {
      const inicio = appVue.indexOf(marca);
      expect(inicio).toBeGreaterThan(-1);
      const bloque = appVue.slice(inicio, appVue.indexOf("}", inicio));
      return Number(/z-index:\s*(\d+)/.exec(bloque)?.[1] ?? 0);
    };
    // Cabecera por encima de la banda; el tooltip de cualquiera de las dos, por
    // encima del tablero. Los paneles, por encima del tablero y de sus vecinos.
    expect(zIndexDe(".barra-global {")).toBeGreaterThan(zIndexDe(".banda-partida {"));
    expect(zIndexDe(".banda-partida {")).toBeGreaterThan(zIndexDe(".tarjeta-tablero {"));
    expect(zIndexDe(".panel {")).toBeGreaterThan(zIndexDe(".tarjeta-tablero {"));
    expect(zIndexDe(".panel {")).toBeGreaterThan(zIndexDe(".panel-ayudas {"));
    expect(appVue).toMatch(/\.tooltip \{[\s\S]*?z-index: 20/);
  });
});

describe("layout de escritorio y móvil (RF-85, RF-86)", () => {
  it("compone cabecera, título de categoría, tablero, controles y panel lateral", async () => {
    const wrapper = await montar();

    expect(wrapper.find("header.cabecera").exists()).toBe(true);
    expect(wrapper.get("h2#categoria-titulo").text()).toBe("Animales");
    expect(wrapper.get(".titulo-categoria p").text()).toContain("6 palabras");
    expect(wrapper.find(".juego").element.firstElementChild?.className).toContain("zona-tablero");
    expect(wrapper.find(".juego").element.lastElementChild?.className).toContain("panel-lateral");
    expect(wrapper.find("aside.panel-lateral").exists()).toBe(true);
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

describe("fidelidad de la maqueta aprobada (tk-12)", () => {
  it("la cabecera agrupa la marca, el clúster de controles, el chip y la acción primaria", async () => {
    const wrapper = await montar();
    expect(wrapper.get("header.cabecera h1").text()).toBe("LEXIGRID");
    expect(wrapper.findAll(".acciones-cabecera .control")).toHaveLength(3);
    expect(wrapper.get(".chip-modo").text()).toContain("Clásico");
    expect(wrapper.get(".controles .boton-primario").text()).toContain("Nueva partida");
    wrapper.unmount();
  });

  it("la columna derecha apila palabras, ayudas, acciones y exportación", async () => {
    const wrapper = await montar();
    const aside = wrapper.get("aside.panel-lateral");

    // La zona del tablero ya solo aloja la tarjeta del tablero.
    const zona = wrapper.get(".zona-tablero");
    expect(zona.find(".tarjeta-tablero").exists()).toBe(true);
    expect(zona.find(".panel-ayudas").exists()).toBe(false);
    expect(zona.find(".controles-gestion").exists()).toBe(false);
    expect(zona.find(".controles-exportacion").exists()).toBe(false);

    // En el aside, el orden del DOM es el de lectura.
    const secciones = Array.from(aside.element.children).map((hijo) => hijo.className);
    expect(secciones[0]).toContain("panel");
    expect(secciones.join(" ")).toMatch(/panel-ayudas[\s\S]*controles-gestion[\s\S]*controles-exportacion/);
    expect(aside.get(".panel #palabras-titulo").text()).toBe("Palabras");
    expect(aside.get(".controles-exportacion legend").text()).toBe("Exportar e imprimir");

    // Una sola «Nueva partida», primaria y en la cabecera.
    expect(wrapper.findAll("button").filter((boton) => boton.text() === "Nueva partida")).toHaveLength(1);
    expect(wrapper.get(".controles .boton-primario").text()).toContain("Nueva partida");
    wrapper.unmount();
  });

  it("el panel separa encontradas con patrón de +100 y pendientes con longitud", async () => {
    const wrapper = await montar(estadoCon(2));
    const encontradas = wrapper.findAll(".objetivos-encontradas li.objetivo");
    expect(encontradas).toHaveLength(2);
    expect(wrapper.findAll(".objetivos-encontradas .patron-svg")).toHaveLength(2);
    expect(encontradas[0]?.get(".objetivo-meta").text()).toContain("100");
    expect(encontradas[0]?.text()).not.toMatch(/\d+:\d{2}/);

    const pendientes = wrapper.findAll(".objetivos-pendientes li.objetivo");
    expect(pendientes).toHaveLength(2);
    for (const pendiente of pendientes) {
      const texto = pendiente.get(".objetivo-texto").text();
      expect(pendiente.get(".objetivo-longitud").text()).toBe(String(texto.length));
    }
    wrapper.unmount();
  });

  it("las ayudas muestran contador, coste por fila y nota de pista activa", async () => {
    const wrapper = await montar();
    expect(wrapper.get(".ayudas-contador").text()).toMatch(/usada/);
    const costes = wrapper.findAll(".ayuda-coste").map((coste) => coste.text());
    expect(costes).toEqual(["−25 pts", "−50 pts", "−100 pts"]);
    expect(wrapper.find(".ayuda-pista-activa").exists()).toBe(false);

    (vm(wrapper) as unknown as { pistaCelda: { fila: number; columna: number } }).pistaCelda = {
      fila: 0,
      columna: 0,
    };
    await asentar(wrapper);
    expect(wrapper.get(".ayuda-pista-activa").text()).toContain("Pista activa");
    wrapper.unmount();
  });

  it("el velo de pausa cubre el tablero sin ocultarlo al lector", async () => {
    const wrapper = await montar();
    expect(wrapper.find(".velo-pausa").exists()).toBe(false);

    vm(wrapper).pausar();
    await asentar(wrapper);
    const velo = wrapper.get(".velo-pausa");
    expect(velo.attributes("aria-hidden")).toBe("true");
    expect(wrapper.get("svg.tablero").attributes("aria-hidden")).toBeUndefined();
    wrapper.unmount();
  });
});

describe("rediseño de cabecera y ayudas (ronda 3)", () => {
  it("la cabecera retira el menú y agrupa tres controles de instrumento", async () => {
    const wrapper = await montar();
    expect(wrapper.find("nav.nav-cabecera").exists()).toBe(false);
    expect(wrapper.findAll(".acciones-cabecera .control")).toHaveLength(3);
    expect(appVue).toMatch(/\.acciones-cabecera \.control \+ \.control \{[^}]*border-left: 1px solid/);
    wrapper.unmount();
  });

  it("las ayudas son tres filas con icono, coste a la derecha y pista primaria", async () => {
    const base = crearPartidaInicial();
    const estado: EstadoPartida = {
      ...base,
      ayudas: { ...base.ayudas, pistasDisponibles: 2 },
    };
    const wrapper = await montar(estado);
    const filas = wrapper.findAll(".ayuda-boton");
    expect(filas).toHaveLength(3);
    for (const fila of filas) expect(fila.find("svg.icono").exists()).toBe(true);
    expect(filas[0]?.classes()).toContain("ayuda-primaria");
    expect(filas.map((fila) => fila.get(".ayuda-coste").text())).toEqual(["−25 pts", "−50 pts", "−100 pts"]);
    wrapper.unmount();
  });
});

describe("progresión y configuración rediseñadas (ronda 3)", () => {
  it("Progresión compone tarjetas de dato, historial y logros", async () => {
    const wrapper = await montar();
    await wrapper.get('button[aria-label="Progresión"]').trigger("click");
    await asentar(wrapper);

    expect(wrapper.findAll(".estadisticas > div").length).toBeGreaterThanOrEqual(9);
    expect(wrapper.findAll(".logros li")).toHaveLength(4);
    expect(wrapper.findAll(".logro-emblema")).toHaveLength(4);
    expect(wrapper.get("#historial-titulo").text()).toBe("Historial");
    expect(wrapper.get(".progresion-historial .estado-vacio").text()).toBe(
      "Todavía no hay partidas registradas.",
    );
    wrapper.unmount();
  });

  it("Configuración compone tarjetas, modo seleccionable y brújula de direcciones", async () => {
    const wrapper = await montar();
    await wrapper.get('button[aria-label="Configurar partida"]').trigger("click");
    await asentar(wrapper);

    expect(wrapper.find("form.configuracion-panel").exists()).toBe(true);
    expect(wrapper.findAll(".opciones-modo .opcion-tarjeta")).toHaveLength(3);
    expect(wrapper.findAll(".direcciones .opcion")).toHaveLength(8);
    expect(wrapper.findAll(".grupo-preferencias .campos > label")).toHaveLength(3);
    wrapper.unmount();
  });
});
