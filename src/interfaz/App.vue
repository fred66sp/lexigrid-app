<script lang="ts">
import { defineComponent } from "vue";
import {
  cancelarSeleccion,
  completarSeleccion,
  esCeldaEncontrada,
  iniciarSeleccion,
} from "../dominio/partida.ts";
import type { Coordenada } from "../motor/tipos.ts";
import { celdaDePunto, mismaCelda, trayectoriaRecta } from "./coordenadas.ts";
import Icono from "./Icono.vue";
import { CATEGORIA_INICIAL, crearPartidaInicial } from "./partida-inicial.ts";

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

/** Tema forzado ya presente en <html>, si lo hay. El selector no persiste (tk-7). */
function temaForzado(): "light" | "dark" | null {
  const declarado = document.documentElement.dataset.theme;
  return declarado === "light" || declarado === "dark" ? declarado : null;
}

export default defineComponent({
  name: "App",
  components: { Icono },
  data() {
    return {
      estado: crearPartidaInicial(),
      categoria: CATEGORIA_INICIAL,
      /** Tema elegido en esta visita; null significa seguir al sistema. */
      tema: temaForzado(),
      /** La celebración se puede descartar sin reiniciar la partida. */
      descartada: false,
      /** Inicio de una selección por toques o por teclado, pendiente de fin. */
      ancla: null as Coordenada | null,
      punteroId: null as number | null,
      origen: null as Coordenada | null,
      cursor: { fila: 0, columna: 0 } as Coordenada,
    };
  },
  computed: {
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
    celebracionVisible(): boolean {
      return this.completada && !this.descartada;
    },
    objetivosConEstado(): ReadonlyArray<{ texto: string; encontrada: boolean }> {
      return this.estado.objetivos.map((objetivo) => ({
        texto: objetivo.textoMostrado,
        encontrada: this.estado.encontradas.some(
          (encontrada) => encontrada.textoNormalizado === objetivo.textoNormalizado,
        ),
      }));
    },
    esOscuro(): boolean {
      return this.tema ? this.tema === "dark" : sistemaPrefiereOscuro();
    },
    etiquetaTema(): string {
      return this.esOscuro ? "Cambiar a tema claro" : "Cambiar a tema oscuro";
    },
  },
  watch: {
    async completada(ahora: boolean) {
      if (!ahora) return;
      // RF-88: la celebración recibe el foco para anunciarse y poder actuar con teclado.
      await this.$nextTick();
      (this.$refs.celebracion as HTMLElement | undefined)?.focus();
    },
  },
  methods: {
    encontrada(fila: number, columna: number): boolean {
      return esCeldaEncontrada(this.estado, { fila, columna });
    },
    provisional(fila: number, columna: number): boolean {
      return this.estado.provisional.some((celda) => celda.fila === fila && celda.columna === columna);
    },
    alternarTema() {
      const siguiente = this.esOscuro ? "light" : "dark";
      document.documentElement.dataset.theme = siguiente;
      this.tema = siguiente;
    },
    async nuevaPartida() {
      this.estado = crearPartidaInicial();
      this.ancla = null;
      this.punteroId = null;
      this.origen = null;
      this.cursor = { fila: 0, columna: 0 };
      this.descartada = false;
      // El foco estaba en la celebración, que desaparece: vuelve al control estable.
      await this.$nextTick();
      (this.$refs.botonNueva as HTMLButtonElement | undefined)?.focus();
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
      if (evento.button !== 0) return;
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
        this.estado = completarSeleccion(this.estado, this.estado.provisional);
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
    /** Toque o Enter sobre una celda: abre el inicio o cierra la palabra desde el ancla. */
    confirmar(celda: Coordenada) {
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
      this.estado = trayectoria
        ? completarSeleccion(this.estado, trayectoria)
        : iniciarSeleccion(this.estado, [celda]);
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
          Cambia la apariencia entre el modo claro y el oscuro.
        </span>
      </div>
    </header>

    <div class="juego">
      <section class="zona-tablero" aria-labelledby="categoria-titulo">
        <div class="titulo-categoria">
          <h2 id="categoria-titulo">{{ categoria.nombre }}</h2>
          <p>Encuentra las {{ totalObjetivos }} palabras escondidas en la rejilla, en cualquier dirección.</p>
        </div>
        <svg
          ref="tablero"
          class="tablero"
          :viewBox="viewBox"
          role="application"
          aria-label="Tablero de sopa de letras. Flechas para moverse y Enter para seleccionar."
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
              class="celda"
              :class="{
                encontrada: encontrada(indiceFila, indiceColumna),
                provisional: provisional(indiceFila, indiceColumna),
                cursor: cursor.fila === indiceFila && cursor.columna === indiceColumna,
              }"
              :x="indiceColumna + 0.5"
              :y="indiceFila + 0.7"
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
              <span>Nueva partida</span>
            </button>
            <span id="tooltip-nueva" class="tooltip" role="tooltip">
              Genera una partida nueva con otras palabras.
            </span>
          </div>
        </div>
      </section>

      <aside class="panel" aria-labelledby="palabras-titulo">
        <h2 id="palabras-titulo">Palabras</h2>
        <div class="progreso">
          <p id="progreso-texto" class="progreso-texto" aria-live="polite">
            <span class="progreso-cifra">{{ numEncontradas }}</span> de {{ totalObjetivos }} palabras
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
            <span v-if="objetivo.encontrada" class="visualmente-oculto"> (encontrada)</span>
          </li>
        </ul>
      </aside>
    </div>
  </main>

  <section
    v-if="celebracionVisible"
    ref="celebracion"
    class="celebracion"
    role="dialog"
    aria-labelledby="celebracion-titulo"
    aria-describedby="celebracion-texto"
    tabindex="-1"
  >
    <div class="celebracion-panel">
      <p class="celebracion-eyebrow">Completada</p>
      <h2 id="celebracion-titulo">¡Partida completada!</h2>
      <p id="celebracion-texto">Has encontrado las {{ totalObjetivos }} palabras.</p>
      <div class="celebracion-acciones">
        <button class="boton boton-primario" type="button" @click="nuevaPartida">Nueva partida</button>
        <button class="boton" type="button" @click="verTablero">Ver el tablero</button>
      </div>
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
}

.celda.provisional {
  fill: var(--lexi-provisional);
  font-weight: 700;
}

.tablero:focus .celda.cursor {
  fill: var(--lexi-foco);
  text-decoration: underline;
}

.controles {
  display: flex;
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
