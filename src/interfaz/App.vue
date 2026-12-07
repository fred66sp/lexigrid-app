<script lang="ts">
import { defineComponent } from "vue";
import type { Diccionario, Idioma } from "../diccionarios/index.ts";
import { obtenerDiccionario, VERSION_CONTENIDO } from "../diccionarios/index.ts";
import { configuracionDesafioDiario, fechaUtc } from "../dificultad/desafio.ts";
import type { NivelDificultad } from "../dificultad/niveles.ts";
import { NIVELES, parametrosDeNivel } from "../dificultad/niveles.ts";
import type { EntradaRechazada, MotivoEntrada } from "../dificultad/personalizacion.ts";
import { configuracionPersonalizada } from "../dificultad/personalizacion.ts";
import type { EstadoPartida, ModoJuego, MotivoAyuda, Trayectoria } from "../dominio/partida.ts";
import {
  abandonarPartida,
  cancelarSeleccion,
  completarPartida,
  completarSeleccionConIntento,
  crearEstadoPartida,
  esCeldaEncontrada,
  haExpirado,
  iniciarSeleccion,
  LIMITE_CONTRARRELOJ_SEGUNDOS,
  mostrarSolucion,
  pausarPartida,
  reanudarPartida,
  revelarPalabra,
  usarPista,
} from "../dominio/partida.ts";
import type { VarianteImpresion } from "../exportacion/index.ts";
import { hojaImpresion, svgAutonomo } from "../exportacion/index.ts";
import { DIRECCIONES_OCHO, esErrorGeneracion, generar } from "../motor/index.ts";
import type { Colocacion, Coordenada, Direccion, Partida } from "../motor/tipos.ts";
import type { Almacen, Instantanea } from "../persistencia/index.ts";
import {
  CLAVES,
  cargarInstantanea,
  cargarPreferencias,
  guardarInstantanea,
  guardarPreferencias,
} from "../persistencia/index.ts";
import type { Logro, RegistroPartida } from "../progresion/index.ts";
import {
  calcularEstadisticas,
  calcularPuntuacion,
  cargarHistorial,
  cargarLogros,
  crearRegistro,
  guardarHistorial,
  guardarLogros,
  IDS_LOGROS,
  nuevosLogros,
  PUNTOS_POR_PISTA,
  PUNTOS_POR_REVELADA,
  PUNTOS_POR_SOLUCION,
} from "../progresion/index.ts";
import { crearAlmacenLocal } from "./almacen-local.ts";
import { celdaDePunto, mismaCelda, posicionDeLetra, trayectoriaRecta } from "./coordenadas.ts";
import Icono from "./Icono.vue";
import { CATEGORIA_INICIAL, configuracionPartidaInicial, crearPartidaInicial } from "./partida-inicial.ts";
import type { ReproductorSonido } from "./sonido.ts";
import { crearReproductorSonido } from "./sonido.ts";
import type { ClaveTexto, Textos } from "./textos.ts";
import { CLAVES_MODO, CLAVES_NIVEL, interpolar, TEXTOS } from "./textos.ts";

const CLAVES_MOTIVO: Record<MotivoEntrada, ClaveTexto> = {
  vacia: "motivoVacia",
  duplicada: "motivoDuplicada",
  longitud: "motivoLongitud",
  caracteres: "motivoCaracteres",
};

const CLAVES_REGLA_MODO: Record<ModoJuego, ClaveTexto> = {
  clasico: "reglaClasico",
  contrarreloj: "reglaContrarreloj",
  relajado: "reglaRelajado",
};

const CLAVES_MOTIVO_AYUDA: Record<MotivoAyuda, ClaveTexto> = {
  transicion_no_permitida: "ayudaEnPausa",
  sin_pistas: "sinPistas",
  sin_objetivos_pendientes: "sinPendientes",
};

const CLAVES_LOGRO: Record<Logro, ClaveTexto> = {
  primera_victoria: "logroPrimeraVictoria",
  sin_ayudas: "logroSinAyudas",
  tablero_experto: "logroTableroExperto",
  racha_dos: "logroRachaDos",
};

const CLAVES_LOGRO_DESC: Record<Logro, ClaveTexto> = {
  primera_victoria: "logroPrimeraVictoriaDesc",
  sin_ayudas: "logroSinAyudasDesc",
  tablero_experto: "logroTableroExpertoDesc",
  racha_dos: "logroRachaDosDesc",
};

const INTERVALO_RELOJ_MS = 1000;

/** La categoría activa puede cambiar al restaurar; el tipo literario no debe fijarla. */
const CATEGORIA_INICIAL_ID: string = CATEGORIA_INICIAL.id;

/** `mm:ss` a partir de milisegundos; el tiempo se muestra en segundos completos. */
function formatearTiempo(milisegundos: number): string {
  const total = Math.max(0, Math.floor(milisegundos / 1000));
  const minutos = String(Math.floor(total / 60)).padStart(2, "0");
  const segundos = String(total % 60).padStart(2, "0");
  return `${minutos}:${segundos}`;
}

interface BorradorPartida {
  modo: ModoJuego;
  nivel: NivelDificultad;
  idioma: Idioma;
  sonido: boolean;
  tema: "light" | "dark" | "";
  filas: number;
  columnas: number;
  palabras: number;
  direcciones: Direccion[];
  listaPropia: string;
}

interface OpcionesActuales {
  filas: number;
  columnas: number;
  palabras: number;
  direcciones: Direccion[];
  listaPropia: string;
}

interface ErrorConfiguracion {
  mensaje: string;
  detalle: string;
  accion: string;
}

interface DatosPartida {
  modo: ModoJuego;
  nivel: NivelDificultad;
  idioma: Idioma;
  filas: number;
  columnas: number;
  palabras: number;
  direcciones: readonly Direccion[];
  listaPropia: readonly string[];
  semilla: number;
}

interface ConfiguracionMotorGuardada {
  readonly palabras: readonly string[];
  readonly relleno: readonly string[];
}

const PASOS_TECLA: Record<string, Coordenada> = {
  ArrowUp: { fila: -1, columna: 0 },
  ArrowDown: { fila: 1, columna: 0 },
  ArrowLeft: { fila: 0, columna: -1 },
  ArrowRight: { fila: 0, columna: 1 },
};

