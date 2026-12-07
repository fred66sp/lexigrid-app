# Sistema de diseño de LEXIGRID

Contrato visual del producto (RF-87, RNF-02, RNF-19). La fuente única de tokens y
tipografías es `src/interfaz/tema.css`; este documento la explica y registra las
decisiones que afectan a terceros. El alcance de este corte es el sistema de
tokens aplicado a la vista actual, sin selector de apariencia ni animaciones: el
selector es material del corte B.

## Identidad

Dos atmósferas, una misma marca:

- **Modo oscuro:** fondos azul noche, superficies diferenciadas y acentos
  turquesa. Es la atmósfera de juego en interiores y de sesión larga.
- **Modo claro:** fondos cálidos, tonos naturales y acentos verdes. Es la
  atmósfera de lectura diurna, cercana al papel.

La marca es una rejilla: el logotipo usa una rejilla de 3×3 celdas con cinco
celdas resaltadas en forma de «L» de LEXIGRID, leída como una palabra encontrada
en diagonal. Rejilla y palabra encontrada, sin degradados, sombras ni
decoración añadida. La tipografía y el color sostienen la jerarquía; no hay
efectos que compitan con el tablero.

## Conmutación de tema

Mecanismo en `src/interfaz/tema.css`:

1. El **modo claro es el valor inicial** (`:root`).
2. `@media (prefers-color-scheme: dark)` aplica el modo oscuro cuando el sistema
   lo prefiere.
3. El atributo `data-theme="dark"` o `data-theme="light"` en `<html>` **fuerza**
   un modo e ignora la preferencia del sistema. Es el punto de apoyo del
   selector de apariencia del corte B y de las pruebas.

No hay JavaScript de tema ni parpadeo en la primera carga: el navegador resuelve
la preferencia antes de pintar. El bloque oscuro está declarado dos veces (media
query y atributo) porque CSS no permite reutilizar un grupo de declaraciones;
`src/interfaz/tema.test.ts` comprueba que ambos bloques no divergen. La propiedad
`color-scheme` se declara por tema y en `index.html` para que los controles
nativos acompañen.

## Tokens

Nombre semántico con prefijo `--lexi-`. Los colores están en `tema.css`; ningún
componente escribe un hexadecimal.

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--lexi-fondo` | `#fbf7f0` | `#0b1320` | Fondo de página |
| `--lexi-superficie` | `#f2ebdd` | `#131f31` | Superficie del tablero |
| `--lexi-texto` | `#1d2b24` | `#e8eef7` | Texto primario (título) |
| `--lexi-texto-suave` | `#4f5d51` | `#a9b7cc` | Texto secundario (objetivos) |
| `--lexi-borde` | `#d8cdb8` | `#2a3a52` | Bordes y separadores |
| `--lexi-foco` | `#0b6b45` | `#7dd3fc` | Anillo de foco y cursor de teclado |
| `--lexi-letra` | `#24352c` | `#dbe6f2` | Letras del tablero |
| `--lexi-encontrada-1` | `#1a6b45` | `#5eead4` | Paleta de encontradas, tono 1 (verde/turquesa) |
| `--lexi-encontrada-2` | `#8a5a00` | `#fbbf24` | Paleta de encontradas, tono 2 (ocre/ámbar) |
| `--lexi-encontrada-3` | `#a63d2f` | `#fda4af` | Paleta de encontradas, tono 3 (terracota/rosa) |
| `--lexi-encontrada-4` | `#5b4b9e` | `#c4b5fd` | Paleta de encontradas, tono 4 (violeta) |
| `--lexi-provisional` | `#0f5f8a` | `#bef264` | Selección provisional en curso |
| `--lexi-logo-fondo` | `#1d2b24` | `#131f31` | Fondo del logotipo en línea |
| `--lexi-logo-celda` | `#4f5d51` | `#33506b` | Celdas neutras del logotipo |
| `--lexi-logo-acento` | `#86d9a8` | `#5eead4` | Celdas resaltadas del logotipo |

Tokens compartidos por ambos modos:

| Token | Valor |
|---|---|
| `--lexi-fuente-interfaz` | `"Fira Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` |
| `--lexi-fuente-letras` | `"Inconsolata", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` |

La paleta de encontradas son cuatro tonos de matiz distinta para distinguir
palabras vecinas. La vista actual aplica el tono 1 a toda celda encontrada
porque el estado de dominio todavía no expone a qué palabra pertenece cada
celda; los tonos 2–4 quedan definidos y verificados para cuando exista esa
información, sin inventar estado en la interfaz.

## Tipografías

Estrategia: **entrega local sin CDN** (RF-90), con `@font-face`, `font-display:
swap` y pilas de respaldo del sistema. Fira Sans viste la interfaz; Inconsolata
viste las letras del tablero y los futuros indicadores numéricos.

| Familia | Pesos | Ficheros (`public/fonts/`) | Tamaño |
|---|---|---|---|
| Fira Sans | 400, 500, 600, 700 | `fira-sans-400.woff2` … `fira-sans-700.woff2` | 24–28 KB cada uno |
| Inconsolata (variable) | 400–700 | `inconsolata-var.woff2` | 34 KB |

