// @vitest-environment jsdom
/**
 * Interacción del tablero (RF-19 a RF-27, RF-30 a RF-32, RF-34): eventos de
 * puntero y teclado sobre el SVG montado, con geometría simulada.
 */

import type { VueWrapper } from "@vue/test-utils";
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import type { EstadoPartida } from "../dominio/partida.ts";
import { crearEstadoPartida } from "../dominio/partida.ts";
import type { Colocacion, Coordenada, Direccion, Partida } from "../motor/tipos.ts";
import App from "./App.vue";
import { celdaDePunto } from "./coordenadas.ts";

type Vm = { estado: EstadoPartida };

function vm(wrapper: VueWrapper): Vm {
  return wrapper.vm as unknown as Vm;
}

// Tablero 10×10 con letras de relleno: las palabras solo aportan geometría.
const FILAS = 10;
const COLUMNAS = 10;
const INICIO = { fila: 5, columna: 5 };
const LARGO = 4;

const DIRECCIONES: ReadonlyArray<readonly [Direccion, number, number]> = [
  ["N", -1, 0],
  ["NE", -1, 1],
  ["E", 0, 1],
  ["SE", 1, 1],
  ["S", 1, 0],
  ["SO", 1, -1],
  ["O", 0, -1],
  ["NO", -1, -1],
];

function colocacion([direccion, pasoFila, pasoColumna]: readonly [Direccion, number, number]): Colocacion {
  const celdas = Array.from({ length: LARGO }, (_, indice) => ({
    fila: INICIO.fila + pasoFila * indice,
    columna: INICIO.columna + pasoColumna * indice,
  }));
  return {
    textoMostrado: `PALABRA ${direccion}`,
    textoNormalizado: `PALABRA${direccion}`,
    inicio: celdas[0] ?? INICIO,
    fin: celdas[LARGO - 1] ?? INICIO,
    direccion,
    celdas,
  };
}

function estadoDeOchoDirecciones(): EstadoPartida {
  const objetivos = DIRECCIONES.map(colocacion);
  const celdas = Array.from({ length: FILAS }, () => Array.from({ length: COLUMNAS }, () => "A"));
  const partida: Partida = {
    tablero: { filas: FILAS, columnas: COLUMNAS, celdas, colocaciones: [...objetivos] },
    objetivos,
    semilla: 0,
    versionGenerador: "prueba",
    intentos: 1,
  };
  return crearEstadoPartida(partida);
}

// SVG de 400×300 con viewBox 10×10: escala 30 y centrado horizontal (150, 50).
const CAJA = { left: 100, top: 50, width: 400, height: 300 };
const ESCALA = 30;
const ORIGEN = { x: 150, y: 50 };

function puntoDe(celda: Coordenada): { clientX: number; clientY: number } {
  return {
    clientX: ORIGEN.x + (celda.columna + 0.5) * ESCALA,
    clientY: ORIGEN.y + (celda.fila + 0.5) * ESCALA,
  };
}

function enviar(
  svg: SVGSVGElement,
  tipo: string,
  punto: { clientX: number; clientY: number },
  pointerId = 7,
): PointerEvent {
  const evento = new PointerEvent(tipo, {
    bubbles: true,
    cancelable: true,
    button: 0,
    buttons: tipo === "pointerup" || tipo === "pointercancel" ? 0 : 1,
    clientX: punto.clientX,
    clientY: punto.clientY,
    pointerId,
  });
  svg.dispatchEvent(evento);
  return evento;
}

function tecla(svg: SVGSVGElement, key: string): KeyboardEvent {
  const evento = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
  svg.dispatchEvent(evento);
  return evento;
}

async function montar(estado: EstadoPartida = estadoDeOchoDirecciones()) {
  const wrapper = mount(App);
  vm(wrapper).estado = estado;
  await wrapper.vm.$nextTick();

  const svg = wrapper.get("svg.tablero").element as SVGSVGElement;
  svg.getBoundingClientRect = () =>
    ({
      ...CAJA,
      right: CAJA.left + CAJA.width,
      bottom: CAJA.top + CAJA.height,
      x: CAJA.left,
      y: CAJA.top,
      toJSON: () => ({}),
    }) as DOMRect;
  return { wrapper, svg };
}

