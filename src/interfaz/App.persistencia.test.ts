// @vitest-environment jsdom
/**
 * Integración de gestión, persistencia, ayudas, tiempo y progresión en la
 * vista (RF-38, RF-50 a RF-70, RF-77 a RF-79). jsdom no expone localStorage en
 * esta versión: cada prueba instala un almacén con la misma superficie.
 */
import type { VueWrapper } from "@vue/test-utils";
import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Diccionario } from "../diccionarios/index.ts";
import { obtenerDiccionario } from "../diccionarios/index.ts";
import { configuracionDesafioDiario } from "../dificultad/desafio.ts";
import type { EstadoPartida } from "../dominio/partida.ts";
import { crearEstadoPartida } from "../dominio/partida.ts";
import type { Colocacion } from "../motor/index.ts";
import { generar } from "../motor/index.ts";
import { cargarInstantanea } from "../persistencia/instantanea.ts";
import { cargarPreferencias, guardarPreferencias } from "../persistencia/preferencias.ts";
import { CLAVES } from "../persistencia/registro.ts";
import { cargarHistorial, cargarLogros, crearRegistro, guardarHistorial } from "../progresion/index.ts";
import App from "./App.vue";
import { crearAlmacenLocal } from "./almacen-local.ts";
import { crearPartidaInicial } from "./partida-inicial.ts";

interface Vm {
  estado: EstadoPartida;
  transcurridoMs: number;
  sonidoActivo: boolean;
  idioma: string;
  tema: string | null;
  modo: string;
  nivel: string;
  categoriaId: string;
  opciones: { filas: number; columnas: number; palabras: number };
  pausar(): void;
  reanudar(): void;
  revelar(): void;
  aplicarSolucion(): void;
  detenerTemporizador(): void;
  iniciarTemporizador(): void;
  estadisticas: {
    partidas: number;
    mejorPuntuacion: { valor: number } | null;
    ayudas: { pistas: number; reveladas: number; soluciones: number };
  };
  logrosDesbloqueados: readonly string[];
}

function vm(wrapper: VueWrapper): Vm {
  return wrapper.vm as unknown as Vm;
}

function crearFisico(): Storage {
  const datos = new Map<string, string>();
  return {
    get length() {
      return datos.size;
    },
    clear: () => datos.clear(),
    getItem: (clave: string) => datos.get(clave) ?? null,
    key: (indice: number) => [...datos.keys()][indice] ?? null,
    removeItem: (clave: string) => {
      datos.delete(clave);
    },
    setItem: (clave: string, valor: string) => {
      datos.set(clave, valor);
    },
  } as unknown as Storage;
}

let fisico: Storage;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-08T10:00:00.000Z"));
  fisico = crearFisico();
  Object.defineProperty(window, "localStorage", { configurable: true, value: fisico });
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = "";
  delete document.documentElement.dataset.theme;
});

function montar(): VueWrapper {
  return mount(App, { attachTo: document.body });
}

async function asentar(wrapper: VueWrapper): Promise<void> {
  await wrapper.vm.$nextTick();
  await wrapper.vm.$nextTick();
}

function tecla(svg: SVGSVGElement, key: string): void {
  svg.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
}

/** Selecciona una colocación real con el teclado, sin geometría de puntero. */
async function seleccionar(wrapper: VueWrapper, colocacion: Colocacion): Promise<void> {
  const svg = wrapper.get("svg.tablero").element as SVGSVGElement;
  for (let fila = 0; fila < colocacion.inicio.fila; fila += 1) tecla(svg, "ArrowDown");
  for (let columna = 0; columna < colocacion.inicio.columna; columna += 1) tecla(svg, "ArrowRight");
  tecla(svg, "Enter");

  const pasoFila = Math.sign(colocacion.fin.fila - colocacion.inicio.fila);
  const pasoColumna = Math.sign(colocacion.fin.columna - colocacion.inicio.columna);
  const teclaPaso =
    pasoFila < 0 ? "ArrowUp" : pasoFila > 0 ? "ArrowDown" : pasoColumna < 0 ? "ArrowLeft" : "ArrowRight";
  for (let paso = 1; paso < colocacion.celdas.length; paso += 1) tecla(svg, teclaPaso);
  tecla(svg, " ");
  await asentar(wrapper);
}

function almacen(): NonNullable<ReturnType<typeof crearAlmacenLocal>> {
  const puerto = crearAlmacenLocal();
  if (!puerto) throw new Error("El almacén de prueba no está disponible");
  return puerto;
}

