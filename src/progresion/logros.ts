/**
 * Catálogo pequeño de logros (RF-69). Cada logro se desbloquea una sola vez y
 * persiste; las condiciones están documentadas en docs/DESIGN.md y se evalúan
 * solo desde el historial real (RF-70).
 */
import type { Almacen } from "../persistencia/almacen.ts";
import type { ResultadoRegistro } from "../persistencia/registro.ts";
import { CLAVES, cargarRegistro, guardarRegistro } from "../persistencia/registro.ts";
import { rachas } from "./estadisticas.ts";
import type { RegistroPartida } from "./historial.ts";

export const IDS_LOGROS = ["primera_victoria", "sin_ayudas", "tablero_experto", "racha_dos"] as const;

export type Logro = (typeof IDS_LOGROS)[number];

function completadas(registros: readonly RegistroPartida[]): readonly RegistroPartida[] {
  return registros.filter((registro) => registro.resultado === "completada");
}

function merece(logro: Logro, registros: readonly RegistroPartida[], hoy: string): boolean {
  switch (logro) {
    case "primera_victoria":
      return completadas(registros).length > 0;
    case "sin_ayudas":
      return completadas(registros).some(
        (registro) =>
          registro.ayudas.pistasUsadas === 0 &&
          registro.ayudas.reveladas === 0 &&
          !registro.ayudas.solucionUsada,
      );
    case "tablero_experto":
      return completadas(registros).some((registro) => registro.nivel === "experto");
    case "racha_dos":
      return rachas(registros, hoy).mejor >= 2;
    default: {
      const inalcanzable: never = logro;
      return inalcanzable;
    }
  }
}

/** Todos los logros cuya condición se cumple con el historial actual. */
export function logrosCumplidos(registros: readonly RegistroPartida[], hoy: string): readonly Logro[] {
  return IDS_LOGROS.filter((logro) => merece(logro, registros, hoy));
}

/** Logros que se desbloquean ahora y no estaban ya persistidos. */
export function nuevosLogros(
  registros: readonly RegistroPartida[],
  hoy: string,
  desbloqueados: readonly Logro[],
): readonly Logro[] {
  const ya = new Set(desbloqueados);
  return logrosCumplidos(registros, hoy).filter((logro) => !ya.has(logro));
}

export function esLogros(valor: unknown): valor is readonly Logro[] {
  return Array.isArray(valor) && valor.every((elemento) => IDS_LOGROS.some((logro) => logro === elemento));
}

export function cargarLogros(almacen: Almacen): ResultadoRegistro<readonly Logro[]> {
  return cargarRegistro(almacen, CLAVES.logros, esLogros);
}

export function guardarLogros(almacen: Almacen, logros: readonly Logro[]): void {
  guardarRegistro(almacen, CLAVES.logros, logros);
}