/** Preferencia del sistema; jsdom no implementa matchMedia y se asume claro. */
function sistemaPrefiereOscuro(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/** Tema forzado ya presente en <html>, si lo hay; las preferencias lo restauran. */
function temaForzado(): "light" | "dark" | null {
  const declarado = document.documentElement.dataset.theme;
  return declarado === "light" || declarado === "dark" ? declarado : null;
}

export default defineComponent({
  name: "App",
  components: { Icono },
  data() {
    return {
      estado: crearPartidaInicial() as EstadoPartida,
      /** Identificador de categoría y nombre resuelto por idioma en `categoria`. */
      categoriaId: CATEGORIA_INICIAL_ID,
      idioma: "es" as Idioma,
      modo: "clasico" as ModoJuego,
      nivel: "normal" as NivelDificultad,
      sonidoActivo: true,
      tema: temaForzado(),
      /** La celebración se puede descartar sin reiniciar la partida. */
      descartada: false,
      /** Inicio de una selección por toques o por teclado, pendiente de fin. */
      ancla: null as Coordenada | null,
      punteroId: null as number | null,
      origen: null as Coordenada | null,
      cursor: { fila: 0, columna: 0 } as Coordenada,
      /** Semilla de la siguiente partida; crece una vez por partida nueva. */
      semilla: 1,
      /** Configuración exacta del motor que produjo la partida en curso. */
      palabrasMotor: [] as readonly string[],
      rellenoMotor: [] as readonly string[],
      /** Opciones con las que se generó la partida en curso. */
      opciones: {
        filas: 10,
        columnas: 10,
        palabras: 6,
        direcciones: [...DIRECCIONES_OCHO],
        listaPropia: "",
      } as OpcionesActuales,
      configuracionAbierta: false,
      borrador: {
        modo: "clasico",
        nivel: "normal",
        idioma: "es",
        sonido: true,
        tema: temaForzado() ?? "",
        filas: 10,
        columnas: 10,
        palabras: 6,
        direcciones: [...DIRECCIONES_OCHO],
        listaPropia: "",
      } as BorradorPartida,
      errorConfiguracion: null as ErrorConfiguracion | null,
      rechazosPropios: [] as readonly EntradaRechazada[],
      reproductor: null as ReproductorSonido | null,
      almacen: null as Almacen | null,
      /** Tiempo declarado por la vista; el dominio no lee el reloj (C-11). */
      transcurridoMs: 0,
      temporizador: null as number | null,
      ultimaMarca: null as number | null,
      /** Evita registrar dos veces la misma partida en el historial. */
      partidaRegistrada: false,
      pistaCelda: null as Coordenada | null,
      avisoAyuda: "",
      /** Mensajes de la región viva: hallazgo o error, y fin de partida. */
      anuncio: "",
      anuncioFin: "",
      avisoDatos: false,
      historial: [] as readonly RegistroPartida[],
      logrosDesbloqueados: [] as readonly Logro[],
      progresionAbierta: false,
      /** Variante impresa elegida; null mantiene el documento sin hoja oculta. */
      varianteImpresion: null as VarianteImpresion | null,
    };
  },
  created() {
    this.reproductor = crearReproductorSonido({ activo: () => this.sonidoActivo });
    this.almacen = crearAlmacenLocal();
    this.cargarPreferenciasGuardadas();
    this.cargarProgresionGuardada();
    if (!this.restaurarInstantanea()) {
      const configuracion = configuracionPartidaInicial();
      this.palabrasMotor = configuracion.palabras;
      this.rellenoMotor = configuracion.relleno;
      this.iniciarTemporizador();
    }
    this.guardarInstantaneaActual();
  },
  beforeUnmount() {
    this.detenerTemporizador();
    this.guardarInstantaneaActual();
  },
  computed: {
    t(): Textos {
      return TEXTOS[this.idioma];
    },
    categoria(): { id: string; nombre: string } {
      const diccionario: Diccionario = obtenerDiccionario(this.categoriaId, this.idioma);
      return { id: diccionario.categoria, nombre: diccionario.nombre };
    },
    tablero() {
      return this.estado.partida.tablero;
    },
    viewBox(): string {
      return `0 0 ${this.tablero.columnas} ${this.tablero.filas}`;
    },
    idCursor(): string {
      return `celda-${this.cursor.fila}-${this.cursor.columna}`;
    },
    totalObjetivos(): number {
      return this.estado.objetivos.length;
    },
    numEncontradas(): number {
      return this.estado.encontradas.length;
    },
    /** Progreso 0–1 para el relleno gráfico, derivado solo de encontradas/objetivos. */
    proporcion(): number {
      return this.totalObjetivos === 0 ? 0 : this.numEncontradas / this.totalObjetivos;
    },
    completada(): boolean {
      return this.totalObjetivos > 0 && this.numEncontradas === this.totalObjetivos;
    },
    objetivosConEstado(): ReadonlyArray<{ texto: string; encontrada: boolean }> {
      return this.estado.objetivos.map((objetivo) => ({
        texto: objetivo.textoMostrado,
        encontrada: this.estado.encontradas.some(
          (encontrada) => encontrada.textoNormalizado === objetivo.textoNormalizado,
        ),
      }));
    },
    /** Hoja imprimible del estado actual; oculta en pantalla, visible al imprimir (RF-81/82). */
    hojaImpresionHtml(): string {
      if (!this.varianteImpresion) return "";
      return hojaImpresion(this.estado, this.varianteImpresion, {
        titulo: `${this.t.marca} · ${this.categoria.nombre}`,
        lista: this.t.palabras,
      });
    },
    esOscuro(): boolean {
      return this.tema ? this.tema === "dark" : sistemaPrefiereOscuro();
    },
    etiquetaTema(): string {
      return this.esOscuro ? this.t.cambiarAClaro : this.t.cambiarAOscuro;
    },
    intro(): string {
      return interpolar(this.t.intro, { n: this.totalObjetivos });
    },
    progresoResto(): string {
      return interpolar(this.t.progresoResto, { total: this.totalObjetivos });
    },
    celebracionTexto(): string {
      return interpolar(this.t.celebracionTexto, { n: this.totalObjetivos });
    },
    etiquetaModo(): string {
      return this.t[CLAVES_MODO[this.modo]];
    },
    reglaModo(): string {
      const minutos =
        this.estado.limiteTiempoSegundos === null ? 0 : Math.round(this.estado.limiteTiempoSegundos / 60);
      return interpolar(this.t[CLAVES_REGLA_MODO[this.modo]], { minutos });
    },
    reglaBorradorModo(): string {
      const minutos = Math.round(LIMITE_CONTRARRELOJ_SEGUNDOS / 60);
      return interpolar(this.t[CLAVES_REGLA_MODO[this.borrador.modo]], { minutos });
    },
    direccionesDisponibles(): readonly Direccion[] {
      return DIRECCIONES_OCHO;
    },
    opcionesNiveles(): ReadonlyArray<{ valor: NivelDificultad; etiqueta: string }> {
      return NIVELES.map((nivel) => ({
        valor: nivel.id,
        etiqueta: this.t[CLAVES_NIVEL[nivel.id]],
      }));
    },
    opcionesModos(): ReadonlyArray<{ valor: ModoJuego; etiqueta: string }> {
      return (["clasico", "contrarreloj", "relajado"] as const).map((modo) => ({
        valor: modo,
        etiqueta: this.t[CLAVES_MODO[modo]],
      }));
    },
    seleccionable(): boolean {
      return this.estado.ciclo === "en_curso";
    },
    partidaFinal(): boolean {
      return this.estado.ciclo === "completada" || this.estado.ciclo === "abandonada";
    },
    tiempoVisible(): boolean {
      return this.estado.modo !== "relajado";
    },
    /** Contrarreloj muestra lo que queda; los demás modos, lo transcurrido. */
    tiempoMostradoMs(): number {
      const limite = this.estado.limiteTiempoSegundos;
      if (this.estado.modo === "contrarreloj" && limite !== null) {
        return Math.max(0, limite * 1000 - this.transcurridoMs);
      }
      return this.transcurridoMs;
    },
    tiempoMostrado(): string {
      return formatearTiempo(this.tiempoMostradoMs);
    },
    tiempoTextoVisible(): string {
      return this.estado.modo === "contrarreloj"
        ? interpolar(this.t.tiempoRestante, { tiempo: this.tiempoMostrado })
        : this.tiempoMostrado;
    },
    contrarrelojUrgente(): boolean {
      return this.estado.modo === "contrarreloj" && this.tiempoMostradoMs <= 30_000;
    },
    pistasRestantes(): number {
      return Math.max(0, this.estado.ayudas.pistasDisponibles - this.estado.ayudas.pistasUsadas);
    },
    pistasTexto(): string {
      return interpolar(this.pistasRestantes === 1 ? this.t.pistaRestante : this.t.pistasRestantes, {
        n: this.pistasRestantes,
      });
    },
    hayPendientes(): boolean {
      return this.numEncontradas < this.totalObjetivos;
    },
    resumenVisible(): boolean {
      return (
        !this.descartada &&
        (this.completada || this.estado.ciclo === "completada" || this.estado.ciclo === "abandonada")
      );
    },
    resumenRotulo(): string {
      return this.estado.ciclo === "abandonada" ? this.t.resumenRotuloAbandonada : this.t.celebracionRotulo;
    },
    resumenTitulo(): string {
      return this.estado.ciclo === "abandonada" ? this.t.resumenTituloAbandonada : this.t.celebracionTitulo;
    },
    resumenTexto(): string {
      return this.estado.ciclo === "abandonada"
        ? interpolar(this.t.resumenTextoAbandonada, {
            n: this.numEncontradas,
            total: this.totalObjetivos,
          })
        : this.celebracionTexto;
    },
    resumenEncontradasTexto(): string {
      return interpolar(this.t.resumenEncontradas, {
        n: this.numEncontradas,
        total: this.totalObjetivos,
      });
    },
    resumenTiempoTexto(): string {
      return interpolar(this.t.resumenTiempo, { tiempo: formatearTiempo(this.transcurridoMs) });
    },
    resumenPuntuacionTexto(): string {
      return interpolar(this.t.resumenPuntuacion, { puntos: this.puntuacionActual });
    },
    resumenPistasTexto(): string {
      return interpolar(this.t.resumenPistas, { n: this.estado.ayudas.pistasUsadas });
    },
    resumenReveladasTexto(): string {
      return interpolar(this.t.resumenReveladas, { n: this.estado.ayudas.reveladas });
    },
    penalizacionAyudas(): number {
      return (
        this.estado.ayudas.pistasUsadas * PUNTOS_POR_PISTA +
        this.estado.ayudas.reveladas * PUNTOS_POR_REVELADA +
        (this.estado.ayudas.solucionUsada ? PUNTOS_POR_SOLUCION : 0)
      );
    },
    resumenPenalizacionTexto(): string {
      return interpolar(this.t.resumenPenalizacion, { puntos: this.penalizacionAyudas });
    },
    puntuacionActual(): number {
      return calcularPuntuacion({
        encontradas: this.numEncontradas,
        transcurridoMs: this.transcurridoMs,
        ayudas: this.estado.ayudas,
      });
    },
    estadisticas() {
      return calcularEstadisticas(this.historial, fechaUtc(new Date()));
    },
    historialReciente(): readonly RegistroPartida[] {
      return [...this.historial].reverse().slice(0, 10);
    },
    logrosConEstado(): ReadonlyArray<{
      id: Logro;
      nombre: string;
      descripcion: string;
      desbloqueado: boolean;
    }> {
      return IDS_LOGROS.map((id) => ({
        id,
        nombre: this.t[CLAVES_LOGRO[id]],
        descripcion: this.t[CLAVES_LOGRO_DESC[id]],
        desbloqueado: this.logrosDesbloqueados.includes(id),
      }));
    },
    textoLogros(): string {
      return interpolar(this.t.logrosDesbloqueados, {
        n: this.logrosDesbloqueados.length,
        total: IDS_LOGROS.length,
      });
    },
    firmaPreferencias(): string {
      return `${this.tema ?? ""}|${this.sonidoActivo}|${this.idioma}`;
    },
    firmaInstantanea(): string {
      return JSON.stringify(this.datosInstantanea());
    },
  },
  watch: {
    async completada(ahora: boolean) {
      if (!ahora) return;
      if (this.estado.ciclo === "en_curso") {
        const resultado = completarPartida(this.estado);
        if (resultado.ok) this.estado = resultado.estado;
      }
      this.detenerTemporizador();
      this.reproductor?.reproducir("fin");
      this.anuncioFin = interpolar(this.t.anuncioFinCompletada, {
        n: this.numEncontradas,
        total: this.totalObjetivos,
      });
      // RF-88: el resumen recibe el foco para anunciarse y poder actuar con teclado.
      await this.$nextTick();
      (this.$refs.celebracion as HTMLElement | undefined)?.focus();
    },
    numEncontradas(ahora: number, antes: number) {
      if (ahora > antes) {
        this.reproductor?.reproducir("acierto");
        const ultima = this.estado.encontradas[this.estado.encontradas.length - 1];
        if (ultima) {
          this.anunciar(
            interpolar(this.t.anuncioEncontrada, {
              palabra: ultima.textoMostrado,
              n: ahora,
              total: this.totalObjetivos,
            }),
          );
        }
      }
      if (this.pistaCelda && esCeldaEncontrada(this.estado, this.pistaCelda)) this.pistaCelda = null;
    },
    "estado.ciclo"(ahora: string) {
      if (ahora !== "completada" && ahora !== "abandonada") return;
      if (ahora === "abandonada") this.anuncioFin = this.t.anuncioFinAbandonada;
      this.registrarCierre(ahora);
      this.detenerTemporizador();
    },
    firmaPreferencias() {
      this.guardarPreferenciasActuales();
    },
    firmaInstantanea() {
      this.guardarInstantaneaActual();
    },
  },
  methods: {
    etiquetaMotivo(motivo: MotivoEntrada): string {
      return this.t[CLAVES_MOTIVO[motivo]];
    },
    /** Reinicia la región viva para que un mensaje repetido vuelva a anunciarse. */
    anunciar(texto: string) {
      this.anuncio = "";
      void this.$nextTick().then(() => {
        this.anuncio = texto;
      });
    },
    /** Nombre accesible de cada celda: posición, letra y estado (RNF-17). */
    etiquetaCelda(fila: number, columna: number, letra: string): string {
      const base = interpolar(this.t.celdaPosicion, { fila: fila + 1, columna: columna + 1, letra });
      const estados: string[] = [];
      if (this.encontrada(fila, columna)) estados.push(this.t.celdaEncontrada);
      if (this.provisional(fila, columna)) estados.push(this.t.celdaProvisional);
      if (this.esPista(fila, columna)) estados.push(this.t.celdaPista);
      if (this.cursor.fila === fila && this.cursor.columna === columna) estados.push(this.t.celdaCursor);
      return estados.length === 0 ? base : `${base}, ${estados.join(", ")}`;
    },
    alternarTema() {
      const siguiente = this.esOscuro ? "light" : "dark";
      document.documentElement.dataset.theme = siguiente;
      this.tema = siguiente;
    },
    async abrirConfiguracion() {
      const parametros = parametrosDeNivel(this.nivel);
      this.borrador = {
        modo: this.modo,
        nivel: this.nivel,
        idioma: this.idioma,
        sonido: this.sonidoActivo,
        tema: this.tema ?? "",
        filas: this.opciones.filas,
        columnas: this.opciones.columnas,
        palabras: this.opciones.palabras || parametros.palabras,
        direcciones: [...this.opciones.direcciones],
        listaPropia: this.opciones.listaPropia,
      };
      this.errorConfiguracion = null;
      this.rechazosPropios = [];
      this.progresionAbierta = false;
      this.configuracionAbierta = true;
      await this.$nextTick();
      (this.$refs.configuracion as HTMLElement | undefined)?.focus();
    },
    cerrarConfiguracion() {
      this.configuracionAbierta = false;
      this.errorConfiguracion = null;
      this.rechazosPropios = [];
    },
    cambiarNivel() {
      const parametros = parametrosDeNivel(this.borrador.nivel);
      this.borrador.filas = parametros.filas;
      this.borrador.columnas = parametros.columnas;
      this.borrador.palabras = parametros.palabras;
      this.borrador.direcciones = [...parametros.direcciones];
    },
    alternarDireccion(direccion: Direccion) {
      const activas = new Set(this.borrador.direcciones);
      if (activas.has(direccion)) activas.delete(direccion);
      else activas.add(direccion);
      this.borrador.direcciones = DIRECCIONES_OCHO.filter((nombre) => activas.has(nombre));
    },
    aplicarTema(tema: "light" | "dark" | "") {
      if (tema === "") {
        delete document.documentElement.dataset.theme;
        this.tema = null;
      } else {
        document.documentElement.dataset.theme = tema;
        this.tema = tema;
      }
    },
    resolverErrorConfiguracion(error: unknown) {
      if (!esErrorGeneracion(error)) throw error;
      this.errorConfiguracion = {
        mensaje: error.message,
        detalle: error.detalle,
        accion: error.accionSugerida,
      };
    },
    empezarCon(datos: DatosPartida): boolean {
      const diccionario = obtenerDiccionario(this.categoriaId, datos.idioma);
      const compuesta = configuracionPersonalizada(
        {
          filas: datos.filas,
          columnas: datos.columnas,
          cantidadPalabras: datos.palabras,
          direcciones: datos.direcciones,
          listaPropia: datos.listaPropia,
          idioma: datos.idioma,
          semilla: datos.semilla,
          nivel: datos.nivel,
        },
        diccionario,
      );
      if (compuesta.rechazadas.length > 0) {
        this.rechazosPropios = compuesta.rechazadas;
        return false;
      }
      const configuracion = compuesta.configuracion;
      this.fijarPartida(generar(configuracion), datos, {
        palabras: configuracion.palabras,
        relleno: configuracion.relleno,
      });
      return true;
    },
    /** Instala una partida ya generada y reinicia selección, reloj y registro. */
    fijarPartida(partida: Partida, datos: DatosPartida, motor: ConfiguracionMotorGuardada) {
      this.palabrasMotor = [...motor.palabras];
      this.rellenoMotor = [...motor.relleno];
      this.estado = crearEstadoPartida(partida, {
        modo: datos.modo,
        pistasDisponibles: parametrosDeNivel(datos.nivel).pistasDisponibles,
      });
      this.modo = datos.modo;
      this.nivel = datos.nivel;
      this.idioma = datos.idioma;
      this.semilla = datos.semilla;
      this.opciones = {
        filas: datos.filas,
        columnas: datos.columnas,
        palabras: datos.palabras,
        direcciones: [...datos.direcciones],
        listaPropia: datos.listaPropia.join("\n"),
      };
      this.ancla = null;
      this.punteroId = null;
      this.origen = null;
      this.cursor = { fila: 0, columna: 0 };
      this.descartada = false;
      this.pistaCelda = null;
      this.avisoAyuda = "";
      this.anuncio = "";
      this.anuncioFin = "";
      this.partidaRegistrada = false;
      this.transcurridoMs = 0;
      this.iniciarTemporizador();
    },
    etiquetaMotivoAyuda(motivo: MotivoAyuda): string {
      return this.t[CLAVES_MOTIVO_AYUDA[motivo]];
    },
    cargarPreferenciasGuardadas() {
      if (!this.almacen) return;
      const leidas = cargarPreferencias(this.almacen);
      if (!leidas.ok) {
        if (leidas.motivo !== "ausente") this.avisoDatos = true;
        return;
      }
      this.aplicarPreferencias(leidas.valor);
    },
    aplicarPreferencias(preferencias: {
      apariencia: "light" | "dark" | "";
      sonido: boolean;
      idioma: Idioma;
    }) {
      this.idioma = preferencias.idioma;
      this.sonidoActivo = preferencias.sonido;
      if (preferencias.apariencia === "") {
        delete document.documentElement.dataset.theme;
        this.tema = null;
      } else {
        document.documentElement.dataset.theme = preferencias.apariencia;
        this.tema = preferencias.apariencia;
      }
    },
    guardarPreferenciasActuales() {
      if (!this.almacen) return;
      guardarPreferencias(this.almacen, {
        apariencia: this.tema ?? "",
        sonido: this.sonidoActivo,
        idioma: this.idioma,
      });
    },
    cargarProgresionGuardada() {
      if (!this.almacen) return;
      const historial = cargarHistorial(this.almacen);
      if (historial.ok) this.historial = historial.valor;
      else if (historial.motivo !== "ausente") this.avisoDatos = true;

      const logros = cargarLogros(this.almacen);
      if (logros.ok) this.logrosDesbloqueados = logros.valor;
      else if (logros.motivo !== "ausente") this.avisoDatos = true;
    },
    datosInstantanea(): Instantanea {
      return {
        configuracion: {
          idioma: this.idioma,
          categoriaId: this.categoriaId,
          nivel: this.nivel,
          modo: this.estado.modo,
          filas: this.opciones.filas,
          columnas: this.opciones.columnas,
          palabras: [...this.palabrasMotor],
          relleno: [...this.rellenoMotor],
          direcciones: [...this.opciones.direcciones],
          listaPropia: this.entradasPropias(this.opciones.listaPropia),
          semilla: this.semilla,
        },
        versionGenerador: this.estado.partida.versionGenerador,
        versionContenido: VERSION_CONTENIDO,
        estado: {
          ciclo: this.estado.ciclo,
          encontradas: this.estado.encontradas.map((colocacion) => colocacion.textoNormalizado),
          ayudas: this.estado.ayudas,
          intentos: this.estado.intentos,
          transcurridoMs: this.transcurridoMs,
        },
      };
    },
    guardarInstantaneaActual() {
      if (!this.almacen) return;
      guardarInstantanea(this.almacen, this.datosInstantanea());
    },
    /** Estado validado a partir de la instantánea, o null si no es restaurable. */
    partidaDesdeInstantanea(instantanea: Instantanea): EstadoPartida | null {
      const configuracion = instantanea.configuracion;
      try {
        // La categoría debe existir aunque el tablero se regenere desde sus palabras.
        obtenerDiccionario(configuracion.categoriaId, configuracion.idioma);
        const partida = generar({
          filas: configuracion.filas,
          columnas: configuracion.columnas,
          palabras: configuracion.palabras,
          relleno: configuracion.relleno,
          direcciones: configuracion.direcciones,
          semilla: configuracion.semilla,
        });
        if (partida.versionGenerador !== instantanea.versionGenerador) return null;

        const encontradas: Colocacion[] = [];
        for (const normalizado of instantanea.estado.encontradas) {
          const objetivo = partida.objetivos.find((candidato) => candidato.textoNormalizado === normalizado);
          if (!objetivo || encontradas.includes(objetivo)) return null;
          encontradas.push(objetivo);
        }
        if (instantanea.estado.ciclo === "completada" && encontradas.length !== partida.objetivos.length) {
          return null;
        }
        if (instantanea.estado.ayudas.reveladas > encontradas.length) return null;

        return {
          ...crearEstadoPartida(partida, {
            modo: configuracion.modo,
            ciclo: instantanea.estado.ciclo,
            ayudas: instantanea.estado.ayudas,
            intentos: instantanea.estado.intentos,
          }),
          encontradas,
        };
      } catch {
        return null;
      }
    },
    restaurarInstantanea(): boolean {
      if (!this.almacen) return false;
      const leida = cargarInstantanea(this.almacen);
      if (!leida.ok) {
        if (leida.motivo !== "ausente") this.avisoDatos = true;
        return false;
      }
      const estado = this.partidaDesdeInstantanea(leida.valor);
      if (!estado) {
        this.almacen.quitar(CLAVES.instantanea);
        this.avisoDatos = true;
        return false;
      }

      const configuracion = leida.valor.configuracion;
      this.categoriaId = configuracion.categoriaId;
      this.fijarPartida(
        estado.partida,
        {
          modo: configuracion.modo,
          nivel: configuracion.nivel,
          idioma: configuracion.idioma,
          filas: configuracion.filas,
          columnas: configuracion.columnas,
          palabras: configuracion.palabras.length,
          direcciones: configuracion.direcciones,
          listaPropia: configuracion.listaPropia,
          semilla: configuracion.semilla,
        },
        { palabras: configuracion.palabras, relleno: configuracion.relleno },
      );
      this.estado = estado;
      this.transcurridoMs = leida.valor.estado.transcurridoMs;
      this.partidaRegistrada = estado.ciclo === "completada" || estado.ciclo === "abandonada";
      this.detenerTemporizador();
      if (estado.ciclo === "en_curso") this.iniciarTemporizador();
      return true;
    },
    iniciarTemporizador() {
      this.detenerTemporizador();
      if (this.estado.ciclo !== "en_curso") return;
      this.ultimaMarca = Date.now();
      this.temporizador = window.setInterval(() => this.avanzarReloj(), INTERVALO_RELOJ_MS);
    },
    detenerTemporizador() {
      if (this.temporizador !== null) {
        window.clearInterval(this.temporizador);
        this.temporizador = null;
      }
      this.ultimaMarca = null;
    },
    /** Suma a la partida el tiempo real transcurrido desde la última marca. */
    sincronizarReloj() {
      if (this.ultimaMarca === null) return;
      const ahora = Date.now();
      this.transcurridoMs += Math.max(0, ahora - this.ultimaMarca);
      this.ultimaMarca = ahora;
    },
    avanzarReloj() {
      if (this.estado.ciclo !== "en_curso") {
        this.detenerTemporizador();
        return;
      }
      this.sincronizarReloj();
      this.comprobarFinTiempo();
    },
    comprobarFinTiempo() {
      if (!haExpirado(this.estado, this.transcurridoMs)) return;
      const resultado = this.completada ? completarPartida(this.estado) : abandonarPartida(this.estado);
      if (resultado.ok) this.estado = resultado.estado;
      this.detenerTemporizador();
    },
    pausar() {
      this.sincronizarReloj();
      const resultado = pausarPartida(this.estado);
      if (!resultado.ok) return;
      this.estado = resultado.estado;
      this.ancla = null;
      this.origen = null;
      this.punteroId = null;
      this.detenerTemporizador();
    },
    reanudar() {
      const resultado = reanudarPartida(this.estado);
      if (!resultado.ok) return;
      this.estado = resultado.estado;
      this.iniciarTemporizador();
    },
    abandonar() {
      this.sincronizarReloj();
      const resultado = abandonarPartida(this.estado);
      if (!resultado.ok) return;
      this.estado = resultado.estado;
      this.detenerTemporizador();
    },
    pedirPista() {
      const resultado = usarPista(this.estado);
      if (!resultado.ok) {
        this.avisoAyuda = this.etiquetaMotivoAyuda(resultado.motivo);
        return;
      }
      this.estado = resultado.estado;
      this.pistaCelda = resultado.colocacion?.inicio ?? null;
      this.avisoAyuda = "";
    },
    revelar() {
      const resultado = revelarPalabra(this.estado);
      if (!resultado.ok) {
        this.avisoAyuda = this.etiquetaMotivoAyuda(resultado.motivo);
        return;
      }
      this.estado = resultado.estado;
      this.avisoAyuda = "";
    },
    aplicarSolucion() {
      const resultado = mostrarSolucion(this.estado);
      if (!resultado.ok) {
        this.avisoAyuda = this.etiquetaMotivoAyuda(resultado.motivo);
        return;
      }
      this.estado = resultado.estado;
      this.avisoAyuda = "";
    },
    registrarCierre(resultado: "completada" | "abandonada") {
      if (this.partidaRegistrada) return;
      this.partidaRegistrada = true;
      this.historial = [
        ...this.historial,
        crearRegistro({
          estado: this.estado,
          categoria: this.categoriaId,
          nivel: this.nivel,
          idioma: this.idioma,
          resultado,
          transcurridoMs: this.transcurridoMs,
          fecha: new Date().toISOString(),
        }),
      ];
      if (this.almacen) guardarHistorial(this.almacen, this.historial);
      this.desbloquearLogros();
    },
    desbloquearLogros() {
      const nuevos = nuevosLogros(this.historial, fechaUtc(new Date()), this.logrosDesbloqueados);
      if (nuevos.length === 0) return;
      this.logrosDesbloqueados = [...this.logrosDesbloqueados, ...nuevos];
      if (this.almacen) guardarLogros(this.almacen, this.logrosDesbloqueados);
    },
    async abrirProgresion() {
      this.configuracionAbierta = false;
      this.progresionAbierta = true;
      await this.$nextTick();
      (this.$refs.progresion as HTMLElement | undefined)?.focus();
    },
    cerrarProgresion() {
      this.progresionAbierta = false;
    },
    empezarDesafio() {
      try {
        const diccionario = obtenerDiccionario(this.categoriaId, this.idioma);
        const desafio = configuracionDesafioDiario(diccionario, new Date());
        this.fijarPartida(
          generar(desafio.configuracion),
          {
            modo: "clasico",
            nivel: "normal",
            idioma: diccionario.idioma,
            filas: desafio.configuracion.filas,
            columnas: desafio.configuracion.columnas,
            palabras: desafio.configuracion.palabras.length,
            direcciones: desafio.configuracion.direcciones,
            listaPropia: [],
            semilla: desafio.semilla,
          },
          { palabras: desafio.configuracion.palabras, relleno: desafio.configuracion.relleno },
        );
        this.configuracionAbierta = false;
      } catch (error) {
        this.resolverErrorConfiguracion(error);
      }
    },
    etiquetaNivel(nivel: NivelDificultad): string {
      return this.t[CLAVES_NIVEL[nivel]];
    },
    etiquetaModoDe(modo: ModoJuego): string {
      return this.t[CLAVES_MODO[modo]];
    },
    etiquetaResultado(resultado: "completada" | "abandonada"): string {
      return resultado === "completada" ? this.t.resultadoCompletada : this.t.resultadoAbandonada;
    },
    etiquetaGrupoNivel(clave: string): string {
      const nivel = NIVELES.find((candidato) => candidato.id === clave);
      return nivel ? this.etiquetaNivel(nivel.id) : clave;
    },
    fechaCorta(iso: string): string {
      return iso.slice(0, 10);
    },
    tiempoTexto(milisegundos: number): string {
      return formatearTiempo(milisegundos);
    },
    textoTiempoMedio(): string {
      const media = this.estadisticas.tiempoMedio;
      if (!media) return this.t.sinDatos;
      return `${formatearTiempo(media.mediaMs)} · ${interpolar(this.t.tiempoMedio, { n: media.n })}`;
    },
    textoPrecision(): string {
      const valor = this.estadisticas.precision;
      if (!valor) return this.t.sinDatos;
      return `${valor.porcentaje} % · ${interpolar(this.t.precisionSeleccion, {
        aciertos: valor.aciertos,
        intentos: valor.intentos,
      })}`;
    },
    entradasPropias(texto: string): readonly string[] {
      return texto
        .split(/\r?\n/)
        .map((linea) => linea.trim())
        .filter((linea) => linea.length > 0);
    },
    aplicarConfiguracion() {
      this.errorConfiguracion = null;
      this.rechazosPropios = [];
      const borrador = this.borrador;
      try {
        const empezada = this.empezarCon({
          modo: borrador.modo,
          nivel: borrador.nivel,
          idioma: borrador.idioma,
          filas: borrador.filas,
          columnas: borrador.columnas,
          palabras: borrador.palabras,
          direcciones: borrador.direcciones,
          listaPropia: this.entradasPropias(borrador.listaPropia),
          semilla: this.semilla + 1,
        });
        if (!empezada) return;
        this.sonidoActivo = borrador.sonido;
        this.aplicarTema(borrador.tema);
        this.configuracionAbierta = false;
        this.rechazosPropios = [];
      } catch (error) {
        this.resolverErrorConfiguracion(error);
      }
    },
    encontrada(fila: number, columna: number): boolean {
      return esCeldaEncontrada(this.estado, { fila, columna });
    },
    /** Geometría compartida con la exportación (RF-80); expuesta a la plantilla. */
    posicionDeLetra,
    esPista(fila: number, columna: number): boolean {
      return this.pistaCelda?.fila === fila && this.pistaCelda.columna === columna;
    },
    provisional(fila: number, columna: number): boolean {
      return this.estado.provisional.some((celda) => celda.fila === fila && celda.columna === columna);
    },
    async nuevaPartida() {
      this.errorConfiguracion = null;
      this.rechazosPropios = [];
      try {
        const empezada = this.empezarCon({
          modo: this.modo,
          nivel: this.nivel,
          idioma: this.idioma,
          filas: this.opciones.filas,
          columnas: this.opciones.columnas,
          palabras: this.opciones.palabras,
          direcciones: this.opciones.direcciones,
          listaPropia: this.entradasPropias(this.opciones.listaPropia),
          semilla: this.semilla + 1,
        });
        if (!empezada) this.abrirConfiguracion();
      } catch (error) {
        this.resolverErrorConfiguracion(error);
        this.abrirConfiguracion();
      }
      // El foco estaba en la celebración, que desaparece: vuelve al control estable.
      await this.$nextTick();
      (this.$refs.botonNueva as HTMLButtonElement | undefined)?.focus();
    },
    /** Descarga el SVG autónomo del estado actual (RF-80, RF-83). */
    exportarSvg() {
      const contenido = svgAutonomo(this.estado, {
        titulo: `${this.t.marca} · ${this.categoria.nombre}`,
        lista: this.t.palabras,
      });
      const url = URL.createObjectURL(new Blob([contenido], { type: "image/svg+xml" }));
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = `lexigrid-${this.categoria.id}.svg`;
      document.body.append(enlace);
      enlace.click();
      enlace.remove();
      // La descarga ya está en marcha; se libera en el siguiente turno del bucle.
      setTimeout(() => URL.revokeObjectURL(url), 0);
    },
    /** Monta la hoja de impresión de la variante y abre el diálogo del navegador (RF-81/82). */
    async imprimir(variante: VarianteImpresion) {
      this.varianteImpresion = variante;
      await this.$nextTick();
      window.print();
    },
    async verTablero() {
      this.descartada = true;
      await this.$nextTick();
      (this.$refs.tablero as SVGSVGElement | undefined)?.focus();
    },
    celdaDeEvento(evento: PointerEvent): Coordenada | null {
      const caja = (evento.currentTarget as SVGSVGElement).getBoundingClientRect();
      return celdaDePunto(caja, this.tablero.filas, this.tablero.columnas, evento.clientX, evento.clientY);
    },
    punteroBaja(evento: PointerEvent) {
      if (evento.button !== 0 || !this.seleccionable) return;
      const celda = this.celdaDeEvento(evento);
      if (!celda) return;

      this.punteroId = evento.pointerId;
      this.origen = celda;
      this.estado = iniciarSeleccion(this.estado, [celda]);
      // jsdom no implementa la captura; en navegador mantiene el arrastre sobre el tablero.
      (evento.currentTarget as SVGSVGElement).setPointerCapture?.(evento.pointerId);
    },
    punteroMueve(evento: PointerEvent) {
      if (this.punteroId === null || evento.pointerId !== this.punteroId) return;
      // RF-32: durante el arrastre el tablero no desplaza la página.
      evento.preventDefault();
      if (!this.origen) return;

      const celda = this.celdaDeEvento(evento);
      if (!celda) return;
      const trayectoria = trayectoriaRecta(this.origen, celda);
      if (trayectoria) this.estado = iniciarSeleccion(this.estado, trayectoria);
    },
    punteroArriba(evento: PointerEvent) {
      if (this.punteroId === null || evento.pointerId !== this.punteroId) return;

      const origen = this.origen;
      this.punteroId = null;
      this.origen = null;
      (evento.currentTarget as SVGSVGElement).releasePointerCapture?.(evento.pointerId);
      if (!origen) return;

      const celda = this.celdaDeEvento(evento);
      if (!celda) {
        this.ancla = null;
        this.estado = cancelarSeleccion(this.estado);
        return;
      }
      if (this.estado.provisional.length > 1 || !mismaCelda(celda, origen)) {
        this.ancla = null;
        this.cerrarSeleccion(this.estado.provisional);
        return;
      }
      this.confirmar(celda);
    },
    punteroCancelado(evento: PointerEvent) {
      if (this.punteroId === null || evento.pointerId !== this.punteroId) return;
      this.descartarSeleccion();
    },
    capturaPerdida(evento: PointerEvent) {
      if (this.punteroId === null || evento.pointerId !== this.punteroId) return;
      this.descartarSeleccion();
    },
    descartarSeleccion() {
      this.punteroId = null;
      this.origen = null;
      this.ancla = null;
      this.estado = cancelarSeleccion(this.estado);
    },
    /** Cierra la trayectoria y anuncia el resultado (RNF-23). */
    cerrarSeleccion(trayectoria: Trayectoria) {
      const antes = this.estado.encontradas.length;
      this.estado = completarSeleccionConIntento(this.estado, trayectoria);
      if (this.estado.ciclo === "en_curso" && this.estado.encontradas.length === antes) {
        this.anunciar(this.t.anuncioError);
      }
    },
    /** Toque o Enter sobre una celda: abre el inicio o cierra la palabra desde el ancla. */
    confirmar(celda: Coordenada) {
      if (!this.seleccionable) return;
      const ancla = this.ancla;
      if (!ancla) {
        this.ancla = celda;
        this.estado = iniciarSeleccion(this.estado, [celda]);
        return;
      }
      if (mismaCelda(ancla, celda)) {
        this.ancla = null;
        this.estado = cancelarSeleccion(this.estado);
        return;
      }

      const trayectoria = trayectoriaRecta(ancla, celda);
      this.ancla = trayectoria ? null : celda;
      if (trayectoria) this.cerrarSeleccion(trayectoria);
      else this.estado = iniciarSeleccion(this.estado, [celda]);
    },
    teclaPresionada(evento: KeyboardEvent) {
      const paso = PASOS_TECLA[evento.key];
      if (paso) {
        evento.preventDefault();
        this.moverCursor(paso.fila, paso.columna);
        return;
      }
      if (evento.key === "Enter" || evento.key === " ") {
        evento.preventDefault();
        this.confirmar(this.cursor);
      }
    },
    moverCursor(pasoFila: number, pasoColumna: number) {
      this.cursor = {
        fila: Math.min(this.tablero.filas - 1, Math.max(0, this.cursor.fila + pasoFila)),
        columna: Math.min(this.tablero.columnas - 1, Math.max(0, this.cursor.columna + pasoColumna)),
      };

      const ancla = this.ancla;
      if (!ancla) return;
      const trayectoria = trayectoriaRecta(ancla, this.cursor);
      if (trayectoria) this.estado = iniciarSeleccion(this.estado, trayectoria);
    },
  },
});
</script>

<template>
  <main class="partida">
    <header class="cabecera">
      <h1 class="marca">
        <svg class="marca-logo" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
          <rect class="logo-fondo" x="0.5" y="0.5" width="31" height="31" rx="7" />
          <rect class="logo-celda" x="13" y="6" width="5.5" height="5.5" rx="1.2" />
          <rect class="logo-celda" x="20" y="6" width="5.5" height="5.5" rx="1.2" />
          <rect class="logo-celda" x="13" y="13" width="5.5" height="5.5" rx="1.2" />
          <rect class="logo-celda" x="20" y="13" width="5.5" height="5.5" rx="1.2" />
          <rect class="logo-acento" x="6" y="6" width="5.5" height="5.5" rx="1.2" />
          <rect class="logo-acento" x="6" y="13" width="5.5" height="5.5" rx="1.2" />
          <rect class="logo-acento" x="6" y="20" width="5.5" height="5.5" rx="1.2" />
          <rect class="logo-acento" x="13" y="20" width="5.5" height="5.5" rx="1.2" />
          <rect class="logo-acento" x="20" y="20" width="5.5" height="5.5" rx="1.2" />
        </svg>
        <span>LEXIGRID</span>
      </h1>
      <div class="acciones-cabecera">
        <div class="control">
          <button
            class="boton boton-icono"
            type="button"
            :aria-label="etiquetaTema"
            aria-describedby="tooltip-tema"
            @click="alternarTema"
          >
            <Icono :nombre="esOscuro ? 'claro' : 'oscuro'" />
          </button>
          <span id="tooltip-tema" class="tooltip" role="tooltip">
            {{ t.tooltipTema }}
          </span>
        </div>
        <div class="control">
          <button
            class="boton boton-icono"
            type="button"
            :aria-label="t.configurar"
            aria-describedby="tooltip-configurar"
            @click="abrirConfiguracion"
          >
            <Icono nombre="ajustes" />
          </button>
          <span id="tooltip-configurar" class="tooltip" role="tooltip">
            {{ t.tooltipConfigurar }}
          </span>
        </div>
        <div class="control">
          <button
            class="boton boton-icono"
            type="button"
            :aria-label="t.desafioDiario"
            aria-describedby="tooltip-desafio"
            @click="empezarDesafio"
          >
            <Icono nombre="desafio" />
          </button>
          <span id="tooltip-desafio" class="tooltip" role="tooltip">
            {{ t.tooltipDesafio }}
          </span>
        </div>
        <div class="control">
          <button
            class="boton boton-icono"
            type="button"
            :aria-label="t.progresion"
            aria-describedby="tooltip-progresion"
            @click="abrirProgresion"
          >
            <Icono nombre="progreso" />
          </button>
          <span id="tooltip-progresion" class="tooltip" role="tooltip">
            {{ t.tooltipProgresion }}
          </span>
        </div>
      </div>
    </header>

    <p v-if="avisoDatos" class="aviso-datos" role="status">
      {{ t.avisoDatos }}
      <button class="boton boton-en-linea" type="button" @click="avisoDatos = false">
        {{ t.cerrarAviso }}
      </button>
    </p>

    <div class="juego">
      <section class="zona-tablero" aria-labelledby="categoria-titulo">
        <div class="titulo-categoria">
          <h2 id="categoria-titulo">{{ categoria.nombre }}</h2>
          <p>{{ intro }}</p>
          <p class="modo-activo">{{ etiquetaModo }} · {{ reglaModo }}</p>
          <details class="instrucciones">
            <summary>{{ t.instrucciones }}</summary>
            <ul>
              <li>{{ t.instruccionesObjetivo }}</li>
              <li>{{ t.instruccionesTeclado }}</li>
              <li>{{ t.instruccionesToque }}</li>
            </ul>
          </details>
          <p
            v-if="tiempoVisible"
            class="temporizador"
            :class="{ urgente: contrarrelojUrgente }"
            :aria-label="t.tiempoPartida"
          >
            <span class="temporizador-cifra">{{ tiempoTextoVisible }}</span>
          </p>
          <p v-if="!seleccionable" class="estado-pausa" role="status">{{ t.partidaPausada }}</p>
        </div>
        <svg
          ref="tablero"
          class="tablero"
          :viewBox="viewBox"
          role="application"
          :aria-label="t.tableroEtiqueta"
          :aria-activedescendant="idCursor"
          tabindex="0"
          style="touch-action: none;"
          @pointerdown="punteroBaja"
          @pointermove="punteroMueve"
          @pointerup="punteroArriba"
          @pointercancel="punteroCancelado"
          @lostpointercapture="capturaPerdida"
          @keydown="teclaPresionada"
        >
          <g v-for="(fila, indiceFila) in tablero.celdas" :key="indiceFila">
            <text
              v-for="(letra, indiceColumna) in fila"
              :id="`celda-${indiceFila}-${indiceColumna}`"
              :key="indiceColumna"
              :aria-label="etiquetaCelda(indiceFila, indiceColumna, letra)"
              class="celda"
              :class="{
                encontrada: encontrada(indiceFila, indiceColumna),
                provisional: provisional(indiceFila, indiceColumna),
                pista: esPista(indiceFila, indiceColumna),
                cursor: cursor.fila === indiceFila && cursor.columna === indiceColumna,
              }"
              :x="posicionDeLetra(indiceFila, indiceColumna).x"
              :y="posicionDeLetra(indiceFila, indiceColumna).y"
              text-anchor="middle"
              font-size="0.7"
            >
              {{ letra }}
            </text>
          </g>
        </svg>
        <div class="controles">
          <div class="control">
            <button
              ref="botonNueva"
              class="boton boton-ancho"
              type="button"
              aria-describedby="tooltip-nueva"
              @click="nuevaPartida"
            >
              <Icono nombre="nueva" />
              <span>{{ t.nuevaPartida }}</span>
            </button>
            <span id="tooltip-nueva" class="tooltip" role="tooltip">
              {{ t.tooltipNueva }}
            </span>
          </div>
        </div>

        <fieldset class="controles-exportacion">
          <legend class="visualmente-oculto">{{ t.seccionExportacion }}</legend>
          <button class="boton" type="button" @click="exportarSvg">
            <Icono nombre="descargar" />
            <span>{{ t.exportarSvg }}</span>
          </button>
          <button class="boton" type="button" @click="imprimir('sin-solucion')">
            <Icono nombre="imprimir" />
            <span>{{ t.imprimirSinSolucion }}</span>
          </button>
          <button class="boton" type="button" @click="imprimir('con-solucion')">
            <Icono nombre="imprimir" />
            <span>{{ t.imprimirConSolucion }}</span>
          </button>
        </fieldset>

        <div class="controles-gestion">
          <div v-if="seleccionable" class="control">
            <button
              class="boton"
              type="button"
              :aria-label="t.pausar"
              aria-describedby="tooltip-pausar"
              @click="pausar"
            >
              <Icono nombre="pausa" />
              <span>{{ t.pausar }}</span>
            </button>
            <span id="tooltip-pausar" class="tooltip" role="tooltip">
              {{ t.tooltipPausar }}
            </span>
          </div>
          <div v-else-if="estado.ciclo === 'pausada'" class="control">
            <button
              class="boton"
              type="button"
              :aria-label="t.reanudar"
              aria-describedby="tooltip-reanudar"
              @click="reanudar"
            >
              <Icono nombre="reanudar" />
              <span>{{ t.reanudar }}</span>
            </button>
            <span id="tooltip-reanudar" class="tooltip" role="tooltip">
              {{ t.tooltipReanudar }}
            </span>
          </div>
          <div class="control">
            <button
              class="boton"
              type="button"
              :aria-label="t.reiniciar"
              aria-describedby="tooltip-reiniciar"
              @click="nuevaPartida"
            >
              <Icono nombre="nueva" />
              <span>{{ t.reiniciar }}</span>
            </button>
            <span id="tooltip-reiniciar" class="tooltip" role="tooltip">
              {{ t.tooltipReiniciar }}
            </span>
          </div>
          <div class="control">
            <button
              class="boton"
              type="button"
              :aria-label="t.abandonar"
              aria-describedby="tooltip-abandonar"
              :disabled="partidaFinal"
              @click="abandonar"
            >
              <Icono nombre="abandonar" />
              <span>{{ t.abandonar }}</span>
            </button>
            <span id="tooltip-abandonar" class="tooltip" role="tooltip">
              {{ t.tooltipAbandonar }}
            </span>
          </div>
        </div>

        <fieldset class="controles-ayuda">
          <legend class="visualmente-oculto">{{ t.ayudas }}</legend>
          <div class="control">
            <button
              class="boton"
              type="button"
              :aria-label="t.pista"
              aria-describedby="tooltip-pista"
              :disabled="!seleccionable || pistasRestantes === 0"
              @click="pedirPista"
            >
              <span>{{ t.pista }}</span>
              <span class="contador">{{ pistasTexto }}</span>
            </button>
            <span id="tooltip-pista" class="tooltip" role="tooltip">
              {{ t.tooltipPista }}
            </span>
          </div>
          <div class="control">
            <button
              class="boton"
              type="button"
              :aria-label="t.revelar"
              aria-describedby="tooltip-revelar"
              :disabled="!seleccionable || !hayPendientes"
              @click="revelar"
            >
              <span>{{ t.revelar }}</span>
            </button>
            <span id="tooltip-revelar" class="tooltip" role="tooltip">
              {{ t.tooltipRevelar }}
            </span>
          </div>
          <div class="control">
            <button
              class="boton"
              type="button"
              :aria-label="t.solucion"
              aria-describedby="tooltip-solucion"
              :disabled="!seleccionable || !hayPendientes"
              @click="aplicarSolucion"
            >
              <span>{{ t.solucion }}</span>
            </button>
            <span id="tooltip-solucion" class="tooltip" role="tooltip">
              {{ t.tooltipSolucion }}
            </span>
          </div>
          <p class="ayuda-ayudas">{{ t.ayudasAyuda }}</p>
        </fieldset>
        <p v-if="avisoAyuda" class="aviso-ayuda" role="alert">{{ avisoAyuda }}</p>
      </section>

      <aside class="panel" aria-labelledby="palabras-titulo">
        <h2 id="palabras-titulo">{{ t.palabras }}</h2>
        <div class="progreso">
          <p id="progreso-texto" class="progreso-texto" aria-live="polite">
            <span class="progreso-cifra">{{ numEncontradas }}</span>
            {{ progresoResto }}
          </p>
          <div
            class="progreso-pista"
            role="progressbar"
            aria-labelledby="progreso-texto"
            aria-valuemin="0"
            :aria-valuemax="totalObjetivos"
            :aria-valuenow="numEncontradas"
          >
            <span class="progreso-relleno" :style="{ transform: `scaleX(${proporcion})` }"></span>
          </div>
        </div>
        <ul class="objetivos">
          <li
            v-for="objetivo in objetivosConEstado"
            :key="objetivo.texto"
            class="objetivo"
            :class="{ encontrada: objetivo.encontrada }"
          >
            <Icono v-if="objetivo.encontrada" nombre="encontrada" />
            <span class="objetivo-texto">{{ objetivo.texto }}</span>
            <span v-if="objetivo.encontrada" class="visualmente-oculto"> {{ t.encontrada }}</span>
          </li>
        </ul>
      </aside>
    </div>
    <p id="anuncio" class="visualmente-oculto" aria-live="polite" aria-atomic="true">{{ anuncio }}</p>
    <p id="anuncio-fin" class="visualmente-oculto" aria-live="assertive" aria-atomic="true">
      {{ anuncioFin }}
    </p>
  </main>

  <!-- Hoja de impresión oculta en pantalla; su propio estilo la muestra en @media print. -->
  <div v-if="hojaImpresionHtml" class="hoja-impresion" v-html="hojaImpresionHtml"></div>

  <section
    v-if="configuracionAbierta"
    ref="configuracion"
    class="configuracion"
    role="dialog"
    aria-modal="true"
    aria-labelledby="configuracion-titulo"
    tabindex="-1"
  >
    <form class="configuracion-panel" @submit.prevent="aplicarConfiguracion">
      <div class="configuracion-cabecera">
        <h2 id="configuracion-titulo">{{ t.configuracionTitulo }}</h2>
        <button class="boton" type="button" @click="cerrarConfiguracion">{{ t.cerrar }}</button>
      </div>

      <div class="configuracion-cuerpo">
        <fieldset class="grupo">
          <legend>{{ t.modo }}</legend>
          <label v-for="opcion in opcionesModos" :key="opcion.valor" class="opcion">
            <input v-model="borrador.modo" type="radio" name="modo" :value="opcion.valor">
            <span>{{ opcion.etiqueta }}</span>
          </label>
          <p class="ayuda">{{ reglaBorradorModo }}</p>
        </fieldset>

        <fieldset class="grupo">
          <legend>{{ t.nivel }}</legend>
          <select v-model="borrador.nivel" @change="cambiarNivel">
            <option v-for="opcion in opcionesNiveles" :key="opcion.valor" :value="opcion.valor">
              {{ opcion.etiqueta }}
            </option>
          </select>
        </fieldset>

        <fieldset class="grupo">
          <legend>{{ t.dimensiones }}</legend>
          <div class="campos">
            <label>
              <span>{{ t.filas }}</span>
              <input v-model.number="borrador.filas" type="number" min="7" max="20">
            </label>
            <label>
              <span>{{ t.columnas }}</span>
              <input v-model.number="borrador.columnas" type="number" min="7" max="20">
            </label>
            <label>
              <span>{{ t.cantidadPalabras }}</span>
              <input v-model.number="borrador.palabras" type="number" min="1" max="30">
            </label>
          </div>
        </fieldset>

        <fieldset class="grupo">
          <legend>{{ t.direcciones }}</legend>
          <div class="direcciones">
            <label v-for="direccion in direccionesDisponibles" :key="direccion" class="opcion">
              <input
                type="checkbox"
                :checked="borrador.direcciones.includes(direccion)"
                @change="alternarDireccion(direccion)"
              >
              <span>{{ direccion }}</span>
            </label>
          </div>
          <p class="ayuda">{{ t.direccionesAyuda }}</p>
        </fieldset>

        <fieldset class="grupo">
          <legend>{{ t.listaPropia }}</legend>
          <textarea v-model="borrador.listaPropia" rows="4"></textarea>
          <p class="ayuda">{{ t.listaPropiaAyuda }}</p>
        </fieldset>

        <fieldset class="grupo">
          <legend>{{ t.preferencias }}</legend>
          <div class="campos">
            <label>
              <span>{{ t.apariencia }}</span>
              <select v-model="borrador.tema">
                <option value="">{{ t.aparienciaSistema }}</option>
                <option value="light">{{ t.aparienciaClaro }}</option>
                <option value="dark">{{ t.aparienciaOscuro }}</option>
              </select>
            </label>
            <label class="opcion">
              <input v-model="borrador.sonido" type="checkbox">
              <span>{{ t.sonido }}</span>
            </label>
            <label>
              <span>{{ t.idiomaInterfaz }}</span>
              <select v-model="borrador.idioma">
                <option value="es">Español</option>
                <option value="en">English</option>
              </select>
            </label>
          </div>
        </fieldset>

        <div v-if="errorConfiguracion" class="mensaje-error" role="alert">
          <p class="mensaje-error-titulo">{{ t.errorTitulo }}</p>
          <p>{{ errorConfiguracion.detalle }}</p>
          <p>{{ errorConfiguracion.accion }}</p>
        </div>

        <div v-if="rechazosPropios.length > 0" class="mensaje-error" role="alert">
          <p class="mensaje-error-titulo">{{ t.rechazosTitulo }}</p>
          <ul>
            <li v-for="rechazo in rechazosPropios" :key="`${rechazo.motivo}:${rechazo.texto}`">
              <strong>{{ rechazo.texto }}</strong>: {{ etiquetaMotivo(rechazo.motivo) }}
            </li>
          </ul>
        </div>
      </div>

      <div class="configuracion-acciones">
        <button class="boton" type="button" @click="cerrarConfiguracion">{{ t.cancelar }}</button>
        <button class="boton boton-primario" type="submit">{{ t.empezar }}</button>
      </div>
    </form>
  </section>

  <section
    v-if="resumenVisible"
    ref="celebracion"
    class="celebracion"
    role="dialog"
    aria-labelledby="celebracion-titulo"
    aria-describedby="celebracion-texto"
    tabindex="-1"
  >
    <div class="celebracion-panel">
      <p class="celebracion-eyebrow">{{ resumenRotulo }}</p>
      <h2 id="celebracion-titulo">{{ resumenTitulo }}</h2>
      <p id="celebracion-texto">{{ resumenTexto }}</p>
      <ul class="resumen">
        <li>{{ resumenEncontradasTexto }}</li>
        <li>{{ resumenTiempoTexto }}</li>
        <li>{{ resumenPuntuacionTexto }}</li>
        <li>{{ resumenPistasTexto }}</li>
        <li>{{ resumenReveladasTexto }}</li>
        <li>{{ resumenPenalizacionTexto }}</li>
        <li v-if="estado.ayudas.solucionUsada">{{ t.resumenSolucion }}</li>
      </ul>
      <div class="celebracion-acciones">
        <button class="boton boton-primario" type="button" @click="nuevaPartida">
          {{ t.nuevaPartida }}
        </button>
        <button class="boton" type="button" @click="verTablero">{{ t.verTablero }}</button>
      </div>
    </div>
  </section>

  <section
    v-if="progresionAbierta"
    ref="progresion"
    class="configuracion"
    role="dialog"
    aria-modal="true"
    aria-labelledby="progresion-titulo"
    tabindex="-1"
  >
    <div class="configuracion-panel">
      <div class="configuracion-cabecera">
        <h2 id="progresion-titulo">{{ t.progresion }}</h2>
        <button class="boton" type="button" @click="cerrarProgresion">{{ t.cerrar }}</button>
      </div>

      <section class="progresion-seccion" aria-labelledby="historial-titulo">
        <h3 id="historial-titulo">{{ t.historial }}</h3>
        <p v-if="historial.length === 0">{{ t.sinPartidas }}</p>
        <ol v-else class="historial">
          <li v-for="(registro, indice) in historialReciente" :key="`${registro.fecha}-${indice}`">
            <strong>{{ fechaCorta(registro.fecha) }}</strong>
            · {{ etiquetaModoDe(registro.modo) }}
            · {{ etiquetaNivel(registro.nivel) }}
            · {{ registro.categoria }}
            · {{ etiquetaResultado(registro.resultado) }}
            · {{ tiempoTexto(registro.tiempoMs) }}
            · {{ registro.puntuacion }} {{ t.puntosSufijo }}
          </li>
        </ol>
      </section>

      <section class="progresion-seccion" aria-labelledby="estadisticas-titulo">
        <h3 id="estadisticas-titulo">{{ t.estadisticas }}</h3>
        <dl class="estadisticas">
          <div>
            <dt>{{ t.partidas }}</dt>
            <dd>{{ estadisticas.partidas }}</dd>
          </div>
          <div>
            <dt>{{ t.completadas }}</dt>
            <dd>{{ estadisticas.completadas }}</dd>
          </div>
          <div>
            <dt>{{ t.abandonadas }}</dt>
            <dd>{{ estadisticas.abandonadas }}</dd>
          </div>
          <div>
            <dt>{{ t.mejorPuntuacion }}</dt>
            <dd>{{ estadisticas.mejorPuntuacion ? estadisticas.mejorPuntuacion.valor : t.sinDatos }}</dd>
          </div>
          <div>
            <dt>{{ t.mejorTiempo }}</dt>
            <dd>
              {{ estadisticas.mejorTiempo ? tiempoTexto(estadisticas.mejorTiempo.valor) : t.sinDatos }}
            </dd>
          </div>
          <div>
            <dt>{{ t.tiempoMedioEtiqueta }}</dt>
            <dd>{{ textoTiempoMedio() }}</dd>
          </div>
          <div>
            <dt>{{ t.precisionEtiqueta }}</dt>
            <dd>{{ textoPrecision() }}</dd>
          </div>
          <div>
            <dt>{{ t.rachaActual }}</dt>
            <dd>{{ estadisticas.rachas.actual }}</dd>
          </div>
          <div>
            <dt>{{ t.mejorRacha }}</dt>
            <dd>{{ estadisticas.rachas.mejor }}</dd>
          </div>
          <div v-if="estadisticas.partidas > 0">
            <dt>{{ t.ayudasUsadas }}</dt>
            <dd>
              {{ estadisticas.ayudas.pistas }} / {{ estadisticas.ayudas.reveladas }} /
              {{ estadisticas.ayudas.soluciones }}
            </dd>
          </div>
        </dl>

        <h4>{{ t.porCategoria }}</h4>
        <p v-if="estadisticas.porCategoria.length === 0">{{ t.sinDatos }}</p>
        <ul v-else class="grupos">
          <li v-for="grupo in estadisticas.porCategoria" :key="grupo.clave">
            {{ grupo.clave }} · {{ grupo.partidas }} {{ t.partidas }} ·
            {{ grupo.completadas }} {{ t.completadas }} · {{ t.mejorPuntuacion }}:
            {{ grupo.mejorPuntuacion }}
          </li>
        </ul>

        <h4>{{ t.porDificultad }}</h4>
        <p v-if="estadisticas.porNivel.length === 0">{{ t.sinDatos }}</p>
        <ul v-else class="grupos">
          <li v-for="grupo in estadisticas.porNivel" :key="grupo.clave">
            {{ etiquetaGrupoNivel(grupo.clave) }} · {{ grupo.partidas }} {{ t.partidas }} ·
            {{ grupo.completadas }} {{ t.completadas }} · {{ t.mejorPuntuacion }}:
            {{ grupo.mejorPuntuacion }}
          </li>
        </ul>
      </section>

      <section class="progresion-seccion" aria-labelledby="logros-titulo">
        <h3 id="logros-titulo">{{ t.logros }}</h3>
        <p>{{ textoLogros }}</p>
        <ul class="logros">
          <li v-for="logro in logrosConEstado" :key="logro.id" :class="{ desbloqueado: logro.desbloqueado }">
            <strong>{{ logro.nombre }}</strong>: {{ logro.descripcion }}
            <span class="logro-estado">
              {{ logro.desbloqueado ? t.desbloqueado : t.bloqueado }}
            </span>
          </li>
        </ul>
      </section>
    </div>
  </section>
