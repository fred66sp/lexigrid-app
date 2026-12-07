/**
 * Textos por idioma (RF-43, RF-79, D-13): ambos objetos tienen las mismas
 * claves, sin cadenas vacías, y las plantillas se resuelven.
 */
import { describe, expect, it } from "vitest";
import { CLAVES_MODO, CLAVES_NIVEL, interpolar, TEXTOS } from "./textos.ts";

describe("cobertura de idiomas (RF-79)", () => {
  it("español e inglés exponen las mismas claves no vacías", () => {
    const clavesEs = Object.keys(TEXTOS.es).sort();
    const clavesEn = Object.keys(TEXTOS.en).sort();
    expect(clavesEn).toEqual(clavesEs);
    for (const clave of clavesEs) {
      expect((TEXTOS.es as Record<string, string>)[clave]).not.toHaveLength(0);
      expect((TEXTOS.en as Record<string, string>)[clave]).not.toHaveLength(0);
    }
  });

  it("los cinco niveles y los tres modos tienen etiqueta en ambos idiomas", () => {
    expect(Object.keys(CLAVES_NIVEL)).toHaveLength(5);
    expect(Object.keys(CLAVES_MODO)).toHaveLength(3);
    for (const textos of [TEXTOS.es, TEXTOS.en]) {
      const nivel = textos as Record<string, string>;
      for (const clave of Object.values(CLAVES_NIVEL)) expect(nivel[clave]).toBeTruthy();
      for (const clave of Object.values(CLAVES_MODO)) expect(nivel[clave]).toBeTruthy();
    }
  });

  it("interpola valores y deja visible una clave ausente", () => {
    expect(interpolar("{n} de {total} palabras", { n: 2, total: 4 })).toBe("2 de 4 palabras");
    expect(interpolar("{falta} palabras", {})).toBe("{falta} palabras");
  });
});