function registroDePrueba() {
  return crearRegistro({
    estado: crearPartidaInicial(),
    categoria: "animales",
    nivel: "normal",
    idioma: "es",
    resultado: "completada",
    transcurridoMs: 30_000,
    fecha: "2026-12-01T10:00:00.000Z",
  });
}

describe("restauración exacta tras recargar (RF-53, RF-54, C-06)", () => {
  it("recupera tablero, encontradas, ayudas, intentos, ciclo y tiempo", async () => {
    const primero = montar();
    const inicial = vm(primero).estado;
    const primera = inicial.objetivos[0];
    if (!primera) throw new Error("La partida no tiene objetivos");

    await seleccionar(primero, primera);
    vm(primero).revelar();
    await asentar(primero);
    vi.advanceTimersByTime(2500);
    await asentar(primero);
    await primero.get('button[aria-label="Pausar"]').trigger("click");
    await asentar(primero);

    const antes = {
      celdas: JSON.stringify(vm(primero).estado.partida.tablero.celdas),
      encontradas: vm(primero).estado.encontradas.map((colocacion) => colocacion.textoNormalizado),
      ayudas: vm(primero).estado.ayudas,
      intentos: vm(primero).estado.intentos,
      transcurrido: vm(primero).transcurridoMs,
    };
    expect(vm(primero).estado.ciclo).toBe("pausada");
    expect(antes.transcurrido).toBe(2500);
    primero.unmount();

    const segundo = montar();
    await asentar(segundo);
    expect(JSON.stringify(vm(segundo).estado.partida.tablero.celdas)).toBe(antes.celdas);
    expect(vm(segundo).estado.encontradas.map((colocacion) => colocacion.textoNormalizado)).toEqual(
      antes.encontradas,
    );
    expect(vm(segundo).estado.ayudas).toEqual(antes.ayudas);
    expect(vm(segundo).estado.intentos).toEqual(antes.intentos);
    expect(vm(segundo).estado.ciclo).toBe("pausada");
    expect(vm(segundo).transcurridoMs).toBe(2500);
    expect(segundo.find(".estado-pausa").exists()).toBe(true);
    expect(segundo.findAll("text.encontrada").length).toBeGreaterThan(0);

    segundo.unmount();
  });

  it("restaura modo, nivel, idioma, categoría y dimensiones configuradas", async () => {
    const primero = montar();
    await primero.get('button[aria-label="Configurar partida"]').trigger("click");
    await asentar(primero);
    await primero.findAll('input[type="radio"]')[2]?.setValue(true);
    await primero.findAll("select")[0]?.setValue("facil");
    await primero.get("form.configuracion-panel").trigger("submit");
    await asentar(primero);

    const antes = {
      modo: vm(primero).modo,
      nivel: vm(primero).nivel,
      idioma: vm(primero).idioma,
      opciones: vm(primero).opciones,
    };
    expect(antes.modo).toBe("relajado");
    expect(antes.nivel).toBe("facil");
    expect(primero.find(".temporizador").exists()).toBe(false);
    await primero.get('button[aria-label="Pausar"]').trigger("click");
    await asentar(primero);
    primero.unmount();

    const segundo = montar();
    await asentar(segundo);
    expect(vm(segundo).modo).toBe(antes.modo);
    expect(vm(segundo).nivel).toBe(antes.nivel);
    expect(vm(segundo).idioma).toBe(antes.idioma);
    expect(vm(segundo).categoriaId).toBe("animales");
    expect(vm(segundo).opciones).toEqual(antes.opciones);
    expect(vm(segundo).estado.ciclo).toBe("pausada");
    expect(vm(segundo).estado.modo).toBe("relajado");
    segundo.unmount();
  });

  it("la instantánea guardada es válida y no guarda el tablero completo", async () => {
    const wrapper = montar();
    const leida = cargarInstantanea(almacen());
    expect(leida.ok).toBe(true);
    if (leida.ok) {
      expect(leida.valor.estado.encontradas).toEqual([]);
      expect(leida.valor.configuracion.semilla).toBe(1);
    }
    const crudo = fisico.getItem(CLAVES.instantanea) ?? "";
    expect(crudo).not.toContain("celdas");
    wrapper.unmount();
  });
});