</template>

<style scoped>
.partida {
  margin: 0 auto;
  max-width: 68rem;
  padding: clamp(1rem, 3vw, 2rem);
}

.cabecera {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--lexi-borde);
}

.acciones-cabecera {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 0.5rem;
  max-width: 100%;
}

/* RNF-25: bajo ampliación extrema la cabecera pasa a dos filas y no desborda. */
@media (max-width: 19rem) {
  .cabecera {
    flex-wrap: wrap;
    row-gap: 0.5rem;
  }
}

.marca {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  min-width: 0;
  margin: 0;
  font-size: clamp(1.25rem, 4vw, 1.5rem);
  font-weight: 600;
  letter-spacing: 0.08em;
}

.marca-logo {
  flex: none;
  width: 2rem;
  height: 2rem;
}

.logo-fondo {
  fill: var(--lexi-logo-fondo);
}

.logo-celda {
  fill: var(--lexi-logo-celda);
}

.logo-acento {
  fill: var(--lexi-logo-acento);
}

.juego {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: clamp(1rem, 3vw, 1.75rem);
  margin-top: clamp(1rem, 3vw, 1.75rem);
}

@media (min-width: 54rem) {
  .juego {
    grid-template-columns: minmax(0, 1fr) minmax(0, 19rem);
    align-items: start;
  }

  .panel {
    position: sticky;
    top: 1.5rem;
  }
}