`index.html` precarga Fira Sans 400 e Inconsolata; las demás variantes cargan
bajo demanda del navegador.

### Registro de contenido externo (RF-48)

| Contenido | Fuente | Licencia | Comprobado |
|---|---|---|---|
| Fira Sans (subconjunto latino, woff2 v18) | Google Fonts API (`fonts.googleapis.com`), fuentes servidas desde `fonts.gstatic.com` | SIL Open Font License 1.1 (`public/fonts/OFL-FiraSans.txt`, `google/fonts/ofl/firasans`) | 2026-12-07 |
| Inconsolata (subconjunto latino, woff2 v37, variable) | Google Fonts API (`fonts.googleapis.com`), fuentes servidas desde `fonts.gstatic.com` | SIL Open Font License 1.1 (`public/fonts/OFL-Inconsolata.txt`, `google/fonts/ofl/inconsolata`) | 2026-12-07 |

Los textos de licencia viajan con los ficheros. No se usa ningún otro recurso
externo; el logotipo y el favicon son originales del proyecto.

## Logotipo y favicon

- **Logotipo:** SVG en línea dentro del `<h1>` de `src/interfaz/App.vue` (32×32,
  contenedor redondeado, rejilla de 3×3 y cinco celdas de acento en forma de
  «L»). Es decorativo (`aria-hidden="true"`) y el nombre accesible del título es
  el texto «LEXIGRID», que se conserva en el `h1`. Los colores salen de tokens,
  así que se adapta al tema sin duplicar el recurso.
- **Favicon:** `public/favicon.svg` con la misma geometría y la paleta oscura
  fija, para leerse sobre la barra del navegador en cualquier tema. No hay
  versión raster (RF-18).
- Sin animación, sin degradados y sin sombras en la marca.

## Contraste

Criterio WCAG 2.2 AA: 4.5:1 para texto normal. Las parejas se prueban sobre los
hexadecimales reales de `tema.css` con la utilidad `src/interfaz/contraste.ts`
(luminancia relativa y relación de contraste) en `src/interfaz/tema.test.ts`.
No se usa la excepción de 3:1 para texto grande, y el indicador de foco —no
textual, al que bastaría 3:1— también supera 4.5:1. Umbral aplicado: 4.5:1 sin
excepciones.

Medición observada (claro / oscuro):

| Pareja | Claro | Oscuro |
|---|---|---|
| Texto primario sobre fondo | 13.82 | 15.96 |
| Texto secundario sobre fondo | 6.52 | 9.16 |
| Letras sobre superficie del tablero | 10.92 | 13.10 |
| Encontrada 1 sobre superficie | 5.48 | 11.20 |
| Encontrada 2 sobre superficie | 5.00 | 9.92 |
| Encontrada 3 sobre superficie | 5.32 | 8.76 |
| Encontrada 4 sobre superficie | 6.01 | 8.97 |
| Provisional sobre superficie | 5.85 | 12.68 |
| Foco sobre fondo | 6.14 | 11.16 |
| Foco sobre superficie | 5.53 | 9.93 |

La superficie del tablero se separa del fondo por tono, no por contraste de
texto (1.11:1), de forma deliberadamente contenida para no competir con las
letras.

## Aplicación

- `src/interfaz/tema.css` importa desde `src/main.ts`.
- `src/interfaz/App.vue` conserva `<style scoped>` y toma todos los colores de
  `var(--lexi-…)`; el `background` del tablero, el foco, las letras, encontradas,
  provisional, cursor y la cabecera con logotipo están tokenizados.
- `index.html` declara `icon`, `color-scheme` y las precargas de fuente.
- Sin cambios de interacción ni de comportamiento: la vista sigue derivando del
  estado de dominio (RF-34).

## Verificación

Ejecutado el 2026-12-07:

- `npm run typecheck`: sin errores.
- `npm run test`: 245 pruebas en 11 ficheros, todas verdes (220 previas y 25 del
  sistema de diseño: 20 de contraste, consistencia de tokens, mecanismo de tema,
  ausencia de hexadecimales en `App.vue` y cabecera con logotipo).
- `npm run lint`: Biome sin diagnósticos.
- `grep -rnE '#[0-9a-fA-F]{3,8}\b' src/interfaz/App.vue`: sin resultados.
- Logotipo y favicon son SVG; el tablero no incorpora raster.

Límite declarado: **validación visual pendiente**. No hay navegador ni captura
disponible en este entorno; el contraste es una medición programática, no una
inspección del render, y la revisión visual en navegador real sigue siendo
necesaria para el cierre de la identidad.

## Gobierno

- Los valores de `tema.css` son el contrato; no se copian a otros ficheros ni se
  sobrescriben en componentes.
- Un cambio de paleta exige actualizar `tema.css`, la tabla de este documento y
  volver a ejecutar `npm run test`; la prueba de contraste es la puerta.
- Añadir una pareja de colores a la interfaz exige añadirla a la prueba.
- La paleta de encontradas se aplica por palabra cuando el estado la exponga;
  hasta entonces, la vista usa el tono 1.
