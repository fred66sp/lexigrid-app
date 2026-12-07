/**
 * Sonidos desactivables (RF-78, D-16): apagado no construye contexto ni
 * reproduce; activo construye uno solo y emite tonos breves (< 400 ms).
 */
import { describe, expect, it } from "vitest";
import type { ContextoAudio } from "./sonido.ts";
import { crearReproductorSonido, MAXIMA_DURACION_TONO_SEGUNDOS } from "./sonido.ts";

interface Tono {
  inicio: number;
  fin: number;
}

function contextoFalso(): {
  contexto: ContextoAudio;
  tonos: Tono[];
} {
  const tonos: Tono[] = [];

  const parametro = () => ({
    value: 0,
    setValueAtTime() {},
    exponentialRampToValueAtTime() {},
  });

  const contexto: ContextoAudio = {
    currentTime: 10,
    destination: {},
    createOscillator() {
      let inicio = 0;
      return {
        type: "sine",
        frequency: parametro(),
        connect: () => undefined,
        start(cuando = 0) {
          inicio = cuando;
        },
        stop(cuando = 0) {
          tonos.push({ inicio, fin: cuando });
        },
      };
    },
    createGain() {
      return { gain: parametro(), connect: () => undefined };
    },
  };

  return {
    contexto,
    tonos,
  };
}

describe("sonido desactivado (RF-78)", () => {
  it("no construye el contexto ni emite tonos", () => {
    let construcciones = 0;
    const reproductor = crearReproductorSonido({
      activo: () => false,
      crearContexto: () => {
        construcciones += 1;
        return contextoFalso().contexto;
      },
    });

    reproductor.reproducir("acierto");
    reproductor.reproducir("fin");

    expect(construcciones).toBe(0);
  });
});

describe("sonido activado (RF-78, D-16)", () => {
  it("construye un único contexto perezoso y emite solo los eventos pedidos", () => {
    const falso = contextoFalso();
    let construcciones = 0;
    let activo = false;
    const reproductor = crearReproductorSonido({
      activo: () => activo,
      crearContexto: () => {
        construcciones += 1;
        return falso.contexto;
      },
    });

    reproductor.reproducir("acierto");
    expect(construcciones).toBe(0);
    expect(falso.tonos).toHaveLength(0);

    activo = true;
    reproductor.reproducir("acierto");
    expect(construcciones).toBe(1);
    expect(falso.tonos).toHaveLength(2);

    reproductor.reproducir("fin");
    expect(construcciones).toBe(1);
    expect(falso.tonos).toHaveLength(4);
  });

  it("cada tono dura menos de 400 ms", () => {
    const falso = contextoFalso();
    const reproductor = crearReproductorSonido({
      activo: () => true,
      crearContexto: () => falso.contexto,
    });

    reproductor.reproducir("acierto");
    reproductor.reproducir("fin");

    expect(falso.tonos.length).toBeGreaterThan(0);
    for (const tono of falso.tonos) {
      expect(tono.fin - tono.inicio).toBeGreaterThan(0);
      expect(tono.fin - tono.inicio).toBeLessThan(MAXIMA_DURACION_TONO_SEGUNDOS);
    }
  });
});