.zona-tablero {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  min-width: 0;
}

.titulo-categoria h2 {
  margin: 0;
  font-size: clamp(1.15rem, 2.5vw, 1.4rem);
  font-weight: 600;
}

.titulo-categoria p {
  max-width: 40rem;
  margin: 0.25rem 0 0;
  color: var(--lexi-texto-suave);
  font-size: 0.95rem;
}

.titulo-categoria .modo-activo {
  color: var(--lexi-texto-suave);
  font-size: 0.85rem;
}

.instrucciones {
  margin: 0.5rem 0 0;
  color: var(--lexi-texto-suave);
  font-size: 0.9rem;
}

.instrucciones summary {
  min-height: 1.5rem;
  color: var(--lexi-texto);
  font-weight: 600;
  cursor: pointer;
}

.instrucciones summary:focus-visible {
  outline: 2px solid var(--lexi-foco);
  outline-offset: 2px;
}

.instrucciones ul {
  display: grid;
  gap: 0.2rem;
  margin: 0.35rem 0 0;
  padding-left: 1.1rem;
  line-height: 1.35;
}

.tablero {
  display: block;
  width: 100%;
  max-width: 34rem;
  height: auto;
  background: var(--lexi-superficie);
  border: 1px solid var(--lexi-borde);
  border-radius: 0.5rem;
  font-family: var(--lexi-fuente-letras);
  user-select: none;
}

