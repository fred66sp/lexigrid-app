// @vitest-environment jsdom
/**
 * Adaptador local del puerto (C-07). jsdom de esta versión no expone
 * `localStorage`, así que la prueba instala un almacén con la misma superficie
 * y comprueba solo el envoltorio.
 */
import { describe, expect, it } from "vitest";
import { crearAlmacenLocal } from "./almacen-local.ts";

function instalarAlmacen(): void {
  const datos = new Map<string, string>();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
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
    },
  });
}

describe("almacén del navegador", () => {
  it("guardar, leer y quitar claves", () => {
    instalarAlmacen();
    const almacen = crearAlmacenLocal();
    if (!almacen) throw new Error("El adaptador debía crearse");

    almacen.poner("lexigrid.prueba.test", "1");
    expect(almacen.obtener("lexigrid.prueba.test")).toBe("1");
    expect(almacen.claves()).toContain("lexigrid.prueba.test");

    almacen.quitar("lexigrid.prueba.test");
    expect(almacen.obtener("lexigrid.prueba.test")).toBeNull();
  });
});
