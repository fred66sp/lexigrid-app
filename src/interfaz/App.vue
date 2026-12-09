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
  PUNTOS_POR_PALABRA,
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

/** Consulta de medios con guarda: jsdom no implementa matchMedia. */
function consultaMedia(cadena: string): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia(cadena).matches;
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
      /** Luz ambiental del puntero: una escucha pasiva con rAF de un frame. */
      luz: null as { escucha: (evento: PointerEvent) => void; frame: number } | null,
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
  mounted() {
    this.activarLuzCursor();
  },
  beforeUnmount() {
    this.detenerTemporizador();
    this.detenerLuzCursor();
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
    objetivosConEstado(): ReadonlyArray<{
      texto: string;
      encontrada: boolean;
      patron: number | null;
      longitud: number;
    }> {
      return this.estado.objetivos.map((objetivo) => {
        const posicion = this.estado.encontradas.findIndex(
          (encontrada) => encontrada.textoNormalizado === objetivo.textoNormalizado,
        );
        return {
          texto: objetivo.textoMostrado,
          encontrada: posicion !== -1,
          patron: posicion === -1 ? null : (posicion % 3) + 1,
          longitud: objetivo.textoMostrado.length,
        };
      });
    },
    encontradasObjetivos(): ReadonlyArray<{
      texto: string;
      patron: number | null;
    }> {
      return this.objetivosConEstado.filter((objetivo) => objetivo.encontrada);
    },
    pendientesObjetivos(): ReadonlyArray<{ texto: string; longitud: number }> {
      return this.objetivosConEstado.filter((objetivo) => !objetivo.encontrada);
    },
    puntosPalabraTexto(): string {
      return interpolar(this.t.puntosPalabra, { n: PUNTOS_POR_PALABRA });
    },
    ayudasUsadasTotal(): number {
      return (
        this.estado.ayudas.pistasUsadas +
        this.estado.ayudas.reveladas +
        (this.estado.ayudas.solucionUsada ? 1 : 0)
      );
    },
    textoAyudasUsadas(): string {
      return interpolar(this.ayudasUsadasTotal === 1 ? this.t.ayudaUsada : this.t.ayudasUsadasContador, {
        n: this.ayudasUsadasTotal,
      });
    },
    costePistaTexto(): string {
      return interpolar(this.t.costeAyuda, { n: PUNTOS_POR_PISTA });
    },
    costeReveladaTexto(): string {
      return interpolar(this.t.costeAyuda, { n: PUNTOS_POR_REVELADA });
    },
    costeSolucionTexto(): string {
      return interpolar(this.t.costeAyuda, { n: PUNTOS_POR_SOLUCION });
    },
    /** Celdas con iluminación local: selección provisional y cursor. */
    celdasBrillo(): ReadonlyArray<Coordenada> {
      const celdas = [...this.estado.provisional];
      if (!celdas.some((celda) => mismaCelda(celda, this.cursor))) celdas.push(this.cursor);
      return celdas;
    },
    /** Trazos de palabras encontradas: color y patrón rotan con el orden de hallazgo. */
    encontradasTrazadas(): ReadonlyArray<{
      indice: number;
      inicio: { x: number; y: number };
      fin: { x: number; y: number };
    }> {
      return this.estado.encontradas.map((colocacion, posicion) => ({
        indice: posicion % 3,
        inicio: this.centroDe(colocacion.inicio),
        fin: this.centroDe(colocacion.fin),
      }));
    },
    /** Banda provisional entre el primer y el último toque de la trayectoria. */
    provisionalTrazada(): { inicio: { x: number; y: number }; fin: { x: number; y: number } } | null {
      const celdas = this.estado.provisional;
      const primera = celdas[0];
      const ultima = celdas[celdas.length - 1];
      if (celdas.length < 2 || !primera || !ultima) return null;
      return { inicio: this.centroDe(primera), fin: this.centroDe(ultima) };
    },
    pistaCentro(): { x: number; y: number } | null {
      return this.pistaCelda ? this.centroDe(this.pistaCelda) : null;
    },
    estadoCicloEtiqueta(): string {
      if (this.estado.ciclo === "abandonada") return this.t.resumenRotuloAbandonada;
      if (this.estado.ciclo === "completada") return this.t.celebracionRotulo;
      return this.etiquetaModo;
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
    /**
     * Luz ambiental del puntero: capa fija bajo el contenido, una escucha pasiva
     * de documento y una escritura por frame. Sin puntero fino o con movimiento
     * reducido no se activa.
     */
    activarLuzCursor() {
      const capa = this.$refs.luzCursor as HTMLElement | undefined;
      if (!capa || consultaMedia("(prefers-reduced-motion: reduce)") || consultaMedia("(pointer: coarse)"))
        return;
      let x = 0;
      let y = 0;
      const pintar = () => {
        if (!this.luz) return;
        this.luz.frame = 0;
        capa.style.setProperty("--luz-x", `${x}px`);
        capa.style.setProperty("--luz-y", `${y}px`);
        capa.style.opacity = "1";
        // Los materiales internos leen la misma posición con `background-attachment: fixed`.
        const raiz = document.documentElement;
        raiz.style.setProperty("--luz-x", `${x}px`);
        raiz.style.setProperty("--luz-y", `${y}px`);
        raiz.dataset.luz = "activa";
      };
      this.luz = {
        frame: 0,
        escucha: (evento: PointerEvent) => {
          x = evento.clientX;
          y = evento.clientY;
          if (this.luz && this.luz.frame === 0) this.luz.frame = window.requestAnimationFrame(pintar);
        },
      };
      document.addEventListener("pointermove", this.luz.escucha, { passive: true });
    },
    detenerLuzCursor() {
      const luz = this.luz;
      if (!luz) return;
      document.removeEventListener("pointermove", luz.escucha);
      if (luz.frame) window.cancelAnimationFrame(luz.frame);
      this.luz = null;
      const raiz = document.documentElement;
      delete raiz.dataset.luz;
      raiz.style.removeProperty("--luz-x");
      raiz.style.removeProperty("--luz-y");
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
    /** Patrón 1–3 de la palabra encontrada que ocupa la celda; null si no pertenece a ninguna. */
    patronDeCelda(fila: number, columna: number): number | null {
      const posicion = this.estado.encontradas.findIndex((colocacion) =>
        colocacion.celdas.some((celda) => celda.fila === fila && celda.columna === columna),
      );
      return posicion === -1 ? null : (posicion % 3) + 1;
    },
    /** Geometría compartida con la exportación (RF-80); expuesta a la plantilla. */
    posicionDeLetra,
    centroDe(celda: Coordenada): { x: number; y: number } {
      return { x: celda.columna + 0.5, y: celda.fila + 0.5 };
    },
    romboDe(centro: { x: number; y: number }, radio = 0.12): string {
      return [
        `M ${centro.x} ${centro.y - radio}`,
        `L ${centro.x + radio} ${centro.y}`,
        `L ${centro.x} ${centro.y + radio}`,
        `L ${centro.x - radio} ${centro.y}`,
        "Z",
      ].join(" ");
    },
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
  <div class="grano" aria-hidden="true"></div>
  <main class="partida">
    <div ref="luzCursor" class="luz-cursor" aria-hidden="true"></div>
    <header class="cabecera anim" style="--i: 0;">
      <div class="barra-global">
        <div class="marca-grupo">
          <h1 class="marca">
            <svg class="marca-logo" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
              <rect class="logo-fondo" x="0.5" y="0.5" width="31" height="31" rx="6" />
              <rect class="logo-1" x="6" y="6" width="8" height="8" rx="2" />
              <rect class="logo-2" x="18" y="6" width="8" height="8" rx="2" />
              <rect class="logo-3" x="6" y="18" width="8" height="8" rx="2" />
              <rect class="logo-1" x="18" y="18" width="8" height="8" rx="2" />
            </svg>
            <span>LEXIGRID</span>
          </h1>
          <p class="marca-sufijo" aria-hidden="true">Studio</p>
        </div>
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
      </div>

      <div class="banda-partida">
        <div class="titulo-categoria">
          <h2 id="categoria-titulo">{{ categoria.nombre }}</h2>
          <p>{{ intro }}</p>
          <p class="meta-partida">
            <span class="chip-modo">{{ etiquetaModo }}</span>
            <span class="meta-sep" aria-hidden="true">·</span>
            <span>{{ etiquetaNivel(nivel) }}</span>
            <span class="meta-sep" aria-hidden="true">·</span>
            <span class="meta-dimensiones">{{ tablero.filas }}×{{ tablero.columnas }}</span>
          </p>
        </div>
        <div class="lado-partida">
          <div class="indicadores">
            <div class="indicador">
              <span class="indicador-etiqueta">{{ t.progresoEtiqueta }}</span>
              <span class="indicador-fila">
                <span class="indicador-valor">{{ numEncontradas }}/{{ totalObjetivos }}</span>
                <span class="banda-pista" aria-hidden="true">
                  <i :style="{ transform: `scaleX(${proporcion})` }"></i>
                </span>
              </span>
            </div>
            <div v-if="tiempoVisible" class="indicador">
              <span class="indicador-etiqueta">{{ t.tiempoEtiqueta }}</span>
              <p class="temporizador" :class="{ urgente: contrarrelojUrgente }" :aria-label="t.tiempoPartida">
                <span class="temporizador-cifra">{{ tiempoTextoVisible }}</span>
              </p>
            </div>
            <div class="indicador">
              <span class="indicador-etiqueta">{{ t.puntosEtiqueta }}</span>
              <span class="indicador-valor">{{ puntuacionActual }}</span>
            </div>
            <div v-if="seleccionable" class="control pausa-indicador">
              <button
                class="boton boton-icono"
                type="button"
                :aria-label="t.pausar"
                aria-describedby="tooltip-pausar"
                @click="pausar"
              >
                <Icono nombre="pausa" />
              </button>
              <span id="tooltip-pausar" class="tooltip" role="tooltip">
                {{ t.tooltipPausar }}
              </span>
            </div>
            <div v-else-if="estado.ciclo === 'pausada'" class="control pausa-indicador">
              <button
                class="boton boton-icono"
                type="button"
                :aria-label="t.reanudar"
                aria-describedby="tooltip-reanudar"
                @click="reanudar"
              >
                <Icono nombre="reanudar" />
              </button>
              <span id="tooltip-reanudar" class="tooltip" role="tooltip">
                {{ t.tooltipReanudar }}
              </span>
            </div>
          </div>
          <div class="partida-acciones">
            <div class="control">
              <button
                class="boton boton-fantasma"
                type="button"
                :aria-label="t.desafioDiario"
                aria-describedby="tooltip-desafio"
                @click="empezarDesafio"
              >
                <Icono nombre="desafio" />
                <span>{{ t.desafioDiario }}</span>
              </button>
              <span id="tooltip-desafio" class="tooltip" role="tooltip">
                {{ t.tooltipDesafio }}
              </span>
            </div>
            <div class="control controles">
              <button
                ref="botonNueva"
                class="boton boton-primario boton-cabecera"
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
        <div class="tarjeta-tablero anim" style="--i: 2;">
          <div class="tablero-cabecera">
            <span v-if="estado.ciclo === 'pausada'" class="estado-pausa" role="status">
              {{ t.partidaPausada }}
            </span>
            <span v-else class="chip-estado">{{ estadoCicloEtiqueta }}</span>
          </div>

          <div class="marco-tablero">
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
              <defs>
                <radialGradient id="brillo-celda">
                  <stop offset="0%" class="brillo-parada" />
                  <stop offset="100%" class="brillo-parada-fin" />
                </radialGradient>
              </defs>
              <rect
                class="tablero-superficie"
                x="0"
                y="0"
                :width="tablero.columnas"
                :height="tablero.filas"
                rx="0.28"
              />
              <g class="tablero-celdas" aria-hidden="true">
                <template v-for="(fila, indiceFila) in tablero.celdas" :key="`fila-fondo-${indiceFila}`">
                  <rect
                    v-for="(letra, indiceColumna) in fila"
                    :key="`celda-fondo-${indiceFila}-${indiceColumna}`"
                    class="celda-fondo"
                    :class="{
                      'fondo-encontrada': encontrada(indiceFila, indiceColumna),
                      'fondo-patron-1': patronDeCelda(indiceFila, indiceColumna) === 1,
                      'fondo-patron-2': patronDeCelda(indiceFila, indiceColumna) === 2,
                      'fondo-patron-3': patronDeCelda(indiceFila, indiceColumna) === 3,
                    }"
                    :x="indiceColumna + 0.045"
                    :y="indiceFila + 0.045"
                    width="0.91"
                    height="0.91"
                    rx="0.09"
                  />
                </template>
              </g>

              <g class="celdas-brillo" aria-hidden="true">
                <rect
                  v-for="(celda, indiceBrillo) in celdasBrillo"
                  :key="`brillo-${indiceBrillo}`"
                  class="celda-brillo"
                  :x="celda.columna + 0.04"
                  :y="celda.fila + 0.04"
                  width="0.92"
                  height="0.92"
                  rx="0.1"
                />
              </g>

              <g
                v-for="(trazo, indiceTrazo) in encontradasTrazadas"
                :key="`trazo-${indiceTrazo}`"
                class="trazo"
                :class="`trazo-${trazo.indice + 1}`"
                aria-hidden="true"
              >
                <line
                  class="trazo-halo"
                  :x1="trazo.inicio.x"
                  :y1="trazo.inicio.y"
                  :x2="trazo.fin.x"
                  :y2="trazo.fin.y"
                />
                <line
                  class="trazo-linea"
                  :x1="trazo.inicio.x"
                  :y1="trazo.inicio.y"
                  :x2="trazo.fin.x"
                  :y2="trazo.fin.y"
                />
                <template v-if="trazo.indice === 0">
                  <circle class="marca-punto" :cx="trazo.inicio.x" :cy="trazo.inicio.y" r="0.07" />
                  <circle class="marca-punto" :cx="trazo.fin.x" :cy="trazo.fin.y" r="0.07" />
                </template>
                <template v-else-if="trazo.indice === 1">
                  <circle class="marca-anillo" :cx="trazo.inicio.x" :cy="trazo.inicio.y" r="0.085" />
                  <circle class="marca-anillo" :cx="trazo.fin.x" :cy="trazo.fin.y" r="0.085" />
                </template>
                <template v-else>
                  <path class="marca-rombo" :d="romboDe(trazo.inicio)" />
                  <path class="marca-rombo" :d="romboDe(trazo.fin)" />
                </template>
              </g>

              <g v-if="provisionalTrazada" class="trazo-provisional" aria-hidden="true">
                <line
                  class="provisional-halo"
                  :x1="provisionalTrazada.inicio.x"
                  :y1="provisionalTrazada.inicio.y"
                  :x2="provisionalTrazada.fin.x"
                  :y2="provisionalTrazada.fin.y"
                />
                <line
                  class="provisional-linea"
                  :x1="provisionalTrazada.inicio.x"
                  :y1="provisionalTrazada.inicio.y"
                  :x2="provisionalTrazada.fin.x"
                  :y2="provisionalTrazada.fin.y"
                />
                <circle
                  class="provisional-agarre"
                  :cx="provisionalTrazada.inicio.x"
                  :cy="provisionalTrazada.inicio.y"
                  r="0.085"
                />
                <circle
                  class="provisional-agarre"
                  :cx="provisionalTrazada.fin.x"
                  :cy="provisionalTrazada.fin.y"
                  r="0.085"
                />
              </g>

              <g v-if="pistaCentro" class="pista-anillo" aria-hidden="true">
                <circle class="pista-halo" :cx="pistaCentro.x" :cy="pistaCentro.y" r="0.52" />
                <circle class="pista-aro" :cx="pistaCentro.x" :cy="pistaCentro.y" r="0.52" />
              </g>

              <g class="cursor-anillos" aria-hidden="true">
                <rect
                  class="cursor-relleno"
                  :x="cursor.columna + 0.03"
                  :y="cursor.fila + 0.03"
                  width="0.94"
                  height="0.94"
                  rx="0.11"
                />
                <rect
                  class="cursor-anillo"
                  :x="cursor.columna + 0.005"
                  :y="cursor.fila + 0.005"
                  width="0.99"
                  height="0.99"
                  rx="0.12"
                />
                <rect
                  class="cursor-anillo-interior"
                  :x="cursor.columna + 0.06"
                  :y="cursor.fila + 0.06"
                  width="0.88"
                  height="0.88"
                  rx="0.1"
                />
              </g>

              <g class="tablero-letras">
                <template v-for="(fila, indiceFila) in tablero.celdas" :key="`fila-letras-${indiceFila}`">
                  <text
                    v-for="(letra, indiceColumna) in fila"
                    :id="`celda-${indiceFila}-${indiceColumna}`"
                    :key="`celda-${indiceFila}-${indiceColumna}`"
                    :aria-label="etiquetaCelda(indiceFila, indiceColumna, letra)"
                    class="celda"
                    :class="{
                      encontrada: encontrada(indiceFila, indiceColumna),
                      'patron-1': patronDeCelda(indiceFila, indiceColumna) === 1,
                      'patron-2': patronDeCelda(indiceFila, indiceColumna) === 2,
                      'patron-3': patronDeCelda(indiceFila, indiceColumna) === 3,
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
                </template>
              </g>
            </svg>
            <div v-if="estado.ciclo === 'pausada'" class="velo-pausa" aria-hidden="true"></div>
          </div>
        </div>
      </section>

      <aside class="panel-lateral anim" style="--i: 3;">
        <section class="panel" aria-labelledby="palabras-titulo">
          <div class="panel-cabecera">
            <h2 id="palabras-titulo">{{ t.palabras }}</h2>
            <span class="panel-cuenta">
              {{ numEncontradas }}<small>/{{ totalObjetivos }}</small>
            </span>
          </div>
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
          <ul v-if="encontradasObjetivos.length > 0" class="objetivos objetivos-encontradas">
            <li
              v-for="objetivo in encontradasObjetivos"
              :key="objetivo.texto"
              class="objetivo encontrada"
              :class="{
                'patron-1': objetivo.patron === 1,
                'patron-2': objetivo.patron === 2,
                'patron-3': objetivo.patron === 3,
              }"
            >
              <Icono nombre="encontrada" />
              <svg
                v-if="objetivo.patron"
                class="patron-svg"
                viewBox="0 0 34 11"
                aria-hidden="true"
                focusable="false"
              >
                <template v-if="objetivo.patron === 1">
                  <path d="M2 5.5H32" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
                  <circle cx="2" cy="5.5" r="1.8" fill="currentColor" />
                  <circle cx="32" cy="5.5" r="1.8" fill="currentColor" />
                </template>
                <template v-else-if="objetivo.patron === 2">
                  <path
                    d="M2 5.5H32"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-dasharray="7 5"
                  />
                  <circle cx="2" cy="5.5" r="2.3" stroke="currentColor" stroke-width="1.2" fill="none" />
                  <circle cx="32" cy="5.5" r="2.3" stroke="currentColor" stroke-width="1.2" fill="none" />
                </template>
                <template v-else>
                  <path
                    d="M2 5.5H32"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-dasharray="1.5 4.5"
                  />
                  <path d="M4 2.5l3 3-3 3-3-3z" fill="currentColor" />
                  <path d="M30 2.5l3 3-3 3-3-3z" fill="currentColor" />
                </template>
              </svg>
              <span class="objetivo-texto">{{ objetivo.texto }}</span>
              <span class="objetivo-meta">{{ puntosPalabraTexto }}</span>
              <span class="visualmente-oculto"> {{ t.encontrada }}</span>
            </li>
          </ul>
          <template v-if="pendientesObjetivos.length > 0">
            <h3 class="panel-subtitulo">
              <span>{{ t.pendientes }}</span>
              <span class="panel-subtitulo-cuenta">{{ pendientesObjetivos.length }}</span>
            </h3>
            <ul class="objetivos objetivos-pendientes">
              <li v-for="objetivo in pendientesObjetivos" :key="objetivo.texto" class="objetivo">
                <span class="objetivo-texto">{{ objetivo.texto }}</span>
                <b class="objetivo-longitud">{{ objetivo.longitud }}</b>
              </li>
            </ul>
          </template>
        </section>

        <p v-if="avisoAyuda" class="aviso-ayuda" role="alert">{{ avisoAyuda }}</p>

        <section class="panel panel-ayudas" aria-labelledby="ayudas-titulo">
          <div class="panel-cabecera">
            <h2 id="ayudas-titulo">{{ t.ayudas }}</h2>
            <span class="ayudas-contador">{{ textoAyudasUsadas }}</span>
          </div>
          <div class="ayudas-filas">
            <div class="control ayuda-fila">
              <button
                class="ayuda-boton"
                :class="{ 'ayuda-primaria': seleccionable && pistasRestantes > 0 }"
                type="button"
                :aria-label="t.pista"
                aria-describedby="tooltip-pista"
                :disabled="!seleccionable || pistasRestantes === 0"
                @click="pedirPista"
              >
                <Icono nombre="pista" />
                <span class="ayuda-etiqueta">{{ t.pista }}</span>
                <span class="ayuda-coste">{{ costePistaTexto }}</span>
              </button>
              <span id="tooltip-pista" class="tooltip" role="tooltip">
                {{ t.tooltipPista }}
              </span>
            </div>
            <div class="control ayuda-fila">
              <button
                class="ayuda-boton"
                type="button"
                :aria-label="t.revelar"
                aria-describedby="tooltip-revelar"
                :disabled="!seleccionable || !hayPendientes"
                @click="revelar"
              >
                <Icono nombre="revelar" />
                <span class="ayuda-etiqueta">{{ t.ayudaRevelarLetra }}</span>
                <span class="ayuda-coste">{{ costeReveladaTexto }}</span>
              </button>
              <span id="tooltip-revelar" class="tooltip" role="tooltip">
                {{ t.tooltipRevelar }}
              </span>
            </div>
            <div class="control ayuda-fila">
              <button
                class="ayuda-boton"
                type="button"
                :aria-label="t.solucion"
                aria-describedby="tooltip-solucion"
                :disabled="!seleccionable || !hayPendientes"
                @click="aplicarSolucion"
              >
                <Icono nombre="solucion" />
                <span class="ayuda-etiqueta">{{ t.ayudaMostrarSolucion }}</span>
                <span class="ayuda-coste">{{ costeSolucionTexto }}</span>
              </button>
              <span id="tooltip-solucion" class="tooltip" role="tooltip">
                {{ t.tooltipSolucion }}
              </span>
            </div>
          </div>
          <p v-if="pistaCelda" class="ayuda-pista-activa" role="status">
            <span class="ayuda-punto" aria-hidden="true"></span>
            <span>{{ t.ayudaPistaActiva }}</span>
          </p>
        </section>

        <h3 class="panel-subtitulo">
          <span>{{ t.acciones }}</span>
        </h3>
        <div class="controles-gestion">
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

        <fieldset class="controles-exportacion">
          <legend class="panel-subtitulo">{{ t.seccionExportacion }}</legend>
          <div class="grupo-botones">
            <div class="control">
              <button
                class="boton boton-icono"
                type="button"
                :aria-label="t.exportarSvg"
                aria-describedby="tooltip-exportar-svg"
                @click="exportarSvg"
              >
                <Icono nombre="descargar" />
                <span class="visualmente-oculto">{{ t.exportarSvg }}</span>
              </button>
              <span id="tooltip-exportar-svg" class="tooltip" role="tooltip">{{ t.exportarSvg }}</span>
            </div>
            <div class="control">
              <button
                class="boton boton-icono"
                type="button"
                :aria-label="t.imprimirSinSolucion"
                aria-describedby="tooltip-imprimir-sin"
                @click="imprimir('sin-solucion')"
              >
                <Icono nombre="imprimir" />
                <span class="visualmente-oculto">{{ t.imprimirSinSolucion }}</span>
              </button>
              <span id="tooltip-imprimir-sin" class="tooltip" role="tooltip">{{
                t.imprimirSinSolucion
              }}</span>
            </div>
            <div class="control">
              <button
                class="boton boton-icono"
                type="button"
                :aria-label="t.imprimirConSolucion"
                aria-describedby="tooltip-imprimir-con"
                @click="imprimir('con-solucion')"
              >
                <Icono nombre="imprimir" />
                <span class="visualmente-oculto">{{ t.imprimirConSolucion }}</span>
              </button>
              <span id="tooltip-imprimir-con" class="tooltip" role="tooltip">{{
                t.imprimirConSolucion
              }}</span>
            </div>
          </div>
        </fieldset>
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
    @keydown.esc="cerrarConfiguracion"
  >
    <form class="configuracion-panel" @submit.prevent="aplicarConfiguracion">
      <div class="configuracion-cabecera">
        <h2 id="configuracion-titulo">{{ t.configuracionTitulo }}</h2>
        <button
          class="boton boton-icono boton-cerrar"
          type="button"
          :aria-label="t.cerrar"
          @click="cerrarConfiguracion"
        >
          <Icono nombre="cerrar" />
        </button>
      </div>

      <div class="configuracion-cuerpo">
        <fieldset class="grupo grupo-modo">
          <legend>{{ t.modo }}</legend>
          <div class="opciones-modo">
            <label v-for="opcion in opcionesModos" :key="opcion.valor" class="opcion opcion-tarjeta">
              <input v-model="borrador.modo" type="radio" name="modo" :value="opcion.valor">
              <span>{{ opcion.etiqueta }}</span>
            </label>
          </div>
          <p class="ayuda">{{ reglaBorradorModo }}</p>
        </fieldset>

        <fieldset class="grupo grupo-nivel">
          <legend>{{ t.nivel }}</legend>
          <select v-model="borrador.nivel" @change="cambiarNivel">
            <option v-for="opcion in opcionesNiveles" :key="opcion.valor" :value="opcion.valor">
              {{ opcion.etiqueta }}
            </option>
          </select>
        </fieldset>

        <fieldset class="grupo grupo-dimensiones">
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

        <fieldset class="grupo grupo-direcciones">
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

        <fieldset class="grupo grupo-lista">
          <legend>{{ t.listaPropia }}</legend>
          <textarea v-model="borrador.listaPropia" rows="4"></textarea>
          <p class="ayuda">{{ t.listaPropiaAyuda }}</p>
        </fieldset>

        <fieldset class="grupo grupo-preferencias">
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
      <div class="confeti" aria-hidden="true">
        <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
      </div>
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
    @keydown.esc="cerrarProgresion"
  >
    <div class="configuracion-panel">
      <div class="configuracion-cabecera">
        <h2 id="progresion-titulo">{{ t.progresion }}</h2>
        <button
          class="boton boton-icono boton-cerrar"
          type="button"
          :aria-label="t.cerrar"
          @click="cerrarProgresion"
        >
          <Icono nombre="cerrar" />
        </button>
      </div>

      <div class="configuracion-cuerpo progresion-cuerpo">
        <div class="progresion-rejilla">
          <section class="progresion-seccion progresion-estadisticas" aria-labelledby="estadisticas-titulo">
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

            <div class="progresion-grupos">
              <section class="grupo-datos" aria-labelledby="por-categoria-titulo">
                <h4 id="por-categoria-titulo">{{ t.porCategoria }}</h4>
                <p v-if="estadisticas.porCategoria.length === 0" class="estado-vacio">{{ t.sinDatos }}</p>
                <ul v-else class="grupos">
                  <li v-for="grupo in estadisticas.porCategoria" :key="grupo.clave">
                    <span class="grupo-clave">{{ grupo.clave }}</span>
                    <span class="grupo-datos-texto">
                      {{ grupo.partidas }} {{ t.partidas }} · {{ grupo.completadas }}
                      {{ t.completadas }} · {{ t.mejorPuntuacion }}:
                      {{ grupo.mejorPuntuacion }}
                    </span>
                  </li>
                </ul>
              </section>

              <section class="grupo-datos" aria-labelledby="por-dificultad-titulo">
                <h4 id="por-dificultad-titulo">{{ t.porDificultad }}</h4>
                <p v-if="estadisticas.porNivel.length === 0" class="estado-vacio">{{ t.sinDatos }}</p>
                <ul v-else class="grupos">
                  <li v-for="grupo in estadisticas.porNivel" :key="grupo.clave">
                    <span class="grupo-clave">{{ etiquetaGrupoNivel(grupo.clave) }}</span>
                    <span class="grupo-datos-texto">
                      {{ grupo.partidas }} {{ t.partidas }} · {{ grupo.completadas }}
                      {{ t.completadas }} · {{ t.mejorPuntuacion }}:
                      {{ grupo.mejorPuntuacion }}
                    </span>
                  </li>
                </ul>
              </section>
            </div>
          </section>

          <section class="progresion-seccion progresion-historial" aria-labelledby="historial-titulo">
            <h3 id="historial-titulo">{{ t.historial }}</h3>
            <p v-if="historial.length === 0" class="estado-vacio">{{ t.sinPartidas }}</p>
            <ol v-else class="historial">
              <li v-for="(registro, indice) in historialReciente" :key="`${registro.fecha}-${indice}`">
                <span class="historial-fecha">{{ fechaCorta(registro.fecha) }}</span>
                <span class="historial-meta">
                  <span>{{ etiquetaModoDe(registro.modo) }}</span>
                  <span>{{ etiquetaNivel(registro.nivel) }}</span>
                  <span>{{ registro.categoria }}</span>
                  <span>{{ etiquetaResultado(registro.resultado) }}</span>
                  <span>{{ tiempoTexto(registro.tiempoMs) }}</span>
                </span>
                <span class="historial-puntos">{{ registro.puntuacion }} {{ t.puntosSufijo }}</span>
              </li>
            </ol>
          </section>

          <section class="progresion-seccion progresion-logros" aria-labelledby="logros-titulo">
            <h3 id="logros-titulo">{{ t.logros }}</h3>
            <p>{{ textoLogros }}</p>
            <ul class="logros">
              <li
                v-for="logro in logrosConEstado"
                :key="logro.id"
                :class="{ desbloqueado: logro.desbloqueado }"
              >
                <span class="logro-emblema" aria-hidden="true">
                  <Icono v-if="logro.desbloqueado" nombre="encontrada" />
                </span>
                <span class="logro-texto">
                  <strong>{{ logro.nombre }}</strong>
                  <span class="logro-desc">{{ logro.descripcion }}</span>
                </span>
                <span class="logro-estado">
                  {{ logro.desbloqueado ? t.desbloqueado : t.bloqueado }}
                </span>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* Composición a todo el ancho disponible: sin tope de columna centrada. */
.partida {
  position: relative;
  isolation: isolate;
  margin: 0 auto;
  padding: clamp(0.75rem, 1.8vw, 1.5rem);
  color: var(--lexi-texto);
}

/* Ambiente lento: tres halos que derivan sin mover el contenido (RF-88). */
.partida::before {
  content: "";
  position: absolute;
  inset: -8% 0 auto;
  height: 34rem;
  z-index: -1;
  pointer-events: none;
  background:
    radial-gradient(
      46% 56% at 18% 8%,
      color-mix(in srgb, var(--lexi-acento) 11%, transparent),
      transparent 72%
    ),
    radial-gradient(
      40% 50% at 84% 0%,
      color-mix(in srgb, var(--lexi-logo-3) 9%, transparent),
      transparent 72%
    ),
    radial-gradient(
      52% 44% at 58% 34%,
      color-mix(in srgb, var(--lexi-logo-2) 8%, transparent),
      transparent 74%
    );
  animation: deriva var(--lexi-duracion-ambiente) ease-in-out infinite alternate;
}

/* Grano de película: SVG inline, sin recurso externo, siempre bajo el contenido. */
.grano {
  position: fixed;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background-image: var(--lexi-grano);
  background-size: 160px 160px;
  opacity: 0.07;
}

/* Luz ambiental del puntero: dos variables posicionan un radial; no toca el contenido. */
.luz-cursor {
  position: fixed;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  opacity: 0;
  background: radial-gradient(
    30rem 30rem at var(--luz-x, 50%) var(--luz-y, 38%),
    color-mix(in srgb, var(--lexi-luz) 14%, transparent),
    transparent 68%
  );
  transition: opacity var(--lexi-duracion-panel) ease-out;
}

/* Dos niveles: barra global de identidad y banda de partida. */
.cabecera {
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
}

.barra-global {
  position: relative;
  isolation: isolate;
  z-index: 30;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.55rem 1.2rem;
  padding: 0.5rem 0.6rem 0.5rem 0.8rem;
  background-color: color-mix(in srgb, var(--lexi-superficie) 82%, transparent);
  background-image:
    var(--lexi-luz-panel), var(--lexi-grano-suave), var(--lexi-reflejo),
    linear-gradient(
      100deg,
      var(--lexi-superficie),
      color-mix(in srgb, var(--lexi-superficie-2) 72%, var(--lexi-superficie))
    );
  background-size:
    auto,
    160px 160px,
    auto,
    auto;
  background-attachment: fixed, scroll, scroll, scroll;
  background-blend-mode: normal, soft-light, normal, normal;
  border: 1px solid var(--lexi-borde);
  border-radius: 4px;
  box-shadow:
    var(--lexi-sombra-suave),
    inset 0 1px 0 color-mix(in srgb, white 9%, transparent);
  backdrop-filter: blur(12px);
}

/* Borde de intensidad: gradiente de 1px recortado con máscara (técnica de la maqueta). */
.barra-global::before,
.banda-partida::before,
.panel::before,
.tarjeta-tablero::before,
.configuracion-panel::before,
.celebracion-panel::before,
.progresion-seccion::before,
.grupo::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 1;
  padding: 1px;
  border-radius: inherit;
  background: linear-gradient(
    150deg,
    color-mix(in srgb, var(--lexi-acento) 55%, transparent),
    transparent 30%,
    transparent 68%,
    color-mix(in srgb, var(--lexi-logo-3) 45%, transparent)
  );
  -webkit-mask:
    linear-gradient(black 0 0) content-box,
    linear-gradient(black 0 0);
  -webkit-mask-composite: xor;
  mask:
    linear-gradient(black 0 0) content-box,
    linear-gradient(black 0 0);
  mask-composite: exclude;
  pointer-events: none;
}