.tablero:focus-visible {
  outline: 2px solid var(--lexi-foco);
  outline-offset: 2px;
}

.celda {
  fill: var(--lexi-letra);
  transition: fill var(--lexi-duracion-micro) var(--lexi-curva-suave);
}

.celda.encontrada {
  fill: var(--lexi-encontrada-1);
  font-weight: 700;
  /* RNF-18: subrayado sólido además del color. */
  text-decoration: underline;
  text-decoration-thickness: 0.08em;
}

.celda.pista {
  /* RNF-18: la pista usa subrayado punteado, distinto del encontrado. */
  text-decoration: underline dotted;
  text-decoration-thickness: 0.08em;
}

.celda.provisional {
  fill: var(--lexi-provisional);
  font-weight: 700;
  /* RNF-18: doble subrayado, distinto del encontrado y del cursor. */
  text-decoration: underline double;
  text-decoration-thickness: 0.08em;
}

.tablero:focus .celda.cursor {
  fill: var(--lexi-foco);
  /* RNF-18: el cursor se distingue por contorno discontinuo, no solo por color. */
  stroke: var(--lexi-foco);
  stroke-width: 0.05;
  stroke-dasharray: 0.12 0.08;
  paint-order: stroke;
}

.controles {
  display: flex;
}

.controles-gestion,
.controles-ayuda,
.controles-exportacion {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.controles-ayuda,
.controles-exportacion {
  min-width: 0;
  margin: 0;
  padding-top: 0.25rem;
  border: 0;
  border-top: 1px solid var(--lexi-borde);
}

.contador {
  color: var(--lexi-texto-suave);
  font-size: 0.8rem;
}

.ayuda-ayudas {
  flex-basis: 100%;
  margin: 0;
  color: var(--lexi-texto-suave);
  font-size: 0.8rem;
}

.aviso-ayuda {
  margin: 0;
  padding: 0.4rem 0.6rem;
  color: var(--lexi-encontrada-3);
  font-size: 0.9rem;
  border: 1px solid var(--lexi-encontrada-3);
  border-radius: 0.375rem;
}

.aviso-datos {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin: 0.75rem 0 0;
  padding: 0.5rem 0.75rem;
  color: var(--lexi-texto);
  font-size: 0.9rem;
  background: var(--lexi-superficie);
  border: 1px solid var(--lexi-encontrada-2);
  border-radius: 0.5rem;
}

.boton-en-linea {
  min-height: 1.5rem;
  padding: 0.2rem 0.5rem;
  font-size: 0.85rem;
}

.temporizador {
  margin: 0.25rem 0 0;
  color: var(--lexi-texto);
  font-family: var(--lexi-fuente-letras);
  font-size: 1rem;
  font-weight: 600;
}

.temporizador.urgente {
  color: var(--lexi-encontrada-3);
}

.estado-pausa {
  margin: 0.25rem 0 0;
  color: var(--lexi-texto-suave);
  font-size: 0.9rem;
  font-weight: 600;
}

.control {
  position: relative;
  display: inline-flex;
}

.controles .control {
  width: 100%;
  max-width: 34rem;
}

.boton-ancho {
  width: 100%;
}

.panel {
  min-width: 0;
  padding: 1rem 1.125rem 1.25rem;
  background: var(--lexi-superficie);
  border: 1px solid var(--lexi-borde);
  border-radius: 0.75rem;
}

.panel h2 {
  margin: 0 0 0.75rem;
  color: var(--lexi-texto-suave);
  font-size: 0.8rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.progreso {
  display: grid;
  gap: 0.4rem;
  margin-bottom: 1rem;
}

.progreso-texto {
  margin: 0;
  color: var(--lexi-texto-suave);
  font-size: 0.9rem;
}

.progreso-cifra {
  color: var(--lexi-texto);
  font-family: var(--lexi-fuente-letras);
  font-size: 1rem;
  font-weight: 600;
}

.progreso-pista {
  position: relative;
  height: 0.375rem;
  overflow: hidden;
  background: var(--lexi-borde);
  border-radius: 999px;
}

.progreso-relleno {
  position: absolute;
  inset: 0;
  background: var(--lexi-encontrada-1);
  border-radius: inherit;
  transform-origin: left center;
  transition: transform var(--lexi-duracion-entrada) var(--lexi-curva-suave);
}

.objetivos {
  display: grid;
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

@media (max-width: 53.99rem) {
  .objetivos {
    grid-template-columns: repeat(auto-fit, minmax(7.5rem, 1fr));
  }
}

.objetivo {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 1.75rem;
  color: var(--lexi-texto);
  font-family: var(--lexi-fuente-letras);
  font-size: 0.95rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  overflow-wrap: anywhere;
}

.icono {
  flex: none;
  width: 1.25rem;
  height: 1.25rem;
}

.objetivo .icono {
  width: 1rem;
  height: 1rem;
  color: var(--lexi-encontrada-1);
}

.objetivo.encontrada {
  color: var(--lexi-encontrada-1);
}

/* El tachado va en el texto: un flex container no propaga la decoración a sus ítems. */
.objetivo.encontrada .objetivo-texto {
  text-decoration: line-through;
  text-decoration-thickness: 1px;
}

.boton {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 2.75rem;
  padding: 0.45rem 0.9rem;
  color: var(--lexi-texto);
  font: inherit;
  font-size: 0.95rem;
  font-weight: 500;
  background: transparent;
  border: 1px solid var(--lexi-borde);
  border-radius: 0.5rem;
  cursor: pointer;
  transition:
    border-color var(--lexi-duracion-micro) ease-out,
    background-color var(--lexi-duracion-micro) ease-out,
    color var(--lexi-duracion-micro) ease-out;
}

.boton:hover {
  border-color: var(--lexi-foco);
}

.boton:focus-visible {
  outline: 2px solid var(--lexi-foco);
  outline-offset: 2px;
}

.boton:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.boton-icono {
  width: 2.75rem;
  padding: 0.5rem;
}

.boton-primario {
  color: var(--lexi-fondo);
  background: var(--lexi-foco);
  border-color: var(--lexi-foco);
}

.boton-primario:hover {
  color: var(--lexi-fondo);
  background: var(--lexi-texto);
  border-color: var(--lexi-texto);
}

.tooltip {
  position: absolute;
  top: calc(100% + 0.5rem);
  right: 0;
  z-index: 10;
  width: max-content;
  max-width: min(16rem, calc(100vw - 2rem));
  padding: 0.4rem 0.6rem;
  color: var(--lexi-texto);
  font-size: 0.8rem;
  line-height: 1.3;
  background: var(--lexi-fondo);
  border: 1px solid var(--lexi-borde);
  border-radius: 0.375rem;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transition:
    opacity var(--lexi-duracion-micro) ease-out,
    visibility 0s linear var(--lexi-duracion-micro);
}

.control:hover .tooltip,
.control:focus-within .tooltip {
  opacity: 1;
  visibility: visible;
  transition-delay: 0s;
}

.configuracion {
  position: fixed;
  inset: 0;
  z-index: 30;
  display: grid;
  place-items: center;
  padding: 1rem;
  overflow-y: auto;
  background: color-mix(in srgb, var(--lexi-fondo) 84%, transparent);
}

.configuracion-panel {
  width: 100%;
  max-width: 38rem;
  max-height: calc(100vh - 2rem);
  padding: clamp(1rem, 3vw, 1.5rem);
  overflow-y: auto;
  background: var(--lexi-superficie);
  border: 1px solid var(--lexi-borde);
  border-radius: 0.75rem;
}

.configuracion-cabecera {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.configuracion-cabecera h2 {
  margin: 0;
  font-size: clamp(1.15rem, 4vw, 1.4rem);
}

.configuracion-cuerpo {
  margin-top: 1rem;
}

.grupo {
  margin: 0 0 0.9rem;
  padding: 0.65rem 0.9rem 0.85rem;
  border: 1px solid var(--lexi-borde);
  border-radius: 0.5rem;
}

.grupo legend {
  padding: 0 0.35rem;
  font-size: 0.9rem;
  font-weight: 600;
}

.campos {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
  gap: 0.6rem;
}

.campos > label {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 0.9rem;
}

.opcion {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.9rem;
}

.direcciones {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(4.5rem, 1fr));
  gap: 0.35rem;
}

.configuracion select,
.configuracion input[type="number"],
.configuracion textarea {
  width: 100%;
  min-height: 1.5rem;
  padding: 0.35rem 0.5rem;
  color: var(--lexi-texto);
  font: inherit;
  font-size: 0.9rem;
  background: var(--lexi-fondo);
  border: 1px solid var(--lexi-borde);
  border-radius: 0.375rem;
}

/* RNF-20: casillas y botones de opción con objetivo táctil de 24×24 CSS px. */
.configuracion input[type="checkbox"],
.configuracion input[type="radio"] {
  width: 1.5rem;
  height: 1.5rem;
}

.configuracion textarea {
  resize: vertical;
}

.configuracion :focus-visible {
  outline: 2px solid var(--lexi-foco);
  outline-offset: 2px;
}

.ayuda {
  margin: 0.4rem 0 0;
  color: var(--lexi-texto-suave);
  font-size: 0.82rem;
  line-height: 1.35;
}

.mensaje-error {
  margin: 0 0 0.9rem;
  padding: 0.6rem 0.75rem;
  background: var(--lexi-fondo);
  border: 1px solid var(--lexi-encontrada-3);
  border-radius: 0.5rem;
}

.mensaje-error-titulo {
  margin: 0 0 0.2rem;
  font-weight: 600;
}

.mensaje-error p,
.mensaje-error ul {
  margin: 0.2rem 0;
  color: var(--lexi-texto-suave);
  font-size: 0.85rem;
}

.mensaje-error ul {
  padding-left: 1.1rem;
}

.configuracion-acciones {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.6rem;
}

.celebracion {
  position: fixed;
  inset: 0;
  z-index: 20;
  display: grid;
  place-items: center;
  padding: 1rem;
  background: color-mix(in srgb, var(--lexi-fondo) 84%, transparent);
}

.celebracion-panel {
  width: 100%;
  max-width: 26rem;
  padding: clamp(1.25rem, 4vw, 2rem);
  background: var(--lexi-superficie);
  border: 1px solid var(--lexi-borde);
  border-radius: 0.75rem;
  animation: celebracion-entrada var(--lexi-duracion-entrada) var(--lexi-curva-suave) both;
}

.celebracion:focus-visible .celebracion-panel {
  outline: 2px solid var(--lexi-foco);
  outline-offset: 3px;
}

.celebracion-eyebrow {
  margin: 0 0 0.25rem;
  color: var(--lexi-encontrada-1);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.celebracion h2 {
  margin: 0;
  font-size: clamp(1.3rem, 5vw, 1.6rem);
}

.celebracion p {
  margin: 0.5rem 0 0;
  color: var(--lexi-texto-suave);
}

.celebracion-acciones {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 1.25rem;
}

@keyframes celebracion-entrada {
  from {
    opacity: 0;
    transform: translateY(8px) scale(0.98);
  }

  to {
    opacity: 1;
    transform: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .celda,
  .progreso-relleno,
  .tooltip {
    transition: none;
  }

  .celebracion-panel {
    animation: none;
  }
}

.resumen {
  display: grid;
  gap: 0.2rem;
  margin: 0.75rem 0 0;
  padding-left: 1.1rem;
  color: var(--lexi-texto-suave);
  font-size: 0.9rem;
}

.progresion-seccion {
  margin-top: 1.25rem;
  padding-top: 0.75rem;
  border-top: 1px solid var(--lexi-borde);
}

.progresion-seccion h3,
.progresion-seccion h4 {
  margin: 0 0 0.5rem;
  font-size: 1rem;
}

.historial,
.grupos,
.logros {
  display: grid;
  gap: 0.35rem;
  margin: 0;
  padding-left: 1.1rem;
  color: var(--lexi-texto-suave);
  font-size: 0.88rem;
  overflow-wrap: anywhere;
}

.estadisticas {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
  gap: 0.5rem;
  margin: 0;
}

.estadisticas div {
  padding: 0.4rem 0.6rem;
  border: 1px solid var(--lexi-borde);
  border-radius: 0.375rem;
}

.estadisticas dt {
  color: var(--lexi-texto-suave);
  font-size: 0.8rem;
}

.estadisticas dd {
  margin: 0.1rem 0 0;
  font-weight: 600;
}

.logros li.desbloqueado {
  color: var(--lexi-texto);
}

.logro-estado {
  margin-left: 0.35rem;
  color: var(--lexi-texto-suave);
  font-size: 0.8rem;
  text-transform: uppercase;
}

.visualmente-oculto {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  white-space: nowrap;
  border: 0;
  clip-path: inset(50%);
}
</style>