function arrastrar(svg: SVGSVGElement, desde: Coordenada, hasta: Coordenada) {
  enviar(svg, "pointerdown", puntoDe(desde));
  enviar(svg, "pointermove", puntoDe(hasta));
  enviar(svg, "pointerup", puntoDe(hasta));
}

function tocar(svg: SVGSVGElement, celda: Coordenada) {
  enviar(svg, "pointerdown", puntoDe(celda));
  enviar(svg, "pointerup", puntoDe(celda));
}

/** Vue aplica el DOM en el siguiente tick: sin esto las clases leídas van un paso por detrás. */
function asentar(wrapper: VueWrapper): Promise<unknown> {
  return wrapper.vm.$nextTick();
}

describe("conversión pantalla a rejilla (C-08, RF-22)", () => {
  it("convierte con la escala y el centrado del viewBox", () => {
    expect(celdaDePunto(CAJA, FILAS, COLUMNAS, ORIGEN.x + 0.5 * ESCALA, ORIGEN.y + 0.5 * ESCALA)).toEqual({
      fila: 0,
      columna: 0,
    });
    expect(celdaDePunto(CAJA, FILAS, COLUMNAS, ORIGEN.x + 3 * ESCALA, ORIGEN.y + 2 * ESCALA)).toEqual({
      fila: 2,
      columna: 3,
    });
    // Zona de relleno del viewBox (letterboxing) y fuera de la caja.
    expect(celdaDePunto(CAJA, FILAS, COLUMNAS, CAJA.left + 10, ORIGEN.y + 10)).toBeNull();
    expect(celdaDePunto(CAJA, FILAS, COLUMNAS, ORIGEN.x, ORIGEN.y - 1)).toBeNull();
  });

  it("la celda pulsada coincide con la letra pulsada", async () => {
    const { wrapper, svg } = await montar();
    enviar(svg, "pointerdown", puntoDe({ fila: 2, columna: 3 }));

    expect(vm(wrapper).estado.provisional).toEqual([{ fila: 2, columna: 3 }]);
  });
});