/* Línea inferior animada de la barra global. */
.barra-global::after {
  content: "";
  position: absolute;
  right: 12%;
  bottom: 0;
  left: 12%;
  z-index: 2;
  height: 1px;
  pointer-events: none;
  background: linear-gradient(90deg, transparent, var(--lexi-acento), transparent);
  background-repeat: no-repeat;
  background-position: 50% 0;
  background-size: 30% 100%;
  opacity: 0.5;
  animation: borde-brillo 13s ease-in-out infinite;
}

/* RNF-25: bajo ampliación extrema la cabecera pasa a dos filas y no desborda. */
@media (max-width: 19rem) {
  .cabecera {
    flex-wrap: wrap;
    row-gap: 0.5rem;
  }
}

.marca-grupo {
  display: flex;
  align-items: baseline;
  gap: 0.55rem;
  min-width: 0;
}

.marca {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  min-width: 0;
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  letter-spacing: 0.18em;
  line-height: 1.1;
}

/* Baldosa del logotipo con anillo de intensidad. */
.marca-logo {
  flex: none;
  width: 2.1rem;
  height: 2.1rem;
  border: 1px solid color-mix(in srgb, var(--lexi-acento) 30%, var(--lexi-borde));
  border-radius: 3px;
  box-shadow:
    0 0 0 3px color-mix(in srgb, var(--lexi-acento) 7%, transparent),
    var(--lexi-sombra-suave);
  animation: destello-marca var(--lexi-duracion-ambiente) ease-in-out infinite;
}

