// Vite entrega el fichero tal cual con el sufijo ?raw; lo consumen las pruebas del tema.
declare module "*.vue?raw" {
  const contenido: string;
  export default contenido;
}

// Las pruebas leen tema.css del disco; el proyecto no incluye @types/node.
declare module "node:fs" {
  export function readFileSync(ruta: URL | string, codificacion: "utf8"): string;
}