describe("recuperación segura ante datos corruptos o incompatibles (RF-57)", () => {
  it("descarta solo el registro dañado, informa y conserva preferencias e historial", async () => {
    const puerto = almacen();
    guardarPreferencias(puerto, { apariencia: "dark", sonido: false, idioma: "en" });
    guardarHistorial(puerto, [registroDePrueba()]);
    fisico.setItem(CLAVES.instantanea, "{esto no es json");

    const wrapper = montar();
    await asentar(wrapper);

    expect(wrapper.find(".aviso-datos").exists()).toBe(true);
    expect(vm(wrapper).idioma).toBe("en");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(cargarPreferencias(puerto).ok).toBe(true);
    expect(cargarHistorial(puerto).ok).toBe(true);
    expect(fisico.getItem(CLAVES.instantanea)).not.toBe("{esto no es json");

    await wrapper.get('button[aria-label="Progress"]').trigger("click");
    await asentar(wrapper);
    expect(wrapper.findAll(".historial li")).toHaveLength(1);
    wrapper.unmount();
  });

  it("una instantánea de otra versión de esquema se descarta y no rompe la app", async () => {
    fisico.setItem(CLAVES.instantanea, JSON.stringify({ version: 99, datos: { estado: {} } }));
    const wrapper = montar();
    await asentar(wrapper);

    expect(wrapper.find(".aviso-datos").exists()).toBe(true);
    expect(vm(wrapper).estado.ciclo).toBe("en_curso");
    expect(vm(wrapper).estado.partida.tablero.filas).toBe(10);
    wrapper.unmount();
  });
});

describe("pausa, tiempo y selección (RF-38, RF-50, RF-51)", () => {
  it("pausar detiene el reloj real y bloquea la selección; reanudar conserva el progreso", async () => {
    const wrapper = montar();
    const primera = vm(wrapper).estado.objetivos[0];
    const segunda = vm(wrapper).estado.objetivos[1];
    if (!primera || !segunda) throw new Error("Faltan objetivos");

    await seleccionar(wrapper, primera);
    vi.advanceTimersByTime(2000);
    await asentar(wrapper);
    await wrapper.get('button[aria-label="Pausar"]').trigger("click");
    await asentar(wrapper);

    const pausado = vm(wrapper).transcurridoMs;
    expect(pausado).toBeGreaterThanOrEqual(2000);
    vi.advanceTimersByTime(10_000);
    await asentar(wrapper);
    expect(vm(wrapper).transcurridoMs).toBe(pausado);

    await seleccionar(wrapper, segunda);
    expect(vm(wrapper).estado.encontradas).toHaveLength(1);
    expect(vm(wrapper).estado.provisional).toEqual([]);

    await wrapper.get('button[aria-label="Reanudar"]').trigger("click");
    await asentar(wrapper);
    vi.advanceTimersByTime(1000);
    await asentar(wrapper);

    expect(vm(wrapper).estado.encontradas).toHaveLength(1);
    expect(vm(wrapper).transcurridoMs).toBeGreaterThan(pausado);
    wrapper.unmount();
  });

  it("reiniciar descarta el progreso y conserva las opciones de la partida", async () => {
    const wrapper = montar();
    const antes = { ...vm(wrapper).opciones };
    await seleccionar(wrapper, vm(wrapper).estado.objetivos[0] as Colocacion);
    expect(vm(wrapper).estado.encontradas).toHaveLength(1);

    await wrapper.get('button[aria-label="Reiniciar"]').trigger("click");
    await asentar(wrapper);

    expect(vm(wrapper).estado.ciclo).toBe("en_curso");
    expect(vm(wrapper).estado.encontradas).toHaveLength(0);
    expect(vm(wrapper).estado.ayudas.pistasUsadas).toBe(0);
    expect(vm(wrapper).opciones).toEqual(antes);
    wrapper.unmount();
  });

  it("Contrarreloj muestra la cuenta atrás y cierra la partida al expirar", async () => {
    const wrapper = montar();
    await wrapper.get('button[aria-label="Configurar partida"]').trigger("click");
    await asentar(wrapper);
    await wrapper.findAll('input[type="radio"]')[1]?.setValue(true);
    await wrapper.get("form.configuracion-panel").trigger("submit");
    await asentar(wrapper);

    expect(wrapper.get(".temporizador").text()).toContain("03:00 restante");
    vi.advanceTimersByTime(180_000);
    await asentar(wrapper);

    expect(vm(wrapper).estado.ciclo).toBe("abandonada");
    expect(wrapper.get("#celebracion-titulo").text()).toContain("abandonada");

    await seleccionar(wrapper, vm(wrapper).estado.objetivos[0] as Colocacion);
    expect(vm(wrapper).estado.encontradas).toHaveLength(0);
    wrapper.unmount();
  });
});

