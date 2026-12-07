/**
 * Error tipado del motor (RF-11, I-10). Toda configuración imposible o todo
 * presupuesto agotado produce exclusivamente este error, con causa y acción
 * sugerida; nunca se acompaña de un tablero parcial.
 */
export type CodigoErrorMotor =
  | "CONFIGURACION_INVALIDA"
  | "PALABRA_DUPLICADA"
  | "PALABRA_NO_CABE"
  | "RELLENO_INVALIDO"
  | "GENERACION_AGOTADA";

export class ErrorGeneracion extends Error {
  readonly codigo: CodigoErrorMotor;
  /** Detalle legible: qué palabra, celda o parámetro originó el fallo. */
  readonly detalle: string;
  /** Qué puede hacer el llamante o la persona usuaria para corregirlo. */
  readonly accionSugerida: string;

  constructor(
    codigo: CodigoErrorMotor,
    mensaje: string,
    detalle: string,
    accionSugerida: string,
  ) {
    super(`${mensaje} — ${detalle}`);
    this.name = "ErrorGeneracion";
    this.codigo = codigo;
    this.detalle = detalle;
    this.accionSugerida = accionSugerida;
  }
}

export function esErrorGeneracion(error: unknown): error is ErrorGeneracion {
  return error instanceof ErrorGeneracion;
}