.marca-sufijo {
  margin: 0;
  padding-left: 0.55rem;
  color: var(--lexi-texto-suave);
  font-family: var(--lexi-fuente-letras);
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.28em;
  text-transform: uppercase;
  white-space: nowrap;
  border-left: 1px solid var(--lexi-borde);
}

.logo-fondo {
  fill: var(--lexi-superficie-2);
}

.logo-1 {
  fill: var(--lexi-logo-1);
}

.logo-2 {
  fill: var(--lexi-logo-2);
}

.logo-3 {
  fill: var(--lexi-logo-3);
}

.control {
  position: relative;
  display: inline-flex;
}

.controles .control {
  width: 100%;
  max-width: 100%;
}

/* Clúster de instrumento: un contenedor con separadores hairline. */
.acciones-cabecera {
  display: inline-flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 0;
  max-width: 100%;
  margin-left: auto;
  background: color-mix(in srgb, var(--lexi-superficie) 78%, transparent);
  border: 1px solid var(--lexi-borde);
  border-radius: 4px;
  box-shadow: var(--lexi-sombra-suave);
}

.acciones-cabecera .control + .control {
  border-left: 1px solid var(--lexi-borde);
}

.chip-modo {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.14rem 0.4rem;
  color: var(--lexi-texto-suave);
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  white-space: nowrap;
  background: color-mix(in srgb, var(--lexi-superficie-2) 70%, transparent);
  border: 1px solid var(--lexi-borde);
  border-radius: 2px;
}

