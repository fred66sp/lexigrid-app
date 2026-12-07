/**
 * Puerto de almacenamiento (C-07, D-10). Los módulos puros reciben esta
 * interfaz; solo el adaptador del navegador, en la interfaz, usa el mecanismo
 * concreto. La versión en memoria sirve a las pruebas y a un almacén no
 * disponible sin cambiar el contrato.
 */
export interface Almacen {
  obtener(clave: string): string | null;
  poner(clave: string, valor: string): void;
  quitar(clave: string): void;
  claves(): readonly string[];
}

/** Almacén en memoria con la misma semántica de cadenas que el del navegador. */
export function crearAlmacenMemoria(): Almacen {
  const datos = new Map<string, string>();
  return {
    obtener: (clave) => datos.get(clave) ?? null,
    poner: (clave, valor) => {
      datos.set(clave, valor);
    },
    quitar: (clave) => {
      datos.delete(clave);
    },
    claves: () => [...datos.keys()],
  };
}