describe("arrastre (RF-19, RF-20, RF-23, RF-25, RF-27)", () => {
  for (const direccion of DIRECCIONES) {
    const objetivo = colocacion(direccion);
    it(`encuentra la palabra en dirección ${direccion[0]} y en sentido inverso`, async () => {
      const ida = await montar();
      arrastrar(ida.svg, objetivo.inicio, objetivo.fin);
      await asentar(ida.wrapper);
      expect(vm(ida.wrapper).estado.encontradas).toEqual([objetivo]);
      expect(ida.wrapper.findAll("text.encontrada")).toHaveLength(LARGO);

      const vuelta = await montar();
      arrastrar(vuelta.svg, objetivo.fin, objetivo.inicio);
      await asentar(vuelta.wrapper);
      expect(vm(vuelta.wrapper).estado.encontradas).toEqual([objetivo]);
      expect(vuelta.wrapper.findAll("text.encontrada")).toHaveLength(LARGO);
    });
  }

  it("previsualiza la trayectoria y la retira al soltar", async () => {
    const { wrapper, svg } = await montar();

    enviar(svg, "pointerdown", puntoDe(INICIO));
    enviar(svg, "pointermove", puntoDe({ fila: 4, columna: 5 }));
    await asentar(wrapper);
    expect(wrapper.findAll("text.provisional")).toHaveLength(2);

    enviar(svg, "pointerup", puntoDe({ fila: 4, columna: 5 }));
    await asentar(wrapper);
    expect(wrapper.findAll("text.provisional")).toHaveLength(0);
    expect(vm(wrapper).estado.encontradas).toHaveLength(0);

    // Sin coincidencia también desaparece la provisional.
    enviar(svg, "pointerdown", puntoDe(INICIO));
    enviar(svg, "pointermove", puntoDe({ fila: 5, columna: 3 }));
    enviar(svg, "pointerup", puntoDe({ fila: 5, columna: 3 }));
    await asentar(wrapper);
    expect(wrapper.findAll("text.provisional")).toHaveLength(0);
    expect(vm(wrapper).estado.encontradas).toHaveLength(0);
  });

  it("no extiende la selección fuera de las ocho direcciones (RF-26)", async () => {
    const { wrapper, svg } = await montar();
    enviar(svg, "pointerdown", puntoDe(INICIO));

    enviar(svg, "pointermove", puntoDe({ fila: 7, columna: 6 }));
    expect(vm(wrapper).estado.provisional).toEqual([INICIO]);

    enviar(svg, "pointermove", { clientX: CAJA.left - 10, clientY: CAJA.top - 10 });
    expect(vm(wrapper).estado.provisional).toEqual([INICIO]);

    enviar(svg, "pointermove", puntoDe({ fila: 4, columna: 5 }));
    expect(vm(wrapper).estado.provisional).toHaveLength(2);

    // Una salida de dirección conserva el último tramo válido.
    enviar(svg, "pointermove", puntoDe({ fila: 3, columna: 5 }));
    expect(vm(wrapper).estado.provisional).toHaveLength(3);
    enviar(svg, "pointermove", puntoDe({ fila: 6, columna: 7 }));
    expect(vm(wrapper).estado.provisional).toHaveLength(3);
  });

  it("sigue el recorrido en vivo y encoge al retroceder", async () => {
    const { wrapper, svg } = await montar();
    enviar(svg, "pointerdown", puntoDe(INICIO));
    enviar(svg, "pointermove", puntoDe({ fila: 4, columna: 5 }));
    enviar(svg, "pointermove", puntoDe({ fila: 3, columna: 5 }));
    enviar(svg, "pointermove", puntoDe({ fila: 2, columna: 5 }));
    await asentar(wrapper);
    expect(wrapper.findAll("text.provisional")).toHaveLength(4);

    enviar(svg, "pointermove", puntoDe({ fila: 3, columna: 5 }));
    await asentar(wrapper);
    expect(wrapper.findAll("text.provisional")).toHaveLength(3);

    enviar(svg, "pointermove", puntoDe({ fila: 2, columna: 5 }));
    enviar(svg, "pointerup", puntoDe({ fila: 2, columna: 5 }));
    await asentar(wrapper);
    expect(vm(wrapper).estado.encontradas).toEqual([objetivoConDireccion("N")]);
  });

  it("cancela la provisional con pointercancel y sin palabra fantasma (RF-31)", async () => {
    const { wrapper, svg } = await montar();
    enviar(svg, "pointerdown", puntoDe(INICIO));
    enviar(svg, "pointermove", puntoDe({ fila: 4, columna: 5 }));
    enviar(svg, "pointercancel", puntoDe({ fila: 4, columna: 5 }));

    expect(vm(wrapper).estado.provisional).toEqual([]);
    expect(vm(wrapper).estado.encontradas).toHaveLength(0);

    // La pérdida de captura cancela igual.
    enviar(svg, "pointerdown", puntoDe(INICIO));
    enviar(svg, "pointermove", puntoDe({ fila: 4, columna: 5 }));
    enviar(svg, "lostpointercapture", puntoDe(INICIO));
    expect(vm(wrapper).estado.provisional).toEqual([]);
    expect(vm(wrapper).estado.encontradas).toHaveLength(0);

    // El tablero sigue operativo tras cancelar.
    arrastrar(svg, objetivoConDireccion("N").inicio, objetivoConDireccion("N").fin);
    expect(vm(wrapper).estado.encontradas).toHaveLength(1);
  });

  it("captura y libera el puntero en el arrastre (RF-31)", async () => {
    const { svg } = await montar();
    const llamadas: string[] = [];
    svg.setPointerCapture = (pointerId: number) => {
      llamadas.push(`captura ${pointerId}`);
    };
    svg.releasePointerCapture = (pointerId: number) => {
      llamadas.push(`libera ${pointerId}`);
    };

    arrastrar(svg, INICIO, { fila: 4, columna: 5 });
    expect(llamadas).toEqual(["captura 7", "libera 7"]);
  });

  it("no desplaza la página durante el arrastre y sí fuera de él (RF-32)", async () => {
    const { svg } = await montar();
    expect(svg.getAttribute("style")).toContain("touch-action: none");

    const suelto = enviar(svg, "pointermove", puntoDe(INICIO));
    expect(suelto.defaultPrevented).toBe(false);

    enviar(svg, "pointerdown", puntoDe(INICIO));
    const arrastrando = enviar(svg, "pointermove", puntoDe({ fila: 4, columna: 5 }));
    expect(arrastrando.defaultPrevented).toBe(true);
  });

  it("el tablero sigue sin canvas, imágenes ni tablas (RF-18)", async () => {
    const { wrapper, svg } = await montar();
    arrastrar(svg, INICIO, { fila: 2, columna: 5 });
    expect(wrapper.find("canvas").exists()).toBe(false);
    expect(wrapper.find("img").exists()).toBe(false);
    expect(wrapper.find("table").exists()).toBe(false);
  });
});

