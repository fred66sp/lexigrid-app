<script lang="ts">
/**
 * Iconos SVG en línea de la interfaz (RF-87): trazo de 1.75 sobre retícula de
 * 24, color heredado con `currentColor` y decorativos para el lector de
 * pantalla (el nombre lo aporta el control que los contiene). Catálogo y
 * criterios: docs/DESIGN.md.
 */
import { defineComponent } from "vue";

export type NombreIcono =
  | "nueva"
  | "claro"
  | "oscuro"
  | "encontrada"
  | "ajustes"
  | "pausa"
  | "reanudar"
  | "abandonar"
  | "progreso"
  | "desafio"
  | "descargar"
  | "imprimir"
  | "cerrar"
  | "pista"
  | "revelar"
  | "solucion";

export default defineComponent({
  name: "IconoInterfaz",
  props: {
    nombre: { type: String as () => NombreIcono, required: true },
  },
});
</script>

<template>
  <svg
    class="icono"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.75"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <template v-if="nombre === 'nueva'">
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
    </template>
    <template v-else-if="nombre === 'claro'">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="M4.93 4.93l1.41 1.41" />
      <path d="M17.66 17.66l1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="M6.34 17.66l-1.41 1.41" />
      <path d="M19.07 4.93l-1.41 1.41" />
    </template>
    <template v-else-if="nombre === 'oscuro'">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </template>
    <template v-else-if="nombre === 'encontrada'">
      <path d="M20 6L9 17l-5-5" />
    </template>
    <template v-else-if="nombre === 'ajustes'">
      <path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h6M14 18h6" />
      <circle cx="16" cy="6" r="2" />
      <circle cx="8" cy="12" r="2" />
      <circle cx="12" cy="18" r="2" />
    </template>
    <template v-else-if="nombre === 'pausa'">
      <path d="M8 5v14M16 5v14" />
    </template>
    <template v-else-if="nombre === 'reanudar'">
      <path d="M7 4l13 8-13 8z" />
    </template>
    <template v-else-if="nombre === 'abandonar'">
      <path d="M6 6l12 12M18 6l-12 12" />
    </template>
    <template v-else-if="nombre === 'progreso'">
      <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
    </template>
    <template v-else-if="nombre === 'desafio'">
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </template>
    <template v-else-if="nombre === 'descargar'">
      <path d="M12 3v12" />
      <path d="M7 11l5 5 5-5" />
      <path d="M4 20h16" />
    </template>
    <template v-else-if="nombre === 'imprimir'">
      <path d="M7 9V3h10v6" />
      <rect x="3" y="9" width="18" height="8" rx="2" />
      <path d="M7 17h10v4H7z" />
    </template>
    <template v-else-if="nombre === 'cerrar'">
      <path d="M6 6l12 12M18 6l-12 12" />
    </template>
    <template v-else-if="nombre === 'pista'">
      <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3 11v2h6v-2a6 6 0 0 0-3-11z" />
    </template>
    <template v-else-if="nombre === 'revelar'">
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z" />
      <circle cx="12" cy="12" r="2.5" />
    </template>
    <template v-else-if="nombre === 'solucion'">
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <path d="M8 12l3 3 5-6" />
    </template>
  </svg>
</template>
