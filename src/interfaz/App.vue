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
import { crearPartidaInicial } from "./partida-inicial.ts";

const PASOS_TECLA: Record<string, Coordenada> = {
  ArrowUp: { fila: -1, columna: 0 },
  ArrowDown: { fila: 1, columna: 0 },
  ArrowLeft: { fila: 0, columna: -1 },
  ArrowRight: { fila: 0, columna: 1 },
};

export default defineComponent({
  name: "App",
  data() {
    return {
      estado: crearPartidaInicial(),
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
  },
  methods: {
    encontrada(fila: number, columna: number): boolean {
      return esCeldaEncontrada(this.estado, { fila, columna });
    },
    provisional(fila: number, columna: number): boolean {
      return this.estado.provisional.some((celda) => celda.fila === fila && celda.columna === columna);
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
    <h1>LEXIGRID</h1>
    <svg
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
    <ul class="objetivos">
      <li v-for="objetivo in estado.objetivos" :key="objetivo.textoMostrado">
        {{ objetivo.textoMostrado }}
      </li>
    </ul>
  </main>
</template>

<style scoped>
.partida {
  margin: 0 auto;
  max-width: 42rem;
  padding: 1rem;
}

.tablero {
  display: block;
  width: 100%;
  height: auto;
  background: #f8fafc;
  user-select: none;
}

.tablero:focus-visible {
  outline: 2px solid #2563eb;
  outline-offset: 2px;
}

.celda {
  fill: #1e293b;
}

.celda.encontrada {
  fill: #b45309;
  font-weight: 700;
}

.celda.provisional {
  fill: #0e7490;
  font-weight: 700;
}

.tablero:focus .celda.cursor {
  fill: #2563eb;
  text-decoration: underline;
}
</style>
