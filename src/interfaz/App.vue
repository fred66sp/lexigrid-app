<script lang="ts">
import { defineComponent } from "vue";
import { esCeldaEncontrada } from "../dominio/partida.ts";
import { crearPartidaInicial } from "./partida-inicial.ts";

export default defineComponent({
  name: "App",
  data() {
    return { estado: crearPartidaInicial() };
  },
  computed: {
    tablero() {
      return this.estado.partida.tablero;
    },
    viewBox(): string {
      return `0 0 ${this.tablero.columnas} ${this.tablero.filas}`;
    },
  },
  methods: {
    encontrada(fila: number, columna: number): boolean {
      return esCeldaEncontrada(this.estado, { fila, columna });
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
      role="img"
      aria-label="Tablero de sopa de letras"
    >
      <g v-for="(fila, indiceFila) in tablero.celdas" :key="indiceFila">
        <text
          v-for="(letra, indiceColumna) in fila"
          :key="indiceColumna"
          class="celda"
          :class="{ encontrada: encontrada(indiceFila, indiceColumna) }"
          :x="indiceColumna + 0.5"
          :y="indiceFila + 0.7"
          text-anchor="middle"
          font-size="0.7"
        >{{ letra }}</text>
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
}

.celda {
  fill: #1e293b;
}

.celda.encontrada {
  fill: #b45309;
  font-weight: 700;
}
</style>
