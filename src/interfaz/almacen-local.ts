/**
 * Adaptador del navegador para el puerto de almacenamiento (C-07, D-10). Vive
 * en la interfaz para que ningún módulo puro toque el mecanismo concreto.
 * Si el almacenamiento no está disponible, la partida sigue sin persistir.
 */
import type { Almacen } from "../persistencia/index.ts";

export function crearAlmacenLocal(): Almacen | null {
  try {
    if (typeof window === "undefined") return null;
    const fisico = window.localStorage;
    const prueba = "lexigrid.prueba";
    fisico.setItem(prueba, "1");
    fisico.removeItem(prueba);
    return {
      obtener: (clave) => fisico.getItem(clave),
      poner: (clave, valor) => {
        try {
          fisico.setItem(clave, valor);
        } catch {
          // Almacenamiento lleno: no se pierde la partida en memoria.
        }
      },
      quitar: (clave) => {
        fisico.removeItem(clave);
      },
      claves: () =>
        Array.from({ length: fisico.length }, (_, indice) => fisico.key(indice)).filter(
          (clave): clave is string => clave !== null,
        ),
    };
  } catch {
    return null;
  }
}