.chip-modo::before {
  content: "";
  width: 0.35rem;
  height: 0.35rem;
  background: var(--lexi-acento);
  border-radius: 50%;
  animation: destello var(--lexi-duracion-ambiente) ease-in-out infinite;
}

.juego {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: clamp(0.9rem, 2.4vw, 1.4rem);
  margin-top: clamp(0.9rem, 2.4vw, 1.4rem);
}

@media (min-width: 54rem) {
  .juego {
    grid-template-columns: minmax(0, 1fr) minmax(0, 21rem);
    align-items: start;
  }
}

/* Columna derecha: tarjetas y grupos apilados con el ritmo del panel. */
.panel-lateral {
  display: grid;
  gap: 0.9rem;
  align-content: start;
  min-width: 0;
}

.zona-tablero {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
  min-width: 0;
}

/* Banda de partida: categoría protagonista, meta y acciones del juego. */
.banda-partida {
  position: relative;
  isolation: isolate;
  z-index: 20;
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) auto;
  align-items: end;
  gap: 0.9rem 1.6rem;
  padding: clamp(0.95rem, 1.7vw, 1.4rem) clamp(1rem, 2vw, 1.5rem);
  background-color: color-mix(in srgb, var(--lexi-superficie) 90%, transparent);
  background-image:
    var(--lexi-tinte-banda), var(--lexi-luz-panel), var(--lexi-grano-suave), var(--lexi-reflejo),
    radial-gradient(
      120% 150% at 6% 0%,
      color-mix(in srgb, var(--lexi-acento) 7%, transparent),
      transparent 58%
    ),
    linear-gradient(
      150deg,
      var(--lexi-superficie),
      color-mix(in srgb, var(--lexi-superficie-2) 58%, var(--lexi-superficie))
    );
  background-size:
    200% 100%,
    auto,
    160px 160px,
    auto,
    auto,
    auto;
  background-position:
    0% 50%,
    0 0,
    0 0,
    0 0,
    0 0,
    0 0;
  background-attachment: scroll, fixed, scroll, scroll, scroll, scroll;
  background-blend-mode: normal, normal, soft-light, normal, normal, normal;
  border: 1px solid color-mix(in srgb, var(--lexi-acento) 22%, var(--lexi-borde));
  border-radius: 4px;
  box-shadow:
    var(--lexi-sombra-suave),
    inset 0 1px 0 color-mix(in srgb, white 8%, transparent);
  animation: deriva-tinte var(--lexi-duracion-ambiente) ease-in-out infinite;
}

@media (max-width: 53.99rem) {
  .banda-partida {
    grid-template-columns: minmax(0, 1fr);
    align-items: start;
  }
}

.lado-partida {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.55rem;
  min-width: 0;
  padding-left: clamp(0.8rem, 1.6vw, 1.3rem);
  border-left: 1px solid var(--lexi-borde);
}

@media (max-width: 53.99rem) {
  .lado-partida {
    align-items: stretch;
    padding-left: 0;
    border-left: 0;
  }
}

.titulo-categoria {
  min-width: 0;
}

.titulo-categoria h2 {
  margin: 0;
  font-size: clamp(1.9rem, 3.2vw, 2.9rem);
  font-weight: 700;
  letter-spacing: -0.035em;
  line-height: 1.02;
}

.titulo-categoria p {
  max-width: 46ch;
  margin: 0.35rem 0 0;
  color: var(--lexi-texto-suave);
  font-size: 0.88rem;
}

.titulo-categoria .meta-partida {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  margin-top: 0.6rem;
  font-family: var(--lexi-fuente-letras);
  font-size: 0.68rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.meta-sep {
  opacity: 0.5;
}

.indicadores {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  gap: 0;
  margin-left: auto;
  min-width: 0;
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--lexi-superficie-2) 70%, transparent),
    color-mix(in srgb, var(--lexi-fondo) 52%, transparent)
  );
  border: 1px solid var(--lexi-borde);
  border-radius: 4px;
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, white 6%, transparent),
    inset 0 12px 26px color-mix(in srgb, black 9%, transparent);
}

.indicador {
  display: grid;
  gap: 0.1rem;
  min-width: 0;
  padding: 0.45rem 0.85rem;
}

.pausa-indicador {
  align-items: stretch;
}

.indicador + .indicador,
.indicador + .pausa-indicador {
  border-left: 1px solid var(--lexi-borde);
}

.pausa-indicador button {
  height: 100%;
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}

.partida-acciones {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 0.45rem;
}