describe("resumen y ayudas (RF-56, RF-58 a RF-62)", () => {
  it("la solución completa cierra la partida y el resumen deriva de estado, ayudas y puntuación", async () => {
    const wrapper = montar();
    vm(wrapper).aplicarSolucion();
    await asentar(wrapper);

    expect(vm(wrapper).estado.ciclo).toBe("completada");
    const celdas = new Set(
      vm(wrapper).estado.objetivos.flatMap((colocacion) =>
        colocacion.celdas.map((celda) => `${celda.fila}:${celda.columna}`),
      ),
    );
    expect(wrapper.findAll("text.encontrada")).toHaveLength(celdas.size);
    expect(wrapper.get("#celebracion-titulo").text()).toContain("completada");

    const resumen = wrapper.get(".resumen").text();
    expect(resumen).toContain("Palabras encontradas: 6 de 6");
    expect(resumen).toContain("Puntuación: 500");
    expect(resumen).toContain("Pistas usadas: 0");
    expect(resumen).toContain("Palabras reveladas: 0");
    expect(resumen).toContain("Solución completa usada");

    await wrapper.get('button[aria-label="Progresión"]').trigger("click");
    await asentar(wrapper);
    const estadisticas = wrapper.get(".estadisticas").text();
    expect(estadisticas).toContain("Partidas");
    expect(vm(wrapper).estadisticas.partidas).toBe(1);
    expect(vm(wrapper).estadisticas.mejorPuntuacion?.valor).toBe(500);
    wrapper.unmount();
  });

  it("las penalizaciones coinciden en estado, resumen e historial (RF-61)", async () => {
    const wrapper = montar();
    const estado = vm(wrapper).estado;
    vm(wrapper).estado = crearEstadoPartida(estado.partida, {
      modo: estado.modo,
      pistasDisponibles: 1,
    });
    await asentar(wrapper);

    await wrapper.get('button[aria-label="Pista"]').trigger("click");
    await wrapper.get('button[aria-label="Revelar"]').trigger("click");
    await asentar(wrapper);
    expect(vm(wrapper).estado.ayudas).toEqual({
      pistasDisponibles: 1,
      pistasUsadas: 1,
      reveladas: 1,
      solucionUsada: false,
    });

    await wrapper.get('button[aria-label="Solución"]').trigger("click");
    await asentar(wrapper);

    expect(vm(wrapper).estado.ayudas).toEqual({
      pistasDisponibles: 1,
      pistasUsadas: 1,
      reveladas: 1,
      solucionUsada: true,
    });
    expect(wrapper.get(".resumen").text()).toContain("Puntuación: 425");
    expect(wrapper.get(".resumen").text()).toContain("Penalización por ayudas: −175 puntos");

    const historial = cargarHistorial(almacen());
    if (!historial.ok) throw new Error("El historial debía ser válido");
    const ultimo = historial.valor.at(-1);
    expect(ultimo?.puntuacion).toBe(425);
    expect(ultimo?.ayudas).toEqual(vm(wrapper).estado.ayudas);
    expect(vm(wrapper).estadisticas.ayudas).toEqual({ pistas: 1, reveladas: 1, soluciones: 1 });
    wrapper.unmount();
  });

  it("una pista se registra, resta puntos y no consume el revelado", async () => {
    const wrapper = montar();
    const estado = vm(wrapper).estado;
    vm(wrapper).estado = crearEstadoPartida(estado.partida, {
      modo: estado.modo,
      pistasDisponibles: 1,
    });
    await asentar(wrapper);

    await wrapper.get('button[aria-label="Pista"]').trigger("click");
    await asentar(wrapper);
    expect(vm(wrapper).estado.ayudas.pistasUsadas).toBe(1);
    expect(wrapper.findAll("text.pista").length).toBe(1);
    expect(vm(wrapper).estado.ayudas.reveladas).toBe(0);
    wrapper.unmount();
  });
});

describe("progresión visible y perfil nuevo (RF-63 a RF-70)", () => {
  it("un perfil nuevo no muestra partidas, marcas ni logros inventados", async () => {
    const wrapper = montar();
    await wrapper.get('button[aria-label="Progresión"]').trigger("click");
    await asentar(wrapper);

    expect(wrapper.text()).toContain("Todavía no hay partidas registradas");
    expect(wrapper.text()).toContain("Sin datos");
    expect(wrapper.text()).toContain("0 de 4 desbloqueados");
    expect(vm(wrapper).estadisticas.partidas).toBe(0);
    expect(vm(wrapper).logrosDesbloqueados).toEqual([]);
    wrapper.unmount();
  });

  it("el historial y los logros persisten y no se duplican al recargar", async () => {
    const primero = montar();
    vm(primero).aplicarSolucion();
    await asentar(primero);

    expect(cargarLogros(almacen())).toEqual({ ok: true, valor: ["primera_victoria"] });
    expect(cargarHistorial(almacen()).ok).toBe(true);
    primero.unmount();

    const segundo = montar();
    await asentar(segundo);
    await segundo.get('button[aria-label="Progresión"]').trigger("click");
    await asentar(segundo);
    expect(segundo.findAll(".historial li")).toHaveLength(1);
    expect(segundo.findAll(".logros li.desbloqueado")).toHaveLength(1);
    expect(vm(segundo).logrosDesbloqueados).toEqual(["primera_victoria"]);
    segundo.unmount();
  });
});

