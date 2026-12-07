// @vitest-environment jsdom
/**
 * Pantalla de configuración (RF-42, RF-43, RF-71 a RF-79): abrir/cerrar,
 * cambio de nivel y personalización, idioma, sonido y rechazo visible de la
 * lista propia sin romper el tablero ni la celebración.
 */
import type { VueWrapper } from "@vue/test-utils";
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import type { EstadoPartida } from "../dominio/partida.ts";
import App from "./App.vue";

type Vm = { estado: EstadoPartida; sonidoActivo: boolean };

function vm(wrapper: VueWrapper): Vm {
  return wrapper.vm as unknown as Vm;
}

async function asentar(wrapper: VueWrapper): Promise<void> {
  await wrapper.vm.$nextTick();
  await wrapper.vm.$nextTick();
}

async function abrir(wrapper: VueWrapper): Promise<void> {
  await wrapper.get('button[aria-label="Configurar partida"]').trigger("click");
  await asentar(wrapper);
}

afterEach(() => {
  delete document.documentElement.dataset.theme;
});

describe("pantalla de configuración (RF-42, RF-43, RF-71 a RF-79)", () => {
  it("abre y cierra sin cambiar la partida en curso", async () => {
    const wrapper = mount(App, { attachTo: document.body });
    const antes = vm(wrapper).estado;

    await abrir(wrapper);
    const dialogo = wrapper.get("section.configuracion");
    expect(dialogo.attributes("role")).toBe("dialog");
    expect(dialogo.attributes("aria-modal")).toBe("true");
    expect(document.activeElement).toBe(dialogo.element);
    expect(wrapper.get("#configuracion-titulo").text()).toBe("Configurar partida");

    await wrapper.get(".configuracion-acciones .boton").trigger("click");
    await asentar(wrapper);
    expect(wrapper.find("section.configuracion").exists()).toBe(false);
    expect(vm(wrapper).estado).toBe(antes);

    wrapper.unmount();
  });

  it("aplica nivel, personalización, idioma y sonido al empezar", async () => {
    const wrapper = mount(App, { attachTo: document.body });
    await abrir(wrapper);

    await wrapper.findAll("select")[0]?.setValue("principiante");
    const numeros = wrapper
      .findAll('input[type="number"]')
      .map((campo) => (campo.element as HTMLInputElement).value);
    expect(numeros).toEqual(["7", "7", "4"]);
    const direcciones = wrapper.findAll('.direcciones input[type="checkbox"]');
    expect(direcciones.filter((casilla) => (casilla.element as HTMLInputElement).checked)).toHaveLength(4);

    await wrapper.findAll("select")[2]?.setValue("en");
    await wrapper.findAll('input[type="checkbox"]').at(-1)?.setValue(false);
    await wrapper.get("form.configuracion-panel").trigger("submit");
    await asentar(wrapper);

    expect(wrapper.find("section.configuracion").exists()).toBe(false);
    expect(vm(wrapper).estado.partida.tablero.filas).toBe(7);
    expect(vm(wrapper).estado.partida.tablero.columnas).toBe(7);
    expect(vm(wrapper).estado.modo).toBe("clasico");
    expect(vm(wrapper).sonidoActivo).toBe(false);
    expect(wrapper.get("#categoria-titulo").text()).toBe("Animals");
    expect(wrapper.get(".titulo-categoria p").text()).toContain("Find the 4 hidden words");
    expect(wrapper.get(".controles button").text()).toBe("New game");

    wrapper.unmount();
  });

  it("señala la lista propia inválida y no empieza la partida", async () => {
    const wrapper = mount(App, { attachTo: document.body });
    const antes = vm(wrapper).estado;
    await abrir(wrapper);

    await wrapper.get("textarea").setValue("CASA\nAB");
    await wrapper.get("form.configuracion-panel").trigger("submit");
    await asentar(wrapper);

    expect(wrapper.find("section.configuracion").exists()).toBe(true);
    const rechazos = wrapper.get(".mensaje-error ul");
    expect(rechazos.text()).toContain("AB");
    expect(rechazos.text()).toContain("Longitud fuera de 3 a 12 letras");
    expect(vm(wrapper).estado).toBe(antes);

    wrapper.unmount();
  });

  it("modo Contrarreloj muestra su regla y fija el límite del dominio", async () => {
    const wrapper = mount(App, { attachTo: document.body });
    await abrir(wrapper);

    await wrapper.findAll('input[type="radio"]')[1]?.setValue(true);
    expect(wrapper.get(".grupo .ayuda").text()).toContain("Límite de 3 minutos");

    await wrapper.get("form.configuracion-panel").trigger("submit");
    await asentar(wrapper);
    expect(vm(wrapper).estado.modo).toBe("contrarreloj");
    expect(vm(wrapper).estado.limiteTiempoSegundos).toBe(180);

    wrapper.unmount();
  });
});