.indicador-fila {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.indicador-etiqueta {
  color: var(--lexi-texto-suave);
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  white-space: nowrap;
}

.indicador-valor {
  font-family: var(--lexi-fuente-letras);
  font-size: 1.15rem;
  font-weight: 600;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.banda-pista {
  display: block;
  width: 3.6rem;
  height: 0.2rem;
  margin-top: 0.15rem;
  overflow: hidden;
  background: var(--lexi-superficie-2);
  border-radius: 2px;
}

.banda-pista i {
  display: block;
  width: 100%;
  height: 100%;
  background: var(--lexi-acento);
  border-radius: inherit;
  transform-origin: left center;
  transition: transform var(--lexi-duracion-progreso) var(--lexi-curva-suave);
}

.temporizador {
  margin: 0;
  color: var(--lexi-texto);
  font-family: var(--lexi-fuente-letras);
  font-size: 1.15rem;
  font-weight: 600;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.temporizador.urgente {
  color: var(--lexi-peligro);
}

/* Tablero mate: fondo propio, grano fino y viñeta interior; sin luz de puntero. */
.tarjeta-tablero {
  position: relative;
  isolation: isolate;
  z-index: 8;
  min-width: 0;
  padding: clamp(0.65rem, 1.8vw, 1rem) clamp(0.65rem, 1.8vw, 1.1rem) 0.8rem;
  background-color: var(--lexi-tablero);
  background-image:
    var(--lexi-grano-suave),
    radial-gradient(
      90% 70% at 50% 0%,
      color-mix(in srgb, var(--lexi-acento) 4%, transparent),
      transparent 62%
    ),
    linear-gradient(
      160deg,
      color-mix(in srgb, var(--lexi-tablero) 92%, var(--lexi-superficie)),
      var(--lexi-tablero)
    );
  background-size:
    160px 160px,
    auto,
    auto;
  background-blend-mode: soft-light, normal, normal;
  border: 1px solid var(--lexi-borde);
  border-radius: 4px;
  box-shadow:
    var(--lexi-sombra-suave),
    inset 0 1px 0 color-mix(in srgb, white 6%, transparent),
    inset 0 -30px 60px -46px color-mix(in srgb, var(--lexi-acento) 18%, transparent);
}

.tablero-cabecera {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.5rem;
}

.chip-estado,
.estado-pausa {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  margin: 0;
  padding: 0.24rem 0.55rem;
  color: var(--lexi-acento);
  font-size: 0.62rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  white-space: nowrap;
  background: color-mix(in srgb, var(--lexi-acento) 8%, transparent);
  border: 1px solid color-mix(in srgb, var(--lexi-acento) 30%, var(--lexi-borde));
  border-radius: 2px;
}

/* Punto latiente: el estado late muy despacio, una vez por ciclo. */
.chip-estado::before,
.estado-pausa::before {
  content: "";
  width: 0.32rem;
  height: 0.32rem;
  background: currentColor;
  border-radius: 50%;
  box-shadow: 0 0 6px currentColor;
  animation: latido var(--lexi-duracion-ambiente) ease-in-out infinite;
}

.estado-pausa {
  color: var(--lexi-provisional);
  background: color-mix(in srgb, var(--lexi-provisional) 8%, transparent);
  border-color: color-mix(in srgb, var(--lexi-provisional) 45%, var(--lexi-borde));
}

.marco-tablero {
  position: relative;
  width: 100%;
  max-width: min(42rem, 100%);
  margin-inline: auto;
}

.tablero {
  display: block;
  width: 100%;
  max-width: 100%;
  height: auto;
  margin-inline: 0;
  font-family: var(--lexi-fuente-letras);
  user-select: none;
}

/* Velo de pausa sobre la superficie; el estado textual sigue en el chip. */
.velo-pausa {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: color-mix(in srgb, var(--lexi-fondo) 68%, transparent);
  border-radius: 3px;
  backdrop-filter: blur(3px);
}

.tablero:focus-visible {
  outline: 2px solid var(--lexi-foco);
  outline-offset: 3px;
  border-radius: 3px;
}

.tablero-superficie {
  fill: var(--lexi-tablero);
}

/* Retícula ligera: la celda se insinúa, no parece un botón. */
.celda-fondo {
  fill: color-mix(in srgb, var(--lexi-celda) 62%, var(--lexi-tablero));
  stroke: var(--lexi-celda-borde);
  stroke-width: 0.008;
}

.celda-fondo.fondo-patron-1 {
  fill: var(--lexi-encontrada-1);
  fill-opacity: 0.05;
}

.celda-fondo.fondo-patron-2 {
  fill: var(--lexi-encontrada-2);
  fill-opacity: 0.05;
}

.celda-fondo.fondo-patron-3 {
  fill: var(--lexi-encontrada-3);
  fill-opacity: 0.05;
}

/* Iluminación local: gradiente radial bajo el cursor y la selección provisional. */
.brillo-parada {
  stop-color: var(--lexi-acento);
  stop-opacity: 0.3;
}

.brillo-parada-fin {
  stop-color: var(--lexi-acento);
  stop-opacity: 0;
}

.celda-brillo {
  fill: url(#brillo-celda);
  animation: respirar var(--lexi-duracion-ambiente) ease-in-out infinite alternate;
}

.celda {
  fill: var(--lexi-letra);
  stroke: var(--lexi-tablero);
  stroke-width: 0.016;
  paint-order: stroke;
  stroke-linejoin: round;
  font-weight: 500;
  transition: fill var(--lexi-duracion-micro) var(--lexi-curva-suave);
}

.celda.encontrada {
  font-weight: 700;
}

.celda.patron-1 {
  fill: var(--lexi-encontrada-1);
}

.celda.patron-2 {
  fill: var(--lexi-encontrada-2);
}

.celda.patron-3 {
  fill: var(--lexi-encontrada-3);
}

.celda.provisional {
  fill: var(--lexi-provisional);
  font-weight: 700;
}

.tablero:focus .celda.cursor {
  fill: var(--lexi-foco);
  font-weight: 700;
}

/* Encontradas: color y patrón (sólido+puntos, trazo+anillos, puntos+rombos). */
.trazo {
  animation: confirmar-trazo var(--lexi-duracion-palabra) var(--lexi-curva-suave) both;
}

.trazo-1 {
  --trazo: var(--lexi-encontrada-1);
}

.trazo-2 {
  --trazo: var(--lexi-encontrada-2);
}

.trazo-3 {
  --trazo: var(--lexi-encontrada-3);
}

.trazo-halo {
  fill: none;
  stroke: var(--trazo);
  stroke-width: 0.14;
  stroke-linecap: round;
  opacity: 0.12;
  animation: destello-halo var(--lexi-duracion-palabra) var(--lexi-curva-suave) both;
}

.trazo-linea {
  fill: none;
  stroke: var(--trazo);
  stroke-width: 0.05;
  stroke-linecap: round;
  stroke-linejoin: round;
  opacity: 0.9;
}

.trazo-1 .trazo-linea {
  stroke-dasharray: none;
}

.trazo-2 .trazo-linea {
  stroke-dasharray: 0.12 0.09;
}

.trazo-3 .trazo-linea {
  stroke-dasharray: 0.03 0.11;
}

.marca-punto {
  fill: var(--trazo);
}

.marca-anillo {
  fill: var(--lexi-tablero);
  stroke: var(--trazo);
  stroke-width: 0.03;
}

.marca-rombo {
  fill: var(--trazo);
}

/* Selección provisional: banda ámbar con agarres redondeados. */
.trazo-provisional {
  --trazo: var(--lexi-provisional);
  animation: aparecer-trazo var(--lexi-duracion-micro) var(--lexi-curva-suave) both;
}

.provisional-halo {
  fill: none;
  stroke: var(--lexi-provisional);
  stroke-width: 0.3;
  stroke-linecap: round;
  opacity: 0.2;
  animation: latir-provisional calc(var(--lexi-duracion-ambiente) / 12) ease-in-out infinite alternate;
}

.trazo-provisional .provisional-linea {
  fill: none;
  stroke: var(--lexi-provisional);
  stroke-width: 0.035;
  stroke-linecap: round;
  stroke-dasharray: 0.08 0.09;
  opacity: 0.92;
}

.provisional-agarre {
  fill: var(--lexi-provisional);
  stroke: var(--lexi-tablero);
  stroke-width: 0.025;
}

/* Pista: anillo discontinuo alrededor del inicio, no un cambio de letra. */
.pista-halo {
  fill: var(--lexi-acento);
  opacity: 0.1;
}

.pista-aro {
  fill: none;
  stroke: var(--lexi-acento);
  stroke-width: 0.035;
  stroke-dasharray: 0.05 0.07;
}

/* Cursor de teclado: doble anillo de foco sobre el módulo. */
.cursor-anillos {
  opacity: 0;
  transition: opacity var(--lexi-duracion-micro) ease-out;
}

.tablero:focus .cursor-anillos {
  opacity: 1;
}

.cursor-anillo {
  fill: none;
  stroke: var(--lexi-foco);
  stroke-width: 0.04;
}

.cursor-anillo-interior {
  fill: none;
  stroke: var(--lexi-foco);
  stroke-width: 0.016;
  opacity: 0.45;
}

/* Relleno suave del cursor: refuerza la celda activa sin tapar la letra. */
.cursor-relleno {
  fill: var(--lexi-foco);
  fill-opacity: 0.06;
}

.controles {
  display: flex;
}

.controles-gestion {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.4rem;
}

.controles-gestion :where(.control, .boton) {
  width: 100%;
}

/* Exportación compacta: tres controles de icono en una sola fila. */
.grupo-botones {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
}

.controles-exportacion {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.controles-exportacion legend {
  width: 100%;
}

.contador {
  color: var(--lexi-texto-suave);
  font-size: 0.78rem;
}

.panel-ayudas {
  display: grid;
  gap: 0.5rem;
}

.ayudas-contador {
  padding: 0.14rem 0.45rem;
  color: var(--lexi-texto-suave);
  font-family: var(--lexi-fuente-letras);
  font-size: 0.66rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  white-space: nowrap;
  background: color-mix(in srgb, var(--lexi-superficie-2) 60%, transparent);
  border: 1px solid var(--lexi-borde);
  border-radius: 2px;
}

.ayudas-filas {
  display: grid;
  gap: 0.35rem;
}

.ayuda-fila {
  width: 100%;
}

/* Fila de ayuda: icono, etiqueta y coste mono a la derecha. */
.ayuda-boton {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  width: 100%;
  min-height: 2.5rem;
  padding: 0.45rem 0.6rem;
  color: var(--lexi-texto);
  font: inherit;
  font-size: 0.86rem;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
  background-color: color-mix(in srgb, var(--lexi-superficie-2) 55%, transparent);
  background-image: linear-gradient(180deg, color-mix(in srgb, white 4%, transparent), transparent);
  border: 1px solid var(--lexi-borde-fuerte);
  border-radius: 3px;
  transition:
    border-color var(--lexi-duracion-micro) ease-out,
    background-color var(--lexi-duracion-micro) ease-out,
    transform var(--lexi-duracion-micro) var(--lexi-curva-suave);
}

.ayuda-etiqueta {
  min-width: 0;
  overflow-wrap: anywhere;
}

.ayuda-boton:focus-visible {
  outline: 2px solid var(--lexi-foco);
  outline-offset: 2px;
}

.ayuda-boton:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.ayuda-boton:hover:not(:disabled) {
  border-color: color-mix(in srgb, var(--lexi-acento) 60%, var(--lexi-borde-fuerte));
  transform: translateY(-1px);
}

/* Pista disponible: acción primaria de la tarjeta. */
.ayuda-primaria {
  background-color: color-mix(in srgb, var(--lexi-acento) 9%, var(--lexi-superficie));
  border-color: color-mix(in srgb, var(--lexi-acento) 52%, var(--lexi-borde));
}

.ayuda-coste {
  margin-left: auto;
  color: var(--lexi-provisional);
  font-family: var(--lexi-fuente-letras);
  font-size: 0.72rem;
  font-weight: 600;
  white-space: nowrap;
}

.ayuda-pista-activa {
  display: flex;
  gap: 0.45rem;
  align-items: flex-start;
  margin: 0.55rem 0 0;
  padding-top: 0.55rem;
  color: var(--lexi-texto-suave);
  font-size: 0.76rem;
  line-height: 1.4;
  border-top: 1px dashed var(--lexi-borde);
}

.ayuda-punto {
  flex: none;
  width: 0.32rem;
  height: 0.32rem;
  margin-top: 0.35rem;
  background: var(--lexi-provisional);
  border-radius: 50%;
}

.aviso-ayuda {
  margin: 0;
  padding: 0.45rem 0.65rem;
  color: var(--lexi-peligro);
  font-size: 0.88rem;
  border: 1px solid color-mix(in srgb, var(--lexi-peligro) 55%, var(--lexi-borde));
  border-radius: 3px;
}

.aviso-datos {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin: 0.75rem 0 0;
  padding: 0.5rem 0.75rem;
  color: var(--lexi-texto);
  font-size: 0.88rem;
  background: var(--lexi-superficie);
  border: 1px solid color-mix(in srgb, var(--lexi-encontrada-2) 55%, var(--lexi-borde));
  border-radius: 4px;
}

.boton-ancho {
  width: 100%;
}

/* Panel de palabras: vidrio con tinte petróleo; el de ayudas, azul-violeta. */
.panel {
  position: relative;
  isolation: isolate;
  z-index: 12;
  min-width: 0;
  padding: 0.95rem 1.05rem 1.15rem;
  background-color: var(--lexi-superficie);
  background-image:
    var(--lexi-luz-panel), var(--lexi-grano-suave), var(--lexi-reflejo),
    linear-gradient(
      155deg,
      var(--lexi-superficie),
      color-mix(in srgb, var(--lexi-superficie) 84%, var(--lexi-logo-1))
    );
  background-size:
    auto,
    160px 160px,
    auto,
    auto;
  background-attachment: fixed, scroll, scroll, scroll;
  background-blend-mode: normal, soft-light, normal, normal;
  border: 1px solid color-mix(in srgb, var(--lexi-logo-1) 20%, var(--lexi-borde));
  border-radius: 4px;
  box-shadow:
    var(--lexi-sombra-suave),
    inset 0 1px 0 color-mix(in srgb, white 6%, transparent);
}

.panel-ayudas {
  z-index: 11;
  background-image:
    var(--lexi-luz-panel), var(--lexi-grano-suave), var(--lexi-reflejo),
    linear-gradient(
      155deg,
      var(--lexi-superficie),
      color-mix(in srgb, var(--lexi-superficie) 84%, var(--lexi-logo-3))
    );
  border-color: color-mix(in srgb, var(--lexi-logo-3) 22%, var(--lexi-borde));
}

.panel-cabecera {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.35rem;
}

.panel h2 {
  margin: 0;
  color: var(--lexi-texto-suave);
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.panel-cuenta {
  color: var(--lexi-texto);
  font-family: var(--lexi-fuente-letras);
  font-size: 1.5rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}

.panel-cuenta small {
  color: var(--lexi-texto-suave);
  font-size: 0.7rem;
  font-weight: 500;
}

.progreso {
  display: grid;
  gap: 0.35rem;
  margin-bottom: 0.9rem;
}

.progreso-texto {
  margin: 0;
  color: var(--lexi-texto-suave);
  font-size: 0.84rem;
}

.progreso-cifra {
  color: var(--lexi-texto);
  font-family: var(--lexi-fuente-letras);
  font-size: 1.5rem;
  font-weight: 600;
  line-height: 1;
}

.progreso-pista {
  position: relative;
  height: 0.4rem;
  overflow: hidden;
  background: var(--lexi-superficie-2);
  border-radius: 2px;
}

.progreso-relleno {
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, var(--lexi-encontrada-1), var(--lexi-encontrada-2));
  border-radius: inherit;
  transform-origin: left center;
  transition: transform var(--lexi-duracion-progreso) var(--lexi-curva-suave);
}

.objetivos {
  display: grid;
  gap: 0.2rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

@media (max-width: 53.99rem) {
  .objetivos-pendientes {
    grid-template-columns: repeat(auto-fit, minmax(min(7.5rem, 100%), 1fr));
  }
}

.objetivo {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  min-width: 0;
  min-height: 1.9rem;
  padding: 0.28rem 0.35rem;
  color: var(--lexi-texto);
  font-family: var(--lexi-fuente-letras);
  font-size: 0.9rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  overflow-wrap: anywhere;
  border-bottom: 1px dashed var(--lexi-borde);
}

.objetivo:last-child {
  border-bottom: 0;
}

/* El texto cede ancho antes que la fila: evita desbordamiento en rejillas estrechas. */
.objetivo-texto {
  min-width: 0;
  overflow-wrap: anywhere;
}

.objetivo-meta,
.objetivo-longitud {
  flex: none;
}

/* Encontradas: filas editoriales con separador superior y puntos a la derecha. */
.objetivos-encontradas .objetivo {
  padding: 0.45rem 0.35rem;
  border-top: 1px solid var(--lexi-borde);
  border-bottom: 0;
}

.icono {
  flex: none;
  width: 1.2rem;
  height: 1.2rem;
}

/* Icono de una fila de ayuda: algo más pequeño y en el acento. */
.ayuda-boton .icono {
  flex: none;
  width: 1.05rem;
  height: 1.05rem;
  color: var(--lexi-acento);
}

.objetivo .icono {
  width: 1rem;
  height: 1rem;
  color: inherit;
}

.objetivo.encontrada {
  color: var(--lexi-encontrada-1);
}

.objetivo.patron-2 {
  color: var(--lexi-encontrada-2);
}

.objetivo.patron-3 {
  color: var(--lexi-encontrada-3);
}

.patron-svg {
  flex: none;
  width: 1.9rem;
  height: 0.7rem;
}

.objetivo-meta {
  margin-left: auto;
  color: var(--lexi-provisional);
  font-family: var(--lexi-fuente-letras);
  font-size: 0.72rem;
  font-weight: 600;
  white-space: nowrap;
}

.panel-subtitulo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin: 0.85rem 0 0.4rem;
  padding-top: 0.6rem;
  color: var(--lexi-texto-suave);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  border-top: 1px dashed var(--lexi-borde);
}

.panel-subtitulo-cuenta {
  color: var(--lexi-texto);
  font-family: var(--lexi-fuente-letras);
  font-size: 0.8rem;
  font-weight: 600;
}

.objetivos-pendientes {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.3rem;
}

.objetivos-pendientes .objetivo {
  min-height: 1.7rem;
  padding: 0.25rem 0.45rem;
  background: color-mix(in srgb, var(--lexi-superficie-2) 45%, transparent);
  border: 1px dashed var(--lexi-borde);
  border-radius: 2px;
}

.objetivo-longitud {
  margin-left: auto;
  color: var(--lexi-texto-suave);
  font-family: var(--lexi-fuente-letras);
  font-size: 0.75rem;
  font-weight: 600;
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
  font-size: 0.92rem;
  font-weight: 500;
  background-color: var(--lexi-superficie);
  background-image: linear-gradient(180deg, color-mix(in srgb, white 5%, transparent), transparent);
  border: 1px solid var(--lexi-borde);
  border-radius: 3px;
  cursor: pointer;
  transition:
    border-color var(--lexi-duracion-micro) ease-out,
    background-color var(--lexi-duracion-micro) ease-out,
    color var(--lexi-duracion-micro) ease-out,
    box-shadow var(--lexi-duracion-micro) ease-out,
    transform var(--lexi-duracion-micro) var(--lexi-curva-suave);
}

.boton:focus-visible {
  outline: 2px solid var(--lexi-foco);
  outline-offset: 2px;
  box-shadow: 0 0 0 5px color-mix(in srgb, var(--lexi-foco) 18%, transparent);
}

.boton:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.boton:hover:not(:disabled) {
  border-color: color-mix(in srgb, var(--lexi-acento) 55%, var(--lexi-borde-fuerte));
  box-shadow: var(--lexi-sombra-suave);
  transform: translateY(-1px);
}

.boton-icono {
  width: 2.75rem;
  padding: 0.5rem;
}

/* Exportación: iconos compactos para que los tres quepan en una fila. */
.controles-exportacion .boton-icono {
  width: 2.5rem;
  min-height: 2.5rem;
  padding: 0.4rem;
}

/* Clúster de cabecera: iconos sin caja propia, unidos por separadores. */
.acciones-cabecera .boton-icono {
  width: 2.6rem;
  min-height: 2.4rem;
  border: 0;
  border-radius: 0;
  background-color: transparent;
  background-image: none;
  box-shadow: none;
}

.acciones-cabecera .boton-icono:hover:not(:disabled) {
  background-color: color-mix(in srgb, var(--lexi-superficie-2) 55%, transparent);
  box-shadow: none;
}

.boton-fantasma {
  background-color: transparent;
  background-image: none;
}

/* Acción principal: degradado de acento, borde claro y un brillo que lo recorre. */
.boton-primario {
  color: var(--lexi-acento-tinta);
  background-color: var(--lexi-acento);
  background-image: linear-gradient(
    105deg,
    color-mix(in srgb, var(--lexi-acento) 88%, black),
    var(--lexi-acento) 38%,
    color-mix(in srgb, var(--lexi-acento) 80%, white) 49%,
    var(--lexi-acento) 60%,
    color-mix(in srgb, var(--lexi-acento) 86%, black)
  );
  background-size: 240% 100%;
  background-position: 0% 50%;
  border-color: color-mix(in srgb, white 24%, var(--lexi-acento));
  box-shadow:
    0 12px 28px -16px color-mix(in srgb, var(--lexi-acento) 55%, transparent),
    inset 0 1px 0 color-mix(in srgb, white 30%, transparent);
  animation: brillo-boton 9s ease-in-out infinite;
}

.boton-primario:hover:not(:disabled) {
  color: var(--lexi-acento-tinta);
  background-color: var(--lexi-acento);
  border-color: color-mix(in srgb, white 40%, var(--lexi-acento));
  box-shadow:
    0 16px 34px -14px color-mix(in srgb, var(--lexi-acento) 60%, transparent),
    inset 0 1px 0 color-mix(in srgb, white 36%, transparent);
}

/* Presión: se hunde un instante; va después del hover primario para ganar el orden. */
.boton:active:not(:disabled) {
  transform: translateY(0) scale(0.985);
}

.boton-en-linea {
  min-height: 1.5rem;
  padding: 0.2rem 0.5rem;
  font-size: 0.82rem;
}

.boton-cerrar {
  width: 2.5rem;
  min-height: 2.5rem;
  padding: 0.4rem;
}

/*
 * Tooltips anclados al control y limitados al viewport (D-03): centrados bajo
 * el control, con ancho máximo y sin `right: 0`. En pantallas estrechas pasan a
 * una pieza fija con márgenes laterales para que ningún contenedor los recorte.
 * El z-index vive dentro del contexto de su superficie; las superficies se
 * ordenan (barra 30, banda 20, paneles 12/11, tablero 8) para que un tooltip no
 * quede bajo la siguiente tarjeta.
 */
.tooltip {
  position: absolute;
  top: calc(100% + 0.5rem);
  left: 50%;
  z-index: 20;
  width: max-content;
  max-width: min(17.5rem, calc(100vw - 1.5rem));
  padding: 0.45rem 0.65rem;
  color: var(--lexi-texto);
  font-size: 0.78rem;
  line-height: 1.35;
  background: var(--lexi-superficie);
  border: 1px solid var(--lexi-borde-fuerte);
  border-radius: 3px;
  box-shadow: var(--lexi-sombra-suave);
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transform: translate(-50%, 0.25rem);
  transition:
    opacity var(--lexi-duracion-micro) ease-out,
    transform var(--lexi-duracion-micro) var(--lexi-curva-suave),
    visibility 0s linear var(--lexi-duracion-micro);
}

/* En la cabecera los controles viven al borde derecho: anclar a la derecha evita
   que el tooltip centrado rebose el viewport en anchos intermedios. */
.acciones-cabecera .tooltip {
  left: auto;
  right: 0.25rem;
  transform: translate(0, 0.25rem);
}

/* Controles alineados a la derecha (indicadores, exportación, panel): el tooltip
   se ancla a su borde derecho para no rebosar el viewport. */
@media (min-width: 30rem) {
  .lado-partida .tooltip,
  .panel-lateral .tooltip {
    left: auto;
    right: 0.25rem;
    transform: translate(0, 0.25rem);
  }

  .lado-partida .control:hover .tooltip,
  .lado-partida .control:focus-within .tooltip,
  .panel-lateral .control:hover .tooltip,
  .panel-lateral .control:focus-within .tooltip {
    transform: translate(0, 0);
  }
}

.control:hover .tooltip,
.control:focus-within .tooltip {
  opacity: 1;
  visibility: visible;
  transform: translate(-50%, 0);
  transition-delay: 0s;
}

.acciones-cabecera .control:hover .tooltip,
.acciones-cabecera .control:focus-within .tooltip {
  transform: translate(0, 0);
}

@media (max-width: 30rem) {
  /* Sin backdrop-filter en la barra que contiene los controles: crea bloque
     contenedor y rompería el anclaje fijo de los tooltips. */
  .barra-global {
    backdrop-filter: none;
  }

  .marca-sufijo {
    display: none;
  }

  .acciones-cabecera {
    width: auto;
    margin-left: auto;
    justify-content: flex-end;
  }

  .tooltip {
    position: fixed;
    top: auto;
    left: 0.75rem;
    right: 0.75rem;
    bottom: 0.75rem;
    width: auto;
    max-width: none;
    transform: none;
  }

  .acciones-cabecera .tooltip {
    left: 0.75rem;
    right: 0.75rem;
    transform: none;
  }

  .control:hover .tooltip,
  .control:focus-within .tooltip,
  .acciones-cabecera .control:hover .tooltip,
  .acciones-cabecera .control:focus-within .tooltip {
    transform: none;
  }
}

/* Configuración y progresión ocupan el viewport; cabecera fija y cuerpo con scroll. */
.configuracion {
  position: fixed;
  inset: 0;
  z-index: 30;
  display: grid;
  padding: 0;
  background: color-mix(in srgb, var(--lexi-fondo) 84%, transparent);
  backdrop-filter: blur(3px);
}

.configuracion-panel {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100dvh;
  max-width: none;
  max-height: none;
  min-height: 0;
  padding: 0;
  overflow: hidden;
  background-color: var(--lexi-superficie);
  background-image:
    var(--lexi-luz-panel), var(--lexi-grano-suave), var(--lexi-reflejo),
    radial-gradient(
      90% 60% at 50% 0%,
      color-mix(in srgb, var(--lexi-acento) 5%, transparent),
      transparent 62%
    ),
    linear-gradient(
      155deg,
      var(--lexi-superficie),
      color-mix(in srgb, var(--lexi-superficie) 84%, var(--lexi-logo-3))
    );
  background-size:
    auto,
    160px 160px,
    auto,
    auto,
    auto;
  background-attachment: fixed, scroll, scroll, scroll, scroll;
  background-blend-mode: normal, soft-light, normal, normal, normal;
  border: 1px solid color-mix(in srgb, var(--lexi-logo-3) 26%, var(--lexi-borde));
  border-radius: 4px;
  box-shadow: var(--lexi-sombra);
  animation: abrir-panel var(--lexi-duracion-panel) var(--lexi-curva-suave) both;
}

.configuracion-cabecera {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: clamp(0.85rem, 2vw, 1.2rem) clamp(1rem, 3vw, 2rem);
  background: color-mix(in srgb, var(--lexi-superficie) 92%, transparent);
  border-bottom: 1px solid var(--lexi-borde);
}

.configuracion-cabecera h2 {
  margin: 0;
  font-size: clamp(1.2rem, 2.4vw, 1.6rem);
}

.configuracion-cuerpo {
  flex: 1;
  min-height: 0;
  padding: clamp(1rem, 2.5vw, 1.6rem) clamp(1rem, 4vw, 2.5rem);
  overflow-y: auto;
}

/* Configuración: tarjetas en retícula de dos columnas. */
form.configuracion-panel .configuracion-cuerpo {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
  align-content: start;
}

form.configuracion-panel .grupo-modo,
form.configuracion-panel .grupo-direcciones,
form.configuracion-panel .grupo-lista,
form.configuracion-panel .grupo-preferencias {
  grid-column: 1 / -1;
}

@media (max-width: 60rem) {
  form.configuracion-panel .configuracion-cuerpo {
    grid-template-columns: minmax(0, 1fr);
  }
}

.grupo {
  position: relative;
  isolation: isolate;
  min-width: 0;
  margin: 0;
  padding: 0.85rem 0.95rem 1rem;
  background-color: color-mix(in srgb, var(--lexi-superficie) 88%, transparent);
  background-image:
    var(--lexi-reflejo),
    linear-gradient(
      155deg,
      var(--lexi-superficie),
      color-mix(in srgb, var(--lexi-superficie) 88%, var(--lexi-logo-2))
    );
  border: 1px solid var(--lexi-borde);
  border-radius: 4px;
  box-shadow: var(--lexi-sombra-suave);
}

.grupo legend {
  padding: 0 0.4rem;
  color: var(--lexi-texto);
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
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
  min-width: 0;
  font-size: 0.9rem;
}

.opcion > span {
  min-width: 0;
  overflow-wrap: anywhere;
}

/* Modo: tarjetas seleccionables. */
.opciones-modo {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(9rem, 100%), 1fr));
  gap: 0.45rem;
  margin-top: 0.2rem;
}

.opcion-tarjeta {
  padding: 0.55rem 0.6rem;
  min-width: 0;
  background: color-mix(in srgb, var(--lexi-superficie-2) 45%, transparent);
  border: 1px solid var(--lexi-borde);
  border-radius: 3px;
  cursor: pointer;
  transition:
    border-color var(--lexi-duracion-micro) ease-out,
    background-color var(--lexi-duracion-micro) ease-out;
}

.opcion-tarjeta:has(input:checked) {
  background: color-mix(in srgb, var(--lexi-acento) 8%, var(--lexi-superficie));
  border-color: color-mix(in srgb, var(--lexi-acento) 40%, var(--lexi-borde));
}

@media (max-width: 30rem) {
  .opciones-modo {
    grid-template-columns: minmax(0, 1fr);
  }
}

/* Direcciones: rejilla de conmutadores tipo brújula. */
.direcciones {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.4rem;
}

.direcciones .opcion {
  justify-content: center;
  padding: 0.45rem 0.3rem;
  font-family: var(--lexi-fuente-letras);
  font-size: 0.8rem;
  font-weight: 600;
  background: color-mix(in srgb, var(--lexi-superficie-2) 40%, transparent);
  border: 1px solid var(--lexi-borde);
  border-radius: 3px;
  cursor: pointer;
}

.direcciones .opcion:has(input:checked) {
  background: color-mix(in srgb, var(--lexi-acento) 8%, var(--lexi-superficie));
  border-color: color-mix(in srgb, var(--lexi-acento) 40%, var(--lexi-borde));
}

@media (max-width: 30rem) {
  .direcciones {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

/* Preferencias: filas de control alineadas. */
.grupo-preferencias .campos {
  grid-template-columns: minmax(0, 1fr);
  gap: 0.45rem;
}

.grupo-preferencias .campos > label {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 0.75rem;
  padding: 0.45rem 0.6rem;
  font-size: 0.9rem;
  background: color-mix(in srgb, var(--lexi-superficie-2) 40%, transparent);
  border: 1px solid var(--lexi-borde);
  border-radius: 3px;
}

.grupo-preferencias .campos > label.opcion {
  display: flex;
  flex-direction: row-reverse;
  justify-content: space-between;
}

.grupo-preferencias select {
  width: auto;
  min-width: 10rem;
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
  border-radius: 3px;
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
  grid-column: 1 / -1;
  margin: 0 0 0.9rem;
  padding: 0.6rem 0.75rem;
  background: color-mix(in srgb, var(--lexi-peligro) 8%, var(--lexi-superficie));
  border: 1px solid color-mix(in srgb, var(--lexi-peligro) 60%, var(--lexi-borde));
  border-radius: 4px;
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
  flex: none;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.6rem;
  padding: 0.85rem clamp(1rem, 4vw, 2.5rem);
  background: color-mix(in srgb, var(--lexi-superficie) 94%, transparent);
  border-top: 1px solid var(--lexi-borde);
}

.celebracion {
  position: fixed;
  inset: 0;
  z-index: 20;
  display: grid;
  place-items: center;
  padding: 1rem;
  background: color-mix(in srgb, var(--lexi-fondo) 82%, transparent);
  backdrop-filter: blur(4px);
}

.celebracion-panel {
  position: relative;
  isolation: isolate;
  width: 100%;
  max-width: 34rem;
  padding: clamp(1.25rem, 4vw, 2rem);
  overflow: hidden;
  background-color: color-mix(in srgb, var(--lexi-superficie) 96%, transparent);
  background-image:
    var(--lexi-luz-panel), var(--lexi-grano-suave), var(--lexi-reflejo),
    radial-gradient(
      90% 70% at 50% 0%,
      color-mix(in srgb, var(--lexi-acento) 6%, transparent),
      transparent 64%
    ),
    linear-gradient(
      155deg,
      color-mix(in srgb, var(--lexi-superficie) 98%, transparent),
      color-mix(in srgb, var(--lexi-superficie) 86%, var(--lexi-logo-2))
    );
  background-size:
    auto,
    160px 160px,
    auto,
    auto,
    auto;
  background-attachment: fixed, scroll, scroll, scroll, scroll;
  background-blend-mode: normal, soft-light, normal, normal, normal;
  border: 1px solid var(--lexi-borde);
  border-radius: 4px;
  box-shadow: var(--lexi-sombra);
  animation: aparecer var(--lexi-duracion-celebracion) var(--lexi-curva-suave) both;
}

.celebracion:focus-visible .celebracion-panel {
  outline: 2px solid var(--lexi-foco);
  outline-offset: 3px;
}

.celebracion-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  margin: 0 0 0.25rem;
  color: var(--lexi-acento);
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.celebracion-eyebrow::before {
  content: "";
  width: 0.35rem;
  height: 0.35rem;
  background: var(--lexi-acento);
  border-radius: 50%;
}

.celebracion h2 {
  margin: 0;
  font-size: clamp(1.5rem, 5vw, 2rem);
  line-height: 1.05;
  letter-spacing: -0.035em;
}

.celebracion p {
  margin: 0.5rem 0 0;
  color: var(--lexi-texto-suave);
}

.celebracion-acciones {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  margin-top: 1.25rem;
}

.confeti {
  position: absolute;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
}

.confeti i {
  position: absolute;
  display: block;
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 2px;
  opacity: 0.5;
  animation: caer var(--lexi-duracion-celebracion) var(--lexi-curva-suave) both;
}

.confeti i:nth-child(1) {
  top: 12%;
  left: 8%;
  background: var(--lexi-encontrada-1);
  transform: rotate(18deg);
}

.confeti i:nth-child(2) {
  top: 62%;
  left: 16%;
  width: 0.4rem;
  height: 0.85rem;
  background: var(--lexi-encontrada-2);
  transform: rotate(-24deg);
}

.confeti i:nth-child(3) {
  top: 26%;
  left: 26%;
  background: var(--lexi-provisional);
  border-radius: 50%;
}

.confeti i:nth-child(4) {
  top: 78%;
  left: 36%;
  width: 0.75rem;
  height: 0.3rem;
  background: var(--lexi-encontrada-3);
  transform: rotate(34deg);
}

.confeti i:nth-child(5) {
  top: 18%;
  right: 9%;
  width: 0.7rem;
  height: 0.7rem;
  background: var(--lexi-encontrada-3);
  transform: rotate(45deg);
}

.confeti i:nth-child(6) {
  top: 68%;
  right: 18%;
  background: var(--lexi-encontrada-1);
  border-radius: 50%;
}

.confeti i:nth-child(7) {
  top: 38%;
  right: 28%;
  width: 0.35rem;
  height: 0.85rem;
  background: var(--lexi-acento);
  transform: rotate(12deg);
}

.confeti i:nth-child(8) {
  top: 7%;
  left: 50%;
  width: 0.4rem;
  height: 0.4rem;
  background: var(--lexi-encontrada-2);
  border-radius: 50%;
}

@keyframes respirar {
  from {
    opacity: 0.55;
  }

  to {
    opacity: 1;
  }
}

@keyframes deriva {
  from {
    transform: translate3d(-1%, -1%, 0) scale(1);
  }

  to {
    transform: translate3d(1%, 1%, 0) scale(1.04);
  }
}

@keyframes entrada {
  from {
    opacity: 0;
    transform: translateY(9px);
  }

  to {
    opacity: 1;
    transform: none;
  }
}

@keyframes aparecer {
  from {
    opacity: 0;
    transform: translateY(10px) scale(0.985);
  }

  to {
    opacity: 1;
    transform: none;
  }
}

@keyframes caer {
  from {
    opacity: 0;
    transform: translateY(-14px) rotate(0);
  }

  to {
    opacity: 0.5;
    transform: translateY(12px) rotate(24deg);
  }
}

/* Destello ocasional: casi todo el ciclo quieto y un único brillo breve. */
@keyframes destello {
  0%,
  72%,
  100% {
    opacity: 1;
  }

  84% {
    opacity: 0.35;
  }
}

/* Punto de estado: late muy despacio. */
@keyframes latido {
  0%,
  100% {
    opacity: 1;
  }

  50% {
    opacity: 0.45;
  }
}

/* Línea inferior de la barra global: un brillo cruza de izquierda a derecha. */
@keyframes borde-brillo {
  0% {
    background-position: -30% 0;
    opacity: 0;
  }

  18% {
    opacity: 0.55;
  }

  55% {
    opacity: 0.3;
  }

  72%,
  100% {
    background-position: 130% 0;
    opacity: 0;
  }
}

/* Tinte de la banda: deriva lenta sobre las demás capas. */
@keyframes deriva-tinte {
  0%,
  100% {
    background-position:
      0% 50%,
      0 0,
      0 0,
      0 0,
      0 0,
      0 0;
  }

  50% {
    background-position:
      100% 50%,
      0 0,
      0 0,
      0 0,
      0 0,
      0 0;
  }
}

/* Brillo que recorre el botón principal cada ciclo, sin mover el contenido. */
@keyframes brillo-boton {
  0%,
  62%,
  100% {
    background-position: 0% 50%;
  }

  84% {
    background-position: 100% 50%;
  }
}

/* Destello de marca: un halo breve, el resto del ciclo en reposo. */
@keyframes destello-marca {
  0%,
  70%,
  100% {
    filter: none;
  }

  82% {
    filter: drop-shadow(0 0 5px color-mix(in srgb, var(--lexi-acento) 45%, transparent));
  }
}

/* Confirmación de palabra: el trazo entra y el halo se abre una sola vez. */
@keyframes confirmar-trazo {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

@keyframes destello-halo {
  from {
    opacity: 0.32;
    stroke-width: 0.44;
  }

  to {
    opacity: 0.08;
    stroke-width: 0.26;
  }
}

@keyframes aparecer-trazo {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

@keyframes latir-provisional {
  from {
    opacity: 0.14;
  }

  to {
    opacity: 0.28;
  }
}

/* Apertura de diálogos: una llegada corta con desenfoque, sin rebote. */
@keyframes abrir-panel {
  from {
    opacity: 0;
    filter: blur(6px);
    transform: translateY(14px) scale(0.985);
  }

  to {
    opacity: 1;
    filter: none;
    transform: none;
  }
}

/* Entrada escalonada de los bloques, una sola vez al montar. */
.anim {
  animation: entrada var(--lexi-duracion-entrada) var(--lexi-curva-suave) both;
  animation-delay: calc(var(--i, 0) * 65ms);
}

@media (prefers-reduced-motion: reduce) {
  .celda,
  .progreso-relleno,
  .banda-pista i,
  .cursor-anillos,
  .tooltip,
  .luz-cursor,
  .boton,
  .boton-primario,
  .ayuda-boton,
  .opcion-tarjeta {
    transition: none;
  }

  .anim,
  .celebracion-panel,
  .confeti i,
  .partida::before,
  .celda-brillo,
  .trazo,
  .trazo-halo,
  .trazo-provisional,
  .provisional-halo,
  .chip-modo::before,
  .chip-estado::before,
  .estado-pausa::before,
  .marca-logo,
  .boton-primario,
  .banda-partida,
  .barra-global::after,
  .configuracion-panel {
    animation: none;
  }

  .luz-cursor {
    display: none;
  }
}

/* Sin puntero fino no hay luz de cursor: en táctil molesta y no aporta. */
@media (pointer: coarse) {
  .luz-cursor {
    display: none;
  }
}

.resumen {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
  gap: 0.2rem 0.9rem;
  margin: 0.85rem 0 0;
  padding: 0.75rem 0 0;
  color: var(--lexi-texto-suave);
  font-size: 0.88rem;
  list-style: none;
  border-top: 1px dashed var(--lexi-borde);
}

.resumen li {
  padding: 0.18rem 0;
}

/* Progresión: dos zonas en escritorio, una columna en móvil. */
.progresion-rejilla {
  display: grid;
  grid-template-areas:
    "estadisticas historial"
    "logros logros";
  grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
  gap: 0.9rem;
  align-items: start;
}

.progresion-estadisticas {
  grid-area: estadisticas;
}

.progresion-historial {
  grid-area: historial;
}

.progresion-logros {
  grid-area: logros;
}

@media (max-width: 60rem) {
  .progresion-rejilla {
    grid-template-areas:
      "estadisticas"
      "historial"
      "logros";
    grid-template-columns: minmax(0, 1fr);
  }
}

.progresion-seccion {
  position: relative;
  isolation: isolate;
  padding: 1rem 1.1rem 1.1rem;
  background-color: color-mix(in srgb, var(--lexi-superficie) 88%, transparent);
  background-image:
    var(--lexi-reflejo),
    linear-gradient(
      155deg,
      var(--lexi-superficie),
      color-mix(in srgb, var(--lexi-superficie) 88%, var(--lexi-logo-1))
    );
  border: 1px solid var(--lexi-borde);
  border-radius: 4px;
  box-shadow: var(--lexi-sombra-suave);
}

.progresion-seccion h3 {
  margin: 0;
  color: var(--lexi-texto);
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.progresion-seccion h4 {
  margin: 0;
  color: var(--lexi-texto-suave);
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

/* Estadísticas: rejilla de tarjetas de dato. */
.estadisticas {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(8.5rem, 1fr));
  gap: 0.5rem;
  margin: 0.75rem 0 0;
}

.estadisticas div {
  padding: 0.55rem 0.7rem;
  background: color-mix(in srgb, var(--lexi-superficie-2) 55%, transparent);
  border: 1px solid var(--lexi-borde);
  border-radius: 3px;
}

.estadisticas dt {
  color: var(--lexi-texto-suave);
  font-size: 0.64rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.estadisticas dd {
  margin: 0.25rem 0 0;
  color: var(--lexi-texto);
  font-family: var(--lexi-fuente-letras);
  font-size: 1.05rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.progresion-grupos {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
  gap: 0.9rem;
  margin-top: 1rem;
}

.grupo-datos {
  min-width: 0;
}

.grupos {
  display: grid;
  gap: 0.3rem;
  margin: 0.45rem 0 0;
  padding: 0;
  color: var(--lexi-texto-suave);
  font-size: 0.82rem;
  list-style: none;
  overflow-wrap: anywhere;
}

.grupos li {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.25rem 0.6rem;
  padding: 0.4rem 0.55rem;
  background: color-mix(in srgb, var(--lexi-superficie-2) 40%, transparent);
  border: 1px solid var(--lexi-borde);
  border-radius: 3px;
}

.grupo-clave {
  color: var(--lexi-texto);
  font-weight: 600;
}

.grupo-datos-texto {
  margin-left: auto;
  color: var(--lexi-texto-suave);
  font-size: 0.76rem;
  text-align: right;
}

/* Historial: filas legibles con fecha, metadatos y puntos separados. */
.historial {
  display: grid;
  gap: 0.4rem;
  margin: 0.75rem 0 0;
  padding: 0;
  list-style: none;
}

.historial li {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 0.6rem;
  align-items: center;
  padding: 0.5rem 0.6rem;
  background: color-mix(in srgb, var(--lexi-superficie-2) 40%, transparent);
  border: 1px solid var(--lexi-borde);
  border-radius: 3px;
}

.historial-fecha {
  color: var(--lexi-texto);
  font-family: var(--lexi-fuente-letras);
  font-size: 0.78rem;
  font-weight: 600;
  white-space: nowrap;
}

.historial-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
  color: var(--lexi-texto-suave);
  font-size: 0.78rem;
}

.historial-meta span + span::before {
  content: "·";
  margin-right: 0.3rem;
  opacity: 0.5;
}

.historial-puntos {
  color: var(--lexi-provisional);
  font-family: var(--lexi-fuente-letras);
  font-size: 0.78rem;
  font-weight: 600;
  white-space: nowrap;
}

/* Logros: rejilla de tarjetas con emblema y estado. */
.logros {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
  gap: 0.5rem;
  margin: 0.75rem 0 0;
  padding: 0;
  list-style: none;
}

.logros li {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 0.6rem;
  align-items: center;
  padding: 0.6rem 0.7rem;
  background: color-mix(in srgb, var(--lexi-superficie-2) 40%, transparent);
  border: 1px solid var(--lexi-borde);
  border-radius: 3px;
  opacity: 0.75;
}

.logros li.desbloqueado {
  background: color-mix(in srgb, var(--lexi-acento) 6%, var(--lexi-superficie));
  border-color: color-mix(in srgb, var(--lexi-acento) 30%, var(--lexi-borde));
  opacity: 1;
}

.logro-emblema {
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  color: var(--lexi-texto-suave);
  background: color-mix(in srgb, var(--lexi-superficie-2) 70%, transparent);
  border: 1px solid var(--lexi-borde);
  border-radius: 50%;
}

.logros li.desbloqueado .logro-emblema {
  color: var(--lexi-acento-tinta);
  background: var(--lexi-acento);
  border-color: var(--lexi-acento);
}

.logro-emblema .icono {
  width: 1rem;
  height: 1rem;
}

.logro-texto {
  display: grid;
  gap: 0.1rem;
  min-width: 0;
}

.logro-texto strong {
  color: var(--lexi-texto);
  font-size: 0.86rem;
}

.logro-desc {
  color: var(--lexi-texto-suave);
  font-size: 0.78rem;
  line-height: 1.35;
}

.logro-estado {
  color: var(--lexi-texto-suave);
  font-size: 0.64rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  white-space: nowrap;
}

.logros li.desbloqueado .logro-estado {
  color: var(--lexi-acento);
}

/* Estados vacíos cuidados, no texto suelto. */
.estado-vacio {
  margin: 0.75rem 0 0;
  padding: 0.85rem 1rem;
  color: var(--lexi-texto-suave);
  font-size: 0.84rem;
  text-align: center;
  background: color-mix(in srgb, var(--lexi-superficie-2) 35%, transparent);
  border: 1px dashed var(--lexi-borde);
  border-radius: 3px;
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
