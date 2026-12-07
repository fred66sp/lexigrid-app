/**
 * Puerto de almacenamiento y registros versionados (C-07, RF-57). Un registro
 * corrupto o incompatible se descarta solo a sí mismo, se informa con motivo y
 * los demás siguen intactos.
 */
import { describe, expect, it } from "vitest";
import { crearAlmacenMemoria } from "./almacen.ts";
import { cargarPreferencias, guardarPreferencias, PREFERENCIAS_POR_DEFECTO } from "./preferencias.ts";
import { CLAVES, cargarRegistro, guardarRegistro, VERSION_ESQUEMA } from "./registro.ts";

function esCadena(valor: unknown): valor is string {
  return typeof valor === "string";
}

describe("almacén en memoria", () => {
  it("guarda, lee, lista y quita claves", () => {
    const almacen = crearAlmacenMemoria();
    almacen.poner("a", "1");
    almacen.poner("b", "2");
    expect(almacen.obtener("a")).toBe("1");
    expect([...almacen.claves()].sort()).toEqual(["a", "b"]);
    almacen.quitar("a");
    expect(almacen.obtener("a")).toBeNull();
  });
});

describe("registro versionado (C-07, RF-57)", () => {
  it("ida y vuelta conserva el dato", () => {
    const almacen = crearAlmacenMemoria();
    guardarRegistro(almacen, "clave", { texto: "valor" });
    const leido = cargarRegistro(almacen, "clave", (valor): valor is { texto: string } => {
      return typeof valor === "object" && valor !== null && "texto" in valor && esCadena(valor.texto);
    });
    expect(leido).toEqual({ ok: true, valor: { texto: "valor" } });
  });

  it("una clave ausente se informa sin tocar el almacén", () => {
    const almacen = crearAlmacenMemoria();
    expect(cargarRegistro(almacen, "nada", esCadena)).toEqual({ ok: false, motivo: "ausente" });
  });

  it("JSON corrupto se descarta solo y se informa", () => {
    const almacen = crearAlmacenMemoria();
    guardarRegistro(almacen, "sano", "vale");
    almacen.poner("roto", "{no es json");
    expect(cargarRegistro(almacen, "roto", esCadena)).toEqual({ ok: false, motivo: "corrupto" });
    expect(almacen.obtener("roto")).toBeNull();
    expect(cargarRegistro(almacen, "sano", esCadena)).toEqual({ ok: true, valor: "vale" });
  });

  it("envoltorio con forma inválida se descarta", () => {
    const almacen = crearAlmacenMemoria();
    almacen.poner("forma", JSON.stringify({ version: VERSION_ESQUEMA }));
    expect(cargarRegistro(almacen, "forma", esCadena)).toEqual({ ok: false, motivo: "corrupto" });
  });

  it("una versión distinta es incompatible y no toca los datos válidos", () => {
    const almacen = crearAlmacenMemoria();
    almacen.poner("viejo", JSON.stringify({ version: VERSION_ESQUEMA + 1, datos: "algo" }));
    guardarRegistro(almacen, "nuevo", "vigente");

    expect(cargarRegistro(almacen, "viejo", esCadena)).toEqual({
      ok: false,
      motivo: "incompatible",
    });
    expect(almacen.obtener("viejo")).toBeNull();
    expect(cargarRegistro(almacen, "nuevo", esCadena)).toEqual({ ok: true, valor: "vigente" });
  });

  it("datos con forma inválida se descartan como corruptos", () => {
    const almacen = crearAlmacenMemoria();
    almacen.poner("raro", JSON.stringify({ version: VERSION_ESQUEMA, datos: 42 }));
    expect(cargarRegistro(almacen, "raro", esCadena)).toEqual({ ok: false, motivo: "corrupto" });
  });

  it("no sobrescribe un registro válido al descartar otro", () => {
    const almacen = crearAlmacenMemoria();
    guardarPreferencias(almacen, PREFERENCIAS_POR_DEFECTO);
    almacen.poner(`${CLAVES.preferencias}.roto`, "x");
    expect(cargarPreferencias(almacen)).toEqual({ ok: true, valor: PREFERENCIAS_POR_DEFECTO });
  });
});

describe("preferencias (RF-77 a RF-79)", () => {
  it("ida y vuelta de apariencia, sonido e idioma", () => {
    const almacen = crearAlmacenMemoria();
    const preferencias = { apariencia: "dark", sonido: false, idioma: "en" } as const;
    guardarPreferencias(almacen, preferencias);
    expect(cargarPreferencias(almacen)).toEqual({ ok: true, valor: preferencias });
  });

  it("rechaza una forma incompleta", () => {
    const almacen = crearAlmacenMemoria();
    guardarRegistro(almacen, CLAVES.preferencias, { apariencia: "dark" });
    expect(cargarPreferencias(almacen)).toEqual({ ok: false, motivo: "corrupto" });
  });
});