describe("desafío diario y preferencias (RF-40, RF-41, RF-77 a RF-79)", () => {
  it("el botón abre la partida del día con la fecha UTC, el idioma y la versión actuales", async () => {
    const wrapper = montar();
    await wrapper.get('button[aria-label="Desafío diario"]').trigger("click");
    await asentar(wrapper);

    const diccionario: Diccionario = obtenerDiccionario("animales", "es");
    const esperada = generar(configuracionDesafioDiario(diccionario, new Date()).configuracion);
    expect(vm(wrapper).estado.partida.tablero.celdas).toEqual(esperada.tablero.celdas);
    expect(vm(wrapper).estado.objetivos.map((colocacion) => colocacion.textoNormalizado)).toEqual(
      esperada.objetivos.map((colocacion) => colocacion.textoNormalizado),
    );
    wrapper.unmount();
  });

  it("apariencia, sonido e idioma se restauran; con sonido apagado no se construye audio", async () => {
    const descripcionAudio = Object.getOwnPropertyDescriptor(globalThis, "AudioContext");
    let contextos = 0;
    class AudioFalso {
      constructor() {
        contextos += 1;
      }
    }
    Object.defineProperty(globalThis, "AudioContext", {
      configurable: true,
      value: AudioFalso,
    });

    try {
      const primero = montar();
      await primero.get('button[aria-label="Cambiar a tema oscuro"]').trigger("click");
      await primero.get('button[aria-label="Configurar partida"]').trigger("click");
      await asentar(primero);
      await primero.findAll('input[type="checkbox"]').at(-1)?.setValue(false);
      await primero.findAll("select")[2]?.setValue("en");
      await primero.get("form.configuracion-panel").trigger("submit");
      await asentar(primero);

      expect(vm(primero).sonidoActivo).toBe(false);
      expect(vm(primero).idioma).toBe("en");
      expect(document.documentElement.dataset.theme).toBe("dark");
      primero.unmount();

      const segundo = montar();
      await asentar(segundo);
      expect(vm(segundo).sonidoActivo).toBe(false);
      expect(vm(segundo).idioma).toBe("en");
      expect(document.documentElement.dataset.theme).toBe("dark");
      expect(segundo.find('button[aria-label="Set up game"]').exists()).toBe(true);

      await seleccionar(segundo, vm(segundo).estado.objetivos[0] as Colocacion);
      expect(contextos).toBe(0);
      segundo.unmount();
    } finally {
      if (descripcionAudio) Object.defineProperty(globalThis, "AudioContext", descripcionAudio);
      else Reflect.deleteProperty(globalThis, "AudioContext");
    }
  });
});

describe("guardado de instantánea (RF-53)", () => {
  it("guarda en cada cambio material una instantánea que se puede volver a cargar", async () => {
    const wrapper = montar();
    const primera = vm(wrapper).estado.objetivos[0];
    if (!primera) throw new Error("Falta el objetivo");
    await seleccionar(wrapper, primera);
    const leida = cargarInstantanea(almacen());
    if (!leida.ok) throw new Error("La instantánea debía ser válida");
    expect(leida.valor.estado.encontradas).toEqual([primera.textoNormalizado]);
    expect(leida.valor.estado.intentos).toEqual({ total: 1, acertados: 1 });
    wrapper.unmount();
  });

  it("abandona, registra el resultado y muestra el resumen", async () => {
    const wrapper = montar();
    await wrapper.get('button[aria-label="Abandonar"]').trigger("click");
    await asentar(wrapper);

    expect(vm(wrapper).estado.ciclo).toBe("abandonada");
    expect(wrapper.get("#celebracion-titulo").text()).toContain("abandonada");
    expect(wrapper.get(".resumen").text()).toContain("Puntuación:");
    expect(cargarHistorial(almacen()).ok).toBe(true);
    wrapper.unmount();
  });
});