function objetivoConDireccion(direccion: Direccion): Colocacion {
  const entrada = DIRECCIONES.find(([nombre]) => nombre === direccion);
  if (!entrada) throw new Error(`Dirección desconocida: ${direccion}`);
  return colocacion(entrada);
}

describe("inicio y fin por toques (RF-24)", () => {
  it("dos toques alineados equivalen al arrastre", async () => {
    const { wrapper, svg } = await montar();
    const objetivo = objetivoConDireccion("SE");

    tocar(svg, objetivo.inicio);
    expect(vm(wrapper).estado.provisional).toEqual([objetivo.inicio]);

    tocar(svg, objetivo.fin);
    await asentar(wrapper);
    expect(vm(wrapper).estado.encontradas).toEqual([objetivo]);
    expect(wrapper.findAll("text.encontrada")).toHaveLength(LARGO);
  });

  it("el segundo toque sobre la misma celda cancela el inicio", async () => {
    const { wrapper, svg } = await montar();
    tocar(svg, INICIO);
    tocar(svg, INICIO);

    expect(vm(wrapper).estado.provisional).toEqual([]);
    expect(vm(wrapper).estado.encontradas).toHaveLength(0);
  });

  it("un segundo toque no alineado mueve el inicio", async () => {
    const { wrapper, svg } = await montar();
    tocar(svg, INICIO);
    tocar(svg, { fila: 7, columna: 6 });

    expect(vm(wrapper).estado.provisional).toEqual([{ fila: 7, columna: 6 }]);
    expect(vm(wrapper).estado.encontradas).toHaveLength(0);
  });
});

describe("teclado (RF-21)", () => {
  it("recorre con flechas y completa una palabra con Enter y Espacio", async () => {
    const { wrapper, svg } = await montar();
    const objetivo = objetivoConDireccion("E");

    for (let paso = 0; paso < INICIO.fila; paso += 1) tecla(svg, "ArrowDown");
    for (let paso = 0; paso < INICIO.columna; paso += 1) tecla(svg, "ArrowRight");
    await asentar(wrapper);
    expect(svg.getAttribute("aria-activedescendant")).toBe("celda-5-5");

    const inicio = tecla(svg, "Enter");
    expect(inicio.defaultPrevented).toBe(true);
    expect(vm(wrapper).estado.provisional).toEqual([objetivo.inicio]);

    tecla(svg, "ArrowRight");
    expect(vm(wrapper).estado.provisional).toHaveLength(2);

    for (let paso = 0; paso < LARGO - 2; paso += 1) tecla(svg, "ArrowRight");
    tecla(svg, " ");
    await asentar(wrapper);
    expect(vm(wrapper).estado.encontradas).toEqual([objetivo]);
    expect(wrapper.findAll("text.encontrada")).toHaveLength(LARGO);
  });

  it("el cursor no sale del tablero", async () => {
    const { svg } = await montar();
    tecla(svg, "ArrowUp");
    tecla(svg, "ArrowLeft");
    expect(svg.getAttribute("aria-activedescendant")).toBe("celda-0-0");
  });
});

describe("representación derivada del estado (RF-34)", () => {
  it("mutar el SVG no altera el estado y reconstruir desde el estado representa lo mismo", async () => {
    const estado = estadoDeOchoDirecciones();
    const original = await montar(estado);
    const html = original.wrapper.html();

    original.svg.setAttribute("viewBox", "9 9 9 9");
    original.wrapper.get("text").element.textContent = "Z";
    expect(vm(original.wrapper).estado.encontradas).toEqual([]);
    expect(vm(original.wrapper).estado.provisional).toEqual([]);
    expect(estado.partida.tablero.celdas[0]?.[0]).toBe("A");
    original.wrapper.unmount();

    const reconstruida = await montar(estado);
    expect(reconstruida.wrapper.html()).toBe(html);
  });
});
