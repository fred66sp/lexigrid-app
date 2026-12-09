# Sistema de diseño de LEXIGRID

Contrato visual del producto (RF-85 a RF-89, RNF-02, RNF-19). La fuente única de
tokens y tipografías es `src/interfaz/tema.css`; este documento la explica y
registra las decisiones que afectan a terceros. Este contrato cubre el layout de
escritorio y móvil, el selector de apariencia, la iconografía, los tooltips, el
indicador de progreso, el resumen final, el movimiento, la gestión de partidas,
las ayudas, la puntuación, la progresión y las preferencias persistidas.

## Identidad

Dos atmósferas, una misma marca:

- **Modo oscuro:** fondos azul noche, superficies diferenciadas y acentos
  turquesa. Es la atmósfera de juego en interiores y de sesión larga.
- **Modo claro:** fondos cálidos, tonos naturales y acentos verdes. Es la
  atmósfera de lectura diurna, cercana al papel.

La marca es una rejilla: el logotipo usa cuatro módulos redondeados de 2×2 —
dos en acento turquesa/verde, uno azul y uno violeta— leídos como una palabra
encontrada. Rejilla y palabra encontrada, sin degradados ni decoración añadida.
La tipografía y el color sostienen la jerarquía; no hay efectos que compitan con
el tablero.

## Conmutación de tema

Mecanismo en `src/interfaz/tema.css`:

1. El **modo claro es el valor inicial** (`:root`).
2. `@media (prefers-color-scheme: dark)` aplica el modo oscuro cuando el sistema
   lo prefiere.
3. El atributo `data-theme="dark"` o `data-theme="light"` en `<html>` **fuerza**
   un modo e ignora la preferencia del sistema.

El **selector de apariencia** de la cabecera es un único botón con icono de sol o
luna. Al pulsarlo, `App.vue` escribe `data-theme` en `<html>` y el cambio es
inmediato: no recarga y no hay JavaScript de tema en la carga inicial. La
elección se guarda como preferencia en el puerto de persistencia
(`src/persistencia/`) y se restaura al abrir. Si no hay tema forzado, el icono y
el nombre accesible reflejan la preferencia del sistema; `matchMedia` se consulta
con guarda porque jsdom no lo implementa. El botón de la cabecera alterna entre
claro y oscuro; el panel de configuración ofrece además «Seguir al sistema», que
retira el tema forzado.
Limitación declarada: si el sistema cambia de modo con la página abierta y no hay
tema forzado, el CSS reacciona pero el icono no se reevalúa hasta recargar.

No hay parpadeo en la primera carga: el navegador resuelve la preferencia antes
de pintar. El bloque oscuro está declarado dos veces (media query y atributo)
porque CSS no permite reutilizar un grupo de declaraciones; `src/interfaz/tema.test.ts`
comprueba que ambos bloques no divergen. La propiedad `color-scheme` se declara
por tema y en `index.html` para que los controles nativos acompañen.

## Tokens

Nombre semántico con prefijo `--lexi-`. Los colores están en `tema.css`; ningún
componente escribe un hexadecimal. La paleta «LEXIGRID Studio» añade capas de
superficie, tablero y celda propios, un borde fuerte para límites de control y
tres tonos de palabra encontrada.

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--lexi-fondo` | `#f8f5ec` | `#0b1320` | Fondo de página |
| `--lexi-superficie` | `#ffffff` | `#101c2c` | Tarjetas, panel y diálogos |
| `--lexi-superficie-2` | `#e8ebe1` | `#17283a` | Superficie hundida: pistas y campos |
| `--lexi-tablero` | `#fbfaf4` | `#0c1725` | Lienzo del tablero |
| `--lexi-celda` | `#f5f2e9` | `#142234` | Módulo de cada letra |
| `--lexi-celda-borde` | `#e6e3db` | `#1f2d3f` | Separación decorativa entre módulos |
| `--lexi-texto` | `#17211c` | `#e7eef7` | Texto primario |
| `--lexi-texto-suave` | `#55645b` | `#9fb1c4` | Texto secundario y etiquetas |
| `--lexi-letra` | `#25332c` | `#dce6f2` | Letras del tablero |
| `--lexi-borde` | `#d4d7ca` | `#2a3f55` | Bordes decorativos y separadores |
| `--lexi-borde-fuerte` | `#727d72` | `#607891` | Límite de controles (3:1) |
| `--lexi-acento` | `#1e6e57` | `#5eead4` | Acento de marca y controles primarios |
| `--lexi-acento-tinta` | `#ffffff` | `#06251f` | Texto sobre acento |
| `--lexi-foco` | `#1e6e57` | `#5eead4` | Anillo de foco, cursor y pista |
| `--lexi-encontrada-1` | `#1f6f5c` | `#5eead4` | Encontradas patrón 1: sólido + puntos |
| `--lexi-encontrada-2` | `#2f5fa8` | `#83adfc` | Encontradas patrón 2: trazo + anillos |
| `--lexi-encontrada-3` | `#6b4ba8` | `#baa2ff` | Encontradas patrón 3: puntos + rombos |
| `--lexi-provisional` | `#8a5a00` | `#f4c97a` | Selección provisional |
| `--lexi-peligro` | `#9e2f2f` | `#ff9b9b` | Urgencia y errores |
| `--lexi-logo-1` | `#1e6e57` | `#5eead4` | Módulos principales de la marca |
| `--lexi-logo-2` | `#2f5fa8` | `#83adfc` | Módulo azul de la marca |
| `--lexi-logo-3` | `#6b4ba8` | `#baa2ff` | Módulo violeta de la marca |
| `--lexi-luz` | `#1e6e57` | `#5eead4` | Luz ambiental que sigue al puntero |

Tokens compartidos por ambos modos:

| Token | Valor |
|---|---|
| `--lexi-fuente-interfaz` | `"Fira Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` |
| `--lexi-fuente-letras` | `"Inconsolata", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` |
| `--lexi-duracion-micro` | `150ms` (hover, foco, tooltips y cursor) |
| `--lexi-duracion-entrada` | `220ms` (entrada escalonada de bloques) |
| `--lexi-duracion-progreso` | `220ms` (barra y contador) |
| `--lexi-duracion-panel` | `320ms` (apertura de diálogos y luz de cursor) |
| `--lexi-duracion-palabra` | `480ms` (confirmación del trazo encontrado) |
| `--lexi-duracion-celebracion` | `900ms` (tarjeta final y confeti) |
| `--lexi-duracion-ambiente` | `24s` (halos de fondo en alternancia) |
| `--lexi-curva-suave` | `cubic-bezier(0.22, 1, 0.36, 1)` (llegadas sin rebote) |
| `--lexi-sombra` | `0 24px 64px -34px rgba(0, 0, 0, 0.9)` |
| `--lexi-sombra-suave` | `0 14px 34px -24px rgba(0, 0, 0, 0.8)` |
| `--lexi-grano` | SVG `feTurbulence` en `data:` URI (textura de superficie) |
| `--lexi-grano-suave` | La misma textura con alfa 0,3 para las capas `soft-light` |
| `--lexi-reflejo` | `linear-gradient` blanco al 7 % (reflejo superior) |
| `--lexi-luz-alfa` | `0%` en reposo; `13%` con `[data-luz="activa"]` (puntero fino y sin reduce) |
| `--lexi-luz-panel` | `radial-gradient` con `--lexi-luz` y `--lexi-luz-alfa`, posicionado por `--luz-x`/`--luz-y` |
| `--lexi-tinte-banda` | `linear-gradient` de acento al 6 % que deriva en la banda de partida |

**Radios:** paneles, tarjetas y diálogos a `4px`; controles, botones y campos a
`3px`; chips, insignias y pistas a `2px`. Las formas tipo píldora y los círculos
quedan solo donde la geometría lo exige (indicadores de estado y confeti
circular). No hay un token de radio: los valores viven en `App.vue`, junto a la
superficie que los usa.

Los tokens de duración y elevación viven en `:root` y no dependen del tema. Con
`prefers-reduced-motion: reduce`, `tema.css` reduce los siete tokens de duración
a `0.01ms`; todo el movimiento que los consume termina de inmediato sin usar
`!important`.

Las encontradas son **tres** tonos con **tres** patrones que rotan en el orden de
hallazgo: sólido con puntos, trazo discontinuo con anillos y punteado con rombos.
El color y el patrón se derivan de la colocación real (`estado.encontradas`), no
de un cuarto token sin uso.

## Tipografías

Estrategia: **entrega local sin CDN** (RF-90), con `@font-face`, `font-display:
swap` y pilas de respaldo del sistema. Fira Sans viste la interfaz; Inconsolata
viste las letras del tablero, las palabras del panel y la cifra del progreso.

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
  contenedor redondeado y cuatro módulos de 2×2: dos en `--lexi-logo-1`, uno en
  `--lexi-logo-2` y uno en `--lexi-logo-3`). Es decorativo
  (`aria-hidden="true"`) y el nombre accesible del título es el texto
  «LEXIGRID», que se conserva en el `h1`. Los colores salen de tokens, así que
  se adapta al tema sin duplicar el recurso.
- **Favicon:** `public/favicon.svg` con la misma geometría y la paleta oscura
  fija, para leerse sobre la barra del navegador en cualquier tema. No hay
  versión raster (RF-18).
- Sin animación ni degradados en la marca; la sombra de la pieza viene del
  token `--lexi-sombra-suave` y no de un valor local.

## Contraste

Criterio WCAG 2.2 AA: 4.5:1 para texto normal y 3:1 para elementos gráficos
necesarios. Las parejas se prueban sobre los hexadecimales reales de
`tema.css` con la utilidad `src/interfaz/contraste.ts` (luminancia relativa y
relación de contraste) en `src/interfaz/tema.test.ts`. No se usa la excepción de
3:1 para texto grande, y el indicador de foco —no textual, al que bastaría
3:1— también supera 4.5:1.

Medición observada (claro / oscuro), 14 parejas de texto y 6 de elementos
gráficos medidas por tema en `tema.test.ts`:

| Pareja | Claro | Oscuro |
|---|---|---|
| Texto primario sobre fondo | 15.16 | 15.93 |
| Texto secundario sobre fondo | 5.73 | 8.47 |
| Texto primario sobre superficie | 16.53 | 14.68 |
| Texto secundario sobre superficie | 6.25 | 7.81 |
| Texto primario sobre superficie-2 | 13.69 | 12.83 |
| Letras sobre celda | 11.81 | 12.72 |
| Letras sobre superficie | 13.22 | 13.59 |
| Encontrada 1 sobre superficie | 6.02 | 11.59 |
| Encontrada 2 sobre superficie | 6.32 | 7.63 |
| Encontrada 3 sobre superficie | 6.57 | 7.92 |
| Provisional sobre superficie | 5.93 | 11.01 |
| Tinta de acento sobre acento | 6.13 | 10.99 |
| Foco sobre fondo | 5.63 | 12.58 |
| Foco sobre superficie | 6.13 | 11.59 |
| Relleno de progreso sobre su pista (gráfico, 3:1) | 4.12 | 7.32 |
| Encontrada 1 sobre celda (gráfico, 3:1) | 5.38 | 10.85 |
| Encontrada 2 sobre celda (gráfico, 3:1) | 5.65 | 7.15 |
| Encontrada 3 sobre celda (gráfico, 3:1) | 5.87 | 7.42 |
| Provisional sobre celda (gráfico, 3:1) | 5.29 | 10.31 |
| Borde fuerte sobre superficie-2 (gráfico, 3:1) | 3.56 | 3.28 |

La superficie del tablero se separa del fondo por tono, no por contraste de
texto, de forma deliberadamente contenida para no competir con las letras. La
celda y su borde son decorativos; el borde que delimita controles es
`--lexi-borde-fuerte`, que supera 3:1 sobre `--lexi-superficie-2` en ambos
temas. Los ajustes claros documentados en la propuesta (`#22775f → #1e6e57`,
`#2f5fa8` para texto azul y `#8a5a00` para el ámbar) quedan aplicados.

## Layout (RF-85, RF-86)

Decisión: **CSS Grid con una única media query**, no container queries. La
composición depende del ancho de la ventana (es una aplicación de página
completa, no un panel embebido en contenedores distintos), así que un umbral
`min-width: 54rem` basta y evita la complejidad de declarar contenedores
nombrados.

- **Cabecera sin menú (ronda 3):** `header.cabecera` contiene una
  `.barra-global` con la marca a la izquierda (logotipo en baldosa con anillo de
  intensidad, wordmark «LEXIGRID» con tracking amplio y «Studio» en mono versalita
  separado por hairline) y, a la derecha, un clúster de instrumento con
  **Apariencia**, **Configuración** y **Progresión** como controles de icono
  separados por hairlines, con tooltip y nombre accesible. No hay menú de
  navegación ni botón de ayuda. Debajo, la `.banda-partida` (categoría
  protagonista a gran escala, intro medida, meta **modo · dificultad ·
  dimensiones** en mono; indicadores de progreso, tiempo y puntos con
  **pausa/reanudar** integrada; **Desafío diario** y **Nueva partida** alineados).
  El panel lateral conserva el orden palabras con progreso, encontradas con
  patrón y pendientes; ayudas con coste; acciones Reiniciar/Abandonar; y
  exportación e impresión en una fila compacta. El orden del documento es el de
  lectura y tabulación.
- **Ancho completo:** `.partida` no tiene tope de columna (`max-width: 74rem`
  eliminado); usa `padding` fluido y reparte el espacio disponible. El tablero
  conserva un máximo de legibilidad (`min(42rem, 100%)`) centrado en su tarjeta, y
  el panel acompaña a la derecha sin `sticky`.
- **Escritorio (≥ 54rem):** `.juego` usa
  `grid-template-columns: minmax(0, 1fr) minmax(0, 21rem)`. La banda de partida
  mantiene dos columnas (título y datos) con hairline vertical entre ambas; por
  debajo de 54rem pasa a una.
- **Móvil (< 54rem, incluido 320 px):** una sola columna en el mismo orden:
  banda, tablero, palabras, ayudas, acciones y exportación. La lista de palabras
  pasa a rejilla compacta (`repeat(auto-fit, minmax(7.5rem, 1fr))`); el resto es
  una columna.
- **Modales a viewport completo:** Configuración y Progresión ocupan el 100 % del
  ancho y del alto (`100dvh`), con cabecera del diálogo fija, cuerpo con scroll
  interno y cierre con aspa (icono `cerrar`, `aria-label` «Cerrar»); Escape
  también cierra. Se conserva `role="dialog"`, `aria-modal="true"` y el foco
  inicial en la sección. El resumen final no es modal y conserva su tarjeta
  centrada (`max-width: 34rem`).
- **Adaptación horizontal:** columnas `minmax(0, 1fr)`, `min-width: 0`
  en los hijos de rejilla, tablero `width: 100%` con `max-width`, palabras con
  `overflow-wrap: anywhere`, relleno de página fluido y tooltips limitados a
  `min(17.5rem, calc(100vw - 1.5rem))`. No se usa `overflow-x: hidden` como
  parche: ocultaría el defecto en vez de corregirlo. El PO confirma que el
  scroll horizontal observado ha desaparecido; no se ha medido el render de
  la versión final en navegador. Los botones principales
  mantienen 44 px de alto; los compactos de exportación, 40 px, por encima del
  mínimo táctil de 24 px.

## Materiales por superficie

Cada familia compone su material visible en `App.vue` con capas de
`background-image` sobre los tokens: gradiente base, reflejo superior
(`--lexi-reflejo`), tinte de la familia, textura (`--lexi-grano-suave` con
`background-blend-mode: soft-light`) y luz de puntero (`--lexi-luz-panel`) en la
propia superficie, por debajo del contenido. Ningún panel comparte exactamente
el mismo fondo.

El **borde de intensidad** se pinta con un `::before` de 1 px y gradiente
acento→violeta recortado con la técnica de máscara de la maqueta
(`padding: 1px`, `mask: linear-gradient(black 0 0) content-box,
linear-gradient(black 0 0)` y `mask-composite: exclude`), con prefijos
`-webkit-` para WebKit. La barra global añade una línea inferior animada
(`borde-brillo`).

| Familia | Composición | Dónde |
|---|---|---|
| Barra global | Vidrio horizontal, reflejo, grano, luz, línea inferior animada y borde degradado | Marca y clúster de controles |
| Banda de partida | Vidrio luminoso con tinte a la deriva, luz de puntero y borde de acento | Categoría, meta, indicadores y acciones |
| Indicadores | Superficie hundida con sombra interior y separadores hairline | Progreso, tiempo, puntos y pausa |
| Tablero | Mate con grano, viñeta interior y borde tenue; sin luz de puntero | Tarjeta y rejilla SVG |
| Palabras | Vidrio con tinte petróleo (`--lexi-logo-1`), grano, reflejo y luz | Progreso, encontradas y pendientes |
| Ayudas | Vidrio azul-violeta (`--lexi-logo-3`), grano, reflejo y luz | Pista, revelar y solución |
| Botones | Reflejo superior; el primario añade degradado de acento, borde claro y brillo; el fantasma es transparente | Controles y acción principal |
| Diálogos | Vidrio elevado con tinte violeta, grano, reflejo, luz y borde degradado | Configuración, progresión y resumen |

Los degradados y la luz modifican el fondo sobre el que se lee el texto. Las
pruebas de contraste de tokens no acreditan el contraste de todas las
combinaciones renderizadas; esa medición queda pendiente.

La **exportación** ocupa una fila: tres botones de icono de 2,5 rem con
`aria-label` completo, texto oculto para lectores y tooltip; el `legend`
«Exportar e imprimir» se conserva; el ajuste real a 320 px está pendiente de
medición en navegador.

## Ayudas, Progresión y Configuración (ronda 3)

- **Ayudas:** tres filas de ancho completo con icono (`pista`, `revelar`,
  `solucion`), etiqueta y coste mono en ámbar a la derecha. La pista disponible
  recibe `ayuda-primaria` (tinte de acento); deshabilitada baja a 0,45 de opacidad
  sin perder legibilidad. La cabecera lleva el contador «N usada» como chip y la
  pista activa se anuncia en una línea de estado con punto y separador
  discontinuo superior.
- **Progresión:** el diálogo conserva su cabecera con aspa y el cuerpo a
  viewport completo. En escritorio usa dos zonas (estadísticas a la izquierda,
  historial a la derecha) y los logros a todo el ancho; en móvil, una columna. Las
  estadísticas son una rejilla de tarjetas de dato (etiqueta en versalitas y valor
  mono); el historial, filas con fecha, metadatos separados y puntos; los grupos
  por categoría y dificultad, filas con cifras; y los logros, tarjetas con
  emblema, nombre, descripción y estado (acento si está desbloqueado, atenuado si
  no). Los estados vacíos son bloques con borde discontinuo, no texto suelto.
  Se conservan `#historial-titulo`, `#estadisticas-titulo`, `#logros-titulo` y
  todos los campos y textos.
- **Configuración:** el cuerpo se reparte en tarjetas de dos columnas (una en
  móvil), cada una con borde de intensidad. El modo son tarjetas seleccionables,
  las ocho direcciones una rejilla de conmutadores tipo brújula y las preferencias
  filas de control con el valor a la derecha; el pie Cancelar/Empezar queda fijo.
  `form.configuracion-panel`, los campos, `v-model`, los eventos y los textos no
  cambian.

## Tablero modular (D-01, D-04)

El tablero deja de ser una superficie plana y se dibuja como instrumento: una
superficie redondeada, un módulo redondeado por celda, trazos de selección y una
línea por palabra encontrada. La geometría nueva vive **debajo** de las letras.

- **Retícula ligera:** superficie con `rx` 0,28 y celda con `rx` 0,09; el fondo
  de celda mezcla `--lexi-celda` con el tablero y el borde baja a 0,008, de modo
  que la rejilla se insinúa sin parecer cien botones. Las encontradas tiñen el
  fondo de su celda al 5 % y las letras llevan un contorno del color del tablero
  (`paint-order: stroke`) que separa la letra del trazo.
- **Invariante de exportación (RF-80):** las letras siguen siendo elementos
  `<text class="celda">` en `x = columna + 0.5`, `y = fila + 0.7` según
  `posicionDeLetra` en `src/interfaz/coordenadas.ts`. Las celdas, líneas, anillos
  y marcas se añaden en grupos SVG anteriores a las letras; el texto no se mueve
  ni cambia de tamaño por el rediseño.
- **Encontradas por color y patrón:** el índice de hallazgo rota tres patrones:
  `1` línea sólida con puntos en los extremos y
  `--lexi-encontrada-1`; `2` trazo discontinuo con anillos y
  `--lexi-encontrada-2`; `3` punteado con rombos y `--lexi-encontrada-3`. El
  patrón acompaña siempre al color, así que la palabra se distingue sin percibir
  el matiz. El halo de la línea es contenido (`stroke-width` menor y opacidad
  baja) para que la letra conserve su contraste sobre el trazo.
- **Iluminación localizada:** la celda del cursor y la banda de la selección
  llevan un resplandor sutil (radial en la celda, opacidad en la banda); solo
  anima propiedades del compositor y con `prefers-reduced-motion` el brillo es
  estático.
- **Confirmación:** al cerrar una palabra el trazo entra en 480 ms
  (`--lexi-duracion-palabra`) y su halo se abre una vez hasta el trazo final. La
  animación actúa sobre líneas y marcas; el texto de cada celda no cambia ni
  añade información de palabras no halladas.
- **Velo de pausa:** con `ciclo === "pausada"` una capa `aria-hidden="true"` con
  `color-mix` del fondo y desenfoque cubre la superficie del tablero; acompaña
  al chip «Partida en pausa» (`role="status"`) y no añade aria al SVG, cuya
  semántica se conserva.
- **Provisional:** banda `--lexi-provisional` con `stroke-linecap: round`, dos
  agarres y trazo discontinuo; desaparece sin rastro al soltar una trayectoria
  no válida.
- **Pista:** anillo discontinuo `--lexi-acento` alrededor de la primera letra; no
  cambia el color de la letra.
- **Cursor:** doble anillo `--lexi-foco` sobre el módulo activo, visible cuando
  el tablero tiene el foco; el nombre accesible de la celda añade el estado.
- **Pausa:** el tablero no declara pausa si el ciclo no es `pausada`; en
  terminal muestra un chip coherente (Completada/Finalizada), nunca «Partida en
  pausa» (D-02).
- **Panel:** cada palabra encontrada repite su color y una muestra del patrón
  (sólido, discontinuo o punteado) junto a la marca de verificación, el impulso
  «+100» fijo por hallazgo y el texto oculto para lectores; debajo, el bloque
  **Pendientes** lista las palabras no encontradas en rejilla de dos columnas
  con su longitud. La cifra es fija por palabra y no incluye tiempo: el dominio
  no registra el instante de cada hallazgo y no se inventa estado en la vista;
  no depende solo del color.

## Iconografía (RF-87)

`src/interfaz/Icono.vue` es el componente reutilizable de iconos en línea:
retícula de 24, trazo de `1.75` con extremos redondos, `stroke="currentColor"`
(hereda el color del texto y del tema), `fill="none"`, `aria-hidden="true"` y
`focusable="false"`. El nombre accesible vive en el control que lo contiene; el
icono nunca añade una segunda etiqueta ni foco.

| Nombre | Uso | Geometría |
|---|---|---|
| `nueva` | Nueva partida y reinicio | Flecha circular |
| `claro` | Selector con tema oscuro activo | Sol (acción: pasar a claro) |
| `oscuro` | Selector con tema claro activo | Luna (acción: pasar a oscuro) |
| `encontrada` | Palabra resuelta en el panel | Marca de verificación |
| `ajustes` | Configuración de partida | Deslizadores |
| `pausa` | Control de pausa | Dos barras verticales |
| `reanudar` | Control de reanudación | Triángulo de reproducción |
| `abandonar` | Control de abandono | Aspa |
| `progreso` | Acceso al panel de progresión | Barras de un gráfico |
| `desafio` | Acceso al desafío diario | Calendario |
| `descargar` | Exportación del SVG | Flecha hacia una bandeja |
| `imprimir` | Hoja de impresión | Impresora |
| `cerrar` | Cierre con aspa de los diálogos | Aspa de 45° |
| `pista` | Fila de ayuda «Pista» | Bombilla |
| `revelar` | Fila de ayuda «Revelar letra» | Ojo |
| `solucion` | Fila de ayuda «Mostrar solución» | Recuadro con marca |

Tamaño: `1.2rem` por defecto; `1.05rem` en las filas de ayuda y `1rem` en la
lista de palabras. El logotipo conserva su geometría propia de 32×32 y no forma
parte del catálogo funcional.

## Tooltips (RF-88, D-03)

Decisión: **tooltips CSS anclados, sin JavaScript** (simplificación del portal
de la propuesta). Cada control vive en un contenedor `.control` con
`position: relative`; el botón referencia con `aria-describedby` un
`span role="tooltip"` hermano. El tooltip se muestra en `:hover` y en
`:focus-within` (teclado y foco programático), con transición de `opacity` de
150 ms y `pointer-events: none`; con reduce, la transición se anula. Su texto
**explica** la acción («Cambia la apariencia entre el modo claro y el oscuro»,
«Genera una partida nueva con otras palabras»), no repite el nombre accesible.

D-03 · sin recorte: el tooltip se ancla centrado bajo el control
(`left: 50%` con `transform: translateX(-50%)`), nunca con `right: 0`, y se
limita a `max-width: min(17.5rem, calc(100vw - 1.5rem))`, que deja 12 px de
margen lateral a cualquier ancho. Los controles de la cabecera, alineados a la
derecha, anclan su tooltip al borde derecho para no rebosar el viewport en
anchos intermedios. Por debajo de 30rem pasa a una pieza `fixed` con
`left`/`right` de 0.75rem: ningún contenedor con `overflow` lo recorta y el
viewport estrecho (320/390) no lo corta. No se mide ni se reposiciona con
JavaScript; si en el futuro el contenido del tooltip crece o necesita voltear
arriba/abajo, se sustituye por un portal medido tras pintar.

Controles cubiertos: nueva partida, apariencia, configuración, desafío diario,
progresión, pausa, reanudación, reinicio, abandono, exportación y las tres
ayudas. Límite conocido: en pantallas táctiles no existe hover; el nombre
accesible (`aria-label`) o la etiqueta visible garantizan que el tooltip no sea
la única fuente. El tooltip tampoco es el nombre accesible.

**Apilamiento (ronda 2).** Cada superficie material (`barra-global`,
`banda-partida`, paneles, tarjeta y diálogos) es un contexto de apilamiento por
`isolation: isolate`, y sus pseudos decorativos no deben escapar. Para que un
tooltip no quede enterrado bajo la siguiente tarjeta se asigna a cada superficie
un `z-index` explícito (barra 30, banda 20, panel de palabras 12, panel de ayudas
11, tablero 8) y el `.tooltip` mantiene `z-index: 20` dentro de su superficie. La
superficie anfitriona queda por encima de las que puede solapar y el tooltip
hereda ese orden. La comprobación es estructural (`App.vistas.test.ts`), porque
jsdom no pinta; la validación visual real queda para el PO.

## Progreso (RF-89)

Dos lecturas del mismo dato, derivadas solo de
`encontradas.length / objetivos.length`:

- **Textual:** «2 de 6 palabras», con la cifra en Inconsolata y
  `aria-live="polite"` para anunciar el avance.
- **Gráfica:** `div[role="progressbar"]` con `aria-labelledby` del texto,
  `aria-valuemin=0`, `aria-valuemax=objetivos.length` y
  `aria-valuenow=encontradas.length`. El relleno se pinta con
  `transform: scaleX(proporción)` desde el borde izquierdo: mueve una propiedad
  del compositor, no `width`, y transita 220 ms
  (`--lexi-duracion-progreso`). La banda de categoría repite el mismo dato como
  cifra y micro-pista.

Colores: relleno con gradiente `--lexi-encontrada-1 → --lexi-encontrada-2` sobre
pista `--lexi-superficie-2`; la pareja de control se mide contra
`--lexi-borde` (4.12:1 en claro, 7.32:1 en oscuro). El tiempo vive junto a la
banda de categoría (visible salvo en Relajado); la puntuación se muestra en la
banda, en el resumen final y en el panel de progresión.

## Resumen final y celebración (RF-56, RF-88)

Cuando la partida termina —completada al encontrar todas las palabras o
abandonada— aparece un **diálogo no modal** (`role="dialog"`,
`aria-labelledby`/`aria-describedby`, `tabindex="-1"`) sobre un velo
`color-mix` del fondo al 84 %. No atrapa el foco: el fondo sigue siendo
alcanzable con Tab y no se bloquea la lectura del tablero.

- Contenido derivado del estado real: rótulo y título según el cierre, palabras
  encontradas sobre el total, tiempo acumulado, puntuación, pistas usadas,
  palabras reveladas y, si se usó, la solución completa. El rótulo declara el
  estado terminal dentro del resumen, no dentro del tablero.
- **D-02:** en `completada` y `abandonada` no aparecen «Partida en pausa» ni
  «Reanudar». La etiqueta de pausa solo existe cuando `ciclo === "pausada"`; en
  terminal el tablero puede mostrar un chip coherente (Completada/Finalizada),
  pero nunca la pausa, y las únicas acciones son repetir, revisar o salir.
- Acciones: **Nueva partida** (regenera con las mismas opciones, limpia la
  selección y devuelve el foco al control estable) y **Ver el tablero** (descarta
  el resumen sin reiniciar y devuelve el foco al tablero).
- Foco: un watcher sobre «completada» enfoca la sección tras el render; el
  usuario de teclado oye el título y puede actuar sin buscar el control.
- Movimiento: `aparecer` de 900 ms (`--lexi-duracion-celebracion`) con
  `opacity`, `translateY(10px)` y `scale(0.985)`, más confeti geométrico de una
  sola pasada. Con reduce: sin animación y sin confeti, estado final directo.

## Movimiento (RF-88)

Tokens: `--lexi-duracion-micro` (150 ms), `--lexi-duracion-entrada` (220 ms),
`--lexi-duracion-progreso` (220 ms), `--lexi-duracion-panel` (320 ms),
`--lexi-duracion-palabra` (480 ms), `--lexi-duracion-celebracion` (900 ms),
`--lexi-duracion-ambiente` (24 s) y `--lexi-curva-suave`. Inventario y propósito:

| Movimiento | Disparador | Propósito | Técnica |
|---|---|---|---|
| Entrada de bloques | Montaje de la vista | Ordenar la lectura sin retrasarla | `entrada` 220 ms, escalón 65 ms por bloque, una sola vez |
| Resaltado de celda (`fill`) | Selección provisional o encontrada | Confirmar que la celda entró en la selección | Transición CSS de `fill`, 150 ms |
| Relleno de progreso (`transform`) | Cambio de encontradas | Mostrar avance sin saltos | `scaleX`, 220 ms (`--lexi-duracion-progreso`) |
| Hover/presión de controles y tooltips | Puntero o foco | Feedback de que el control responde | Elevación de 1 px, `scale(0.985)` y sombra, 150 ms |
| Pista | Petición de pista | Señalar el inicio sin depender del color | Anillo discontinuo, entrada de 220 ms estática con reduce |
| Confirmación de palabra | Hallazgo nuevo | Celebrar el acierto sin delatar la palabra | Trazo entra en 480 ms y el halo se abre una vez |
| Selección provisional | Arrastre o toques | Hacer fluida la banda mientras se recorre | Aparición de 150 ms y halo que late suave |
| Apertura de diálogo | Configuración o progresión | Separar la tarea modal del tablero | `abrir-panel` 320 ms con desenfoque inicial |
| Brillo del botón principal | Ambiente | Señalar la acción primaria sin moverla | Recorrido de `background-position` cada 9 s |
| Destello de marca | Ambiente | Presencia de la identidad sin distraer | Halo breve de 24 s, casi todo el ciclo quieto |
| Línea de la barra global | Ambiente | Dar vida al borde superior de la interfaz | Brillo de 13 s que cruza la hairline |
| Tinte de la banda | Ambiente | Profundidad sin mover el contenido | Deriva de `background-position` en 24 s |
| Punto de estado | Ambiente | Señalar que la partida está viva | Latido suave de 3 s |
| Celebración | Partida completada | Separar el cierre del juego en curso | `aparecer` 900 ms y confeti de una pasada |
| Ambiente | Siempre, en segundo plano | Profundidad sin mover el contenido | Tres halos, grano y destellos ocasionales de 24 s |

Sin bucles que distraigan: el ambiente deriva muy despacio, el destello del chip
ocurre una vez por ciclo y el confeti cae una sola vez. Ninguna información
depende del movimiento. Con `prefers-reduced-motion: reduce`, los siete tokens
de duración caen a `0.01ms` en `tema.css` y `App.vue` declara además
`transition: none` y `animation: none` para celdas, progreso, tooltips, entrada,
celebración, confeti, trazos, ambiente y diálogos, oculta la luz de cursor y
apaga el destello: la versión reducida es estática y sigue siendo legible y
operable.

### Ambiente y luz de cursor

El ambiente se resuelve solo con CSS: `.partida::before` pinta tres halos
radiales con los tokens de marca (`--lexi-acento`, `--lexi-logo-2`,
`--lexi-logo-3`) al 8–11 % y deriva con `--lexi-duracion-ambiente`; `.grano`
superpone un SVG inline de `feTurbulence` en escala de grises (`data:` URI, sin
recurso externo) al 7 % bajo el contenido. Cada superficie material (`barra
global`, banda, paneles, tarjeta del tablero y diálogos) integra sus capas en el
propio `background-image`: luz de puntero, grano `--lexi-grano-suave` al 30 % de
alfa con `background-blend-mode: soft-light` y reflejo superior. La tarjeta del
tablero es la única superficie sin luz de puntero. El `::before` queda para el
borde de intensidad y el `::after` de la barra para su línea animada; ambos son
`pointer-events: none` y no tocan el texto ni el SVG del tablero.

La luz de cursor es una capa fija `pointer-events: none` y `aria-hidden` bajo el
contenido, con un radial de `--lexi-luz` al 14 % posicionado por `--luz-x` y
`--luz-y`. Un único `pointermove` pasivo a nivel de documento guarda las
coordenadas y escribe ambas variables, más `data-luz="activa"`, una vez por
`requestAnimationFrame`; no hay bucle propio. La misma posición alimenta la capa
`--lexi-luz-panel` de las superficies con `background-attachment: fixed`, y la
variable `--lexi-luz-alfa` (0 → 13 %) la enciende y apaga sin recalcular píxeles.
No se activa con `(pointer: coarse)` ni con movimiento reducido, se apaga por CSS
en ambos casos y no toca letras, contraste, geometría SVG ni eventos de puntero.

## Modo de dificultad y modos

Este corte incorpora los cinco niveles (RF-35, RF-36), los tres modos de juego
(RF-37 a RF-39), el desafío diario (RF-40, RF-41), la personalización (RF-71 a
RF-76) y las preferencias de sonido e idioma (RF-77 a RF-79). La tabla siguiente
es una **PROPUESTA de producto (D-04, D-05) pendiente de revisión del PO**; los
valores viven en `src/dificultad/niveles.ts` y cualquier cambio exige volver a
ejecutar la prueba de diferencia entre niveles.

| Nivel | Tablero | Palabras | Longitud | Direcciones | Pistas |
|---|---|---|---|---|---|
| Principiante | 7×7 | 4 | 3–5 | 4 (N, E, S, O) | 2 |
| Fácil | 8×8 | 5 | 3–6 | 5 | 2 |
| Normal | 10×10 | 6 | 4–6 | 8 | 1 |
| Difícil | 12×12 | 8 | 4–8 | 8 | 1 |
| Experto | 14×14 | 10 | 5–8 | 8 | 0 |

- **D-04 (propuesta):** dimensiones de 7 a 20 por lado con un máximo de 340
  celdas para conservar la legibilidad en móvil; cantidad de 1 a 30 palabras;
  longitud de 3 a 12 letras. El motor admite hasta 50 por lado y 2500 celdas,
  pero la interfaz aplica el rango legible.
- **D-05 (propuesta):** cada nivel cambia al menos una característica observable
  de tablero, direcciones, cantidad, longitud o ayudas. Las pistas quedan
  declaradas en la tabla y **no se consumen** en este corte: su uso descontable
  pertenece a RF-58 a RF-61.
- El nivel deriva `ConfiguracionMotor` desde diccionario y semilla con el PRNG
  sembrado del motor; misma entrada, misma partida. Si el diccionario no tiene
  palabras suficientes en el rango del nivel, se rechaza con `ErrorGeneracion`.

### Desafío diario (RF-40, RF-41)

Política explícita implementada en `src/dificultad/desafio.ts`:

- **Fecha de corte:** UTC, cadena `AAAA-MM-DD`; no se usa la fecha local del
  dispositivo. Un instante con desfase horario se resuelve en UTC.
- **Idioma:** el idioma activo al abrir el desafío.
- **Versión del contenido:** `VERSION_CONTENIDO` del diccionario.
- **Hash:** FNV-1a de 32 bits sobre `fecha|idioma|versión`, con separador `|` y
  unidades de código UTF-16. Misma clave → misma semilla, configuración y
  tablero; distinta fecha, idioma o versión → semilla distinta.
- El desafío usa el nivel Normal por defecto; la fecha, el idioma y la versión
  forman la clave completa y la prueba cubre la frontera del día.

### Reglas de los modos (RF-37 a RF-39, RF-43)

| Modo | Límite | Regla visible |
|---|---|---|
| Clásico | Ninguno | Sin límite de tiempo: se juega al ritmo propio. |
| Contrarreloj | 180 s | Al agotarse el tiempo la partida termina y no admite más selecciones. |
| Relajado | Ninguno | Sin presión temporal ni indicador de tiempo. |

El dominio registra el modo y el límite; **no lee el reloj**. `haExpirado(estado,
transcurridoMs)` recibe el tiempo transcurrido en curso desde la vista, que
inyecta su reloj (C-11). En pausa o en un estado final no expira. La vista mide
con un intervalo de un segundo sobre `Date.now()` y declara el tiempo al
dominio; la pausa detiene el intervalo y la reanudación lo retoma sin saltos. En
Contrarreloj la vista muestra la cuenta atrás; al expirar llama a `haExpirado` y
transiciona a **completada** si todas las palabras estaban encontradas o a
**abandonada** si faltaba alguna. En Clásico se muestra el tiempo transcurrido
de forma discreta; en Relajado no se muestra indicador, aunque el tiempo se
acumula y aparece en el resumen.

Ciclo de vida documentado en `src/dominio/partida.ts`: `preparada → en_curso →
pausada → en_curso`, con cierre a `completada` o `abandonada`. Completada y
abandonada son finales; una transición ilegal devuelve un rechazo motivado. Las
encontradas nunca disminuyen y completar exige objetivos declarados y todos
encontrados.

### Lista propia y personalización (RF-71 a RF-76)

- La vista envía filas, columnas, cantidad, direcciones y, opcionalmente, una
  lista propia con una palabra por línea.
- `validarListaPropia` normaliza cada entrada con la función única del proyecto
  y la rechaza con motivo (`vacia`, `duplicada`, `longitud`, `caracteres`) si no
  tiene de 3 a 12 letras, contiene algo que no es letra o repite la clave
  normalizada de otra. Las rechazadas se muestran por entrada y **no llegan al
  motor**; mientras haya alguna, la partida no se inicia hasta corregir o vaciar
  la lista.
- Direcciones: subconjunto no vacío de las ocho (RF-76). Dimensiones y cantidad
  respetan los límites D-04.
- Una combinación inviable (por ejemplo, palabras de 12 letras en 7×7) la
  rechaza el motor con `ErrorGeneracion`; la vista muestra detalle y acción
  sugerida y no reintenta en bucle.

### Preferencias (RF-77 a RF-79)

- **Idioma:** `src/interfaz/textos.ts` es un objeto plano de cadenas por idioma,
  sin librería i18n. Cubre las cadenas visibles actuales (marca, controles,
  panel, modos, niveles, tooltips, celebración y configuración). Cambiar de
  idioma afecta a la interfaz y a las partidas nuevas; la partida en curso no se
  corrompe.
- **Sonido:** `src/interfaz/sonido.ts` genera tonos breves con Web Audio, sin
  ficheros ni licencias (D-16). El `AudioContext` se crea de forma perezosa en el
  primer tono activo; desactivado no se construye ni se reproduce nada. La
  partida no depende del sonido.
- **Apariencia:** el selector de la cabecera sigue disponible y se integra en el
  panel de preferencias junto al sonido y el idioma; allí se elige «Seguir al
  sistema», «Claro» u «Oscuro».
- **Persistencia:** las tres preferencias forman un único registro versionado en
  la clave `lexigrid.preferencias`. Al abrir se restauran antes de pintar el
  juego; cada cambio se guarda de forma automática. Con el sonido apagado el
  reproductor no construye ni usa el contexto de audio.

## Gestión de partidas y persistencia (RF-49 a RF-57)

- **Puerto:** `src/persistencia/almacen.ts` define `Almacen` con `obtener`,
  `poner`, `quitar` y `claves`. El adaptador del navegador
  (`src/interfaz/almacen-local.ts`) envuelve el almacenamiento local; las pruebas
  usan un almacén en memoria o una superficie equivalente. Ningún módulo puro
  accede al almacenamiento.
- **Esquema versionado:** cada clave guarda `{version, datos}` con
  `VERSION_ESQUEMA = 1` (`src/persistencia/registro.ts`). Al cargar se valida la
  versión y la forma completa del dato. Un registro corrupto, de otra versión o
  con forma inválida se elimina solo a sí mismo, se informa en la interfaz y el
  resto de claves y la aplicación siguen operativas (RF-57). Nunca se escribe un
  dato inválido sobre uno válido.
- **Claves:** `lexigrid.instantanea`, `lexigrid.preferencias`,
  `lexigrid.historial` y `lexigrid.logros`.
- **Ciclo:** nueva partida, pausar, reanudar, reiniciar (mismas opciones) y
  abandonar. Pausada bloquea la selección y detiene el reloj; reanudar conserva
  tiempo, encontradas, ayudas e intentos. Completada y abandonada son finales.
- **Guardado automático:** cada cambio material (palabras encontradas, ayudas,
  pausa, fin, configuración y preferencias) se guarda sin acción del usuario.
  El tiempo se guarda con la misma cadencia del reloj.

### Instantánea (C-06, RF-53, RF-54)

La instantánea no duplica el tablero: guarda la configuración exacta del motor
(`idioma`, `categoría`, `nivel`, `modo`, dimensiones, palabras elegidas, relleno,
direcciones, lista propia, semilla), `versionGenerador`, `versionContenido` y el
estado (`ciclo`, textos normalizados de las encontradas, ayudas, intentos y
tiempo declarado). Al abrir se regenera el tablero con el motor de forma
determinista y se comprueba la versión del generador y que cada palabra
encontrada exista entre los objetivos. Una instantánea incompatible se descarta
entera y avisa; nunca se restaura una partida parcial. Si no hay instantánea
válida se abre una partida nueva con la configuración por defecto.

## Ayudas y penalizaciones (RF-58 a RF-61)

- **Pista:** señala el inicio real de la primera palabra pendiente y consume una
  pista disponible del nivel. Sin pistas responde `sin_pistas`; sin pendientes,
  `sin_objetivos_pendientes`; en pausa, `transicion_no_permitida`.
- **Revelar:** marca la primera palabra pendiente como encontrada y registra la
  ayuda. No consume pistas.
- **Solución:** marca todas las colocaciones y cierra la partida como
  completada. No consume pistas y registra `solucionUsada`.
- **Penalización:** −25 puntos por pista, −50 por palabra revelada y −100 por la
  solución completa. Las tres quedan en el estado (`ayudas`), en el resumen y en
  el historial; las estadísticas derivan de ese historial.
- **Presentación:** la tarjeta de ayudas vive en la columna derecha, bajo
  «Palabras», y muestra el contador de ayudas usadas y el coste de cada acción a
  la derecha de su fila; con una pista activa una nota contextual anuncia la
  palabra señalada y su ceñida, y se retira al continuar. El aviso de motivo
  (`role="alert"`) se muestra junto a la tarjeta cuando una ayuda no procede.

## Puntuación (RF-62)

Fórmula pura y reproducible en `src/progresion/puntuacion.ts`:

```text
puntos = max(0, encontradas × 100 − segundos × 1 − pistas × 25
             − reveladas × 50 − (solución ? 100 : 0))
```

El tiempo usa segundos completos. La solución no suma además el coste de cada
palabra revelada. La misma entrada produce siempre la misma puntuación; la vista
la deriva del estado y el historial guarda el resultado.

## Progresión (RF-63 a RF-70)

Módulo puro `src/progresion/`, sin Vue, DOM ni almacenamiento directo. Toda cifra
se deriva del historial real; un perfil nuevo no inventa partidas, marcas ni
logros.

- **Historial:** una entrada por partida terminada o abandonada con fecha ISO,
  modo, categoría, dificultad, idioma, resultado, tiempo, puntuación,
  encontradas/total, ayudas e intentos de selección (total y aciertos).
- **Mejor puntuación:** máximo de todas las partidas; empate a menor tiempo y,
  después, la más reciente.
- **Mejor tiempo:** mínimo de las completadas con tiempo > 0; empate a mayor
  puntuación y, después, la más reciente.
- **Tiempo medio:** media entera de las completadas con tiempo > 0; excluye las
  abandonadas e indica `n`.
- **Precisión:** aciertos / intentos reales × 100 (redondeada). Un intento es
  cada cierre de selección; un acierto, el que añade una palabra nueva. Sin
  intentos no hay dato.
- **Ayudas:** totales de pistas, palabras reveladas y soluciones completas,
  sumados del historial; con cero partidas no se muestra la fila.
- **Rachas:** días UTC consecutivos con al menos una partida completada. La
  actual termina hoy o ayer; un día completo sin completar la reinicia. La mejor
  es la cadena más larga.
- **Por categoría y dificultad:** solo combinaciones con partidas; sin partidas
  se muestra «Sin datos», nunca ceros inventados.

### Logros (RF-69)

Catálogo pequeño en `src/progresion/logros.ts`, desbloqueado una sola vez y
persistido:

| Logro | Condición |
|---|---|
| Primera victoria | Completar una partida. |
| Sin ayudas | Completar una sin pistas, revelados ni solución. |
| Tablero experto | Completar una partida en dificultad Experto. |
| Racha de dos días | Completar partidas en dos días UTC consecutivos. |

## Aplicación

- `src/interfaz/tema.css` importa desde `src/main.ts` y es la fuente de tokens,
  tipografías, reinicio mínimo (`box-sizing`, `body` sin margen) y reducción de
  movimiento.
- `src/interfaz/App.vue` conserva `<style scoped>` y toma todos los colores de
  `var(--lexi-…)`; ninguna vista escribe hexadecimales ni valores de tema.
- `src/interfaz/Icono.vue` centraliza la iconografía funcional.
- `src/interfaz/partida-inicial.ts` exporta la categoría de arranque
  (`CATEGORIA_INICIAL`) para que título e identidad del diccionario no diverjan.
- `src/dificultad/` reúne la tabla de niveles, la composición de la
  personalización y el desafío diario; no conoce Vue, DOM ni persistencia.
- `src/interfaz/textos.ts` centraliza las cadenas por idioma y
  `src/interfaz/sonido.ts` los tonos sintéticos desactivables.
- `src/persistencia/` reúne el puerto de almacenamiento, el registro versionado
  y los esquemas de instantánea y preferencias. `src/progresion/` reúne
  puntuación, historial, estadísticas y logros.
- `src/interfaz/almacen-local.ts` es el único punto que conoce el mecanismo
  concreto del navegador; la vista lo instancia y pasa el puerto a los módulos.
- `index.html` declara `icon`, `color-scheme` y las precargas de fuente.

## Verificación

Ejecutado el 2026-12-07:

- `npm run typecheck`: sin errores.
- `npm run test`: 265 pruebas en 12 ficheros, todas verdes (245 previas + 14 de
  `App.vistas.test.ts` + 6 nuevas de contraste en `tema.test.ts`: 2 parejas
  textuales × 2 modos y el relleno de progreso × 2 modos).
- `npm run lint`: Biome sin diagnósticos.
- `grep -rnE '#[0-9a-fA-F]{3,8}\b' src/interfaz/App.vue`: sin resultados.
- Las 23 pruebas de interacción del tablero siguen intactas: no cambió ningún
  selector ni el comportamiento de puntero y teclado.
- Comprobaciones del corte B: cambio de `data-theme` y reacción de la etiqueta;
  panel y progreso derivados del estado; celebración con foco, descarte y
  reinicio; tooltips con `role="tooltip"` y `aria-describedby`; iconos SVG
  decorativos con `currentColor`; media query de reduce en `tema.css` y
  alternativa estática en `App.vue`.
- **320 px:** la prueba comprueba la estructura y las reglas CSS (columnas
  `minmax(0, 1fr)`, `width: 100%`, `min-width: 0`, sin anchos fijos mayores que
  el viewport y sin `overflow-x: hidden`). jsdom no calcula layout, así que la
  ausencia real de desbordamiento no se mide aquí.

### Corte de dificultad y modos (2026-12-08)

- `npm run typecheck`: sin errores.
- `npm run test`: 306 pruebas en 19 ficheros, todas verdes (265 previas + 41
  nuevas: 6 de niveles, 4 del desafío diario, 11 de personalización, 10 de ciclo
  de vida, 3 de sonido, 3 de textos y 4 de la pantalla de configuración).
- `npm run lint`: Biome sin diagnósticos.
- Las 265 pruebas previas siguen intactas: no se cambió ningún selector ni la
  intención de las pruebas de tablero, celebración o interacción.
- RF-36: con el mismo diccionario y semilla, los cinco niveles generan tableros
  con firmas distintas y perfiles de parámetros distintos.
- RF-40/41: misma clave → misma semilla, configuración y tablero; otra fecha,
  idioma o versión cambia la semilla; frontera UTC probada.
- RF-75: entradas vacías, duplicadas, de longitud fuera de rango y con
  caracteres no permitidos se señalan por entrada y no llegan al motor.
- RF-78: con el sonido apagado no se construye el contexto de audio ni se emite
  ningún tono; con el sonido activo se reutiliza un solo contexto y cada tono
  dura menos de 400 ms.
- La combinación inviable se comprueba de extremo a extremo: la configuración
  formalmente válida falla en el motor con `ErrorGeneracion` y la vista muestra
  detalle y acción sin entrar en bucle.
- La cuenta atrás visible y el cierre efectivo del Contrarreloj por tiempo se
  incorporaron en el corte de gestión, tiempo y progresión (2026-12-08), con
  reloj inyectado y prueba con temporizadores controlados. La validación visual
  de la pantalla de configuración en navegador real sigue pendiente.

### Corte de gestión, tiempo y progresión (2026-12-08)

- `npm run typecheck`: sin errores.
- `npm run test`: 378 pruebas en 25 ficheros, todas verdes (306 previas + 72
  nuevas: 11 de ayudas y pausa en dominio, 10 de registro y puerto, 17 de
  instantánea, 16 de progresión, 17 de integración de vista y 1 del adaptador).
- `npm run lint`: Biome sin diagnósticos.
- RF-54: una partida encontrada, con revelado, intentos y pausa se restaura con
  el mismo tablero, encontradas, ayudas, intentos, ciclo y tiempo tras desmontar
  y volver a montar la vista.
- RF-57: JSON corrupto y versión de esquema distinta se descartan solo en su
  clave, se informa y las preferencias e historial válidos siguen disponibles.
- RF-50/51: la pausa detiene el reloj (10 s simulados no avanzan), bloquea la
  selección y reanudar conserva progreso y suma tiempo real.
- RF-38: la cuenta atrás visible cierra el Contrarreloj como abandonado al
  expirar y no admite más selecciones.
- RF-61: pista, revelado y solución coinciden en estado, resumen e historial
  (425 puntos con el ejemplo de la prueba).
- RF-62 a RF-70: fórmula reproducida, empates de marcas, media con `n`,
  precisión, rachas con reinicio, grupos con ausencia de datos, logros una sola
  vez y perfil nuevo limpio.
- RF-77/78: apariencia, sonido e idioma se restauran; con sonido apagado no se
  construye el contexto de audio al encontrar una palabra.
- RF-40/41: el botón del desafío diario genera el tablero del día con la fecha
  UTC, el idioma y `VERSION_CONTENIDO` vigentes.

Límite declarado: **validación visual pendiente**. No se abrió un navegador
(la herramienta de render exige confirmación explícita y no se dispuso de ella);
el contraste es una medición programática, no una inspección del render, y la
revisión visual en navegador real —incluidos 320 px y reduce on/off— sigue
siendo necesaria para el cierre.

### Rediseño LEXIGRID Studio (2026-12-08)

- `npm run typecheck`: sin errores.
- `npm run test`: 426 pruebas en 29 ficheros, todas verdes. Incluye las
  regresiones D-02 (pausa solo en `pausada`; terminal sin pausa ni reanudar) y
  D-03 (tooltip anclado con máximo al viewport y sin `right: 0`).
- `npm run build`: `vue-tsc --noEmit` y Vite sin errores.
- `npm run lint`: `biome check src` sin errores ni avisos; `biome check .`
  falla por diagnósticos del artefacto de propuesta `.explanations/…html`, que
  queda fuera de la propiedad de este encargo.
- `grep -rnE '#[0-9a-fA-F]{3,8}' src/interfaz/App.vue`: sin resultados.
- Contraste: 14 parejas textuales y 6 gráficas medidas por tema (40
  comprobaciones); el mínimo textual observado es 5.63:1 y el gráfico 3.28:1.
- Tablero: módulos, patrón por palabra, provisional, anillo de pista y doble
  anillo de cursor se dibujan bajo las letras; `posicionDeLetra` no cambia y la
  exportación autónoma sigue intacta.
- Límite: **validación visual pendiente** en navegador real a 320/390/768/1440,
  ambos temas y reduce on/off. La maqueta de `.explanations/` no se modifica y
  no es el producto.

### Refinamiento visual (2026-12-09)

- `npm run test`: 433 pruebas en 29 ficheros, todas verdes. Incluye
  `tema.test.ts` sin divergencia entre el bloque oscuro de la media query y el
  del atributo, y las 40 comprobaciones de contraste sin cambios.
- `npm run lint`: `biome check .` sin diagnósticos.
- `npm run typecheck`: `vue-tsc --noEmit` sin errores.
- `npm run build`: Vite correcto (CSS 32.85 kB, JS 197.12 kB).
- `grep -nE '#[0-9a-fA-F]{3,8}\b' src/interfaz/App.vue`: sin resultados; los
  colores nuevos viven en `tema.css` (`--lexi-luz` en los tres bloques).
- Movimiento: micro 150 ms, paneles 320 ms, palabra 480 ms, celebración 900 ms,
  ambiente 24 s; con reduce los siete tokens caen a `0.01ms` y `App.vue` apaga
  animaciones y oculta la luz de cursor.
- Luz de cursor: capa `pointer-events: none` bajo el contenido, una escucha
  pasiva y una escritura por frame; sin bucle propio, inactiva en
  `(pointer: coarse)` y con movimiento reducido.
- Tablero: la confirmación anima trazo y halo; `posicionDeLetra` y el `<text>`
  de cada celda no cambian, y la exportación autónoma sigue intacta.
- Límite: **validación visual pendiente** en navegador real; no se abrió
  navegador en este corte y la inspección de 320/390/768/1440, ambos temas y
  reduce on/off queda para el orquestador.

### Dirección A con ajustes del PO (2026-12-09)

- `npm run test`: 433 pruebas en 29 ficheros, todas verdes. La aserción de textos
  de la navegación se ajusta al orden aprobado; la prueba de comportamiento se
  reescribe en la corrección posterior (ver abajo) para el camino que queda.
- `npm run typecheck`: `vue-tsc --noEmit` sin errores.
- `npm run lint`: `biome check .` sin diagnósticos.
- `npm run build`: Vite correcto (CSS 39.85 kB, JS 198.54 kB).
- `grep -nE '#[0-9a-fA-F]{3,8}\b' src/interfaz/App.vue`: sin resultados.
- `grep -n 'border-radius' src/interfaz/App.vue`: paneles, tarjetas y diálogos a
  `4px`; controles y campos a `3px`; chips y pistas a `2px`; círculos solo en
  indicadores puntuales.
- `grep -n 'max-width' src/interfaz/App.vue`: `.partida` ya no declara el tope de
  `74rem`; el tablero usa `min(42rem, 100%)` y el resumen final conserva
  `34rem`.
- Luz de puntero: una escritura por frame mueve la capa ambiental y actualiza
  `--luz-x`/`--luz-y` en la raíz; las superficies la consumen con
  `background-attachment: fixed`. En la ronda 2 la activación pasa a
  `data-luz="activa"` y `--lexi-luz-alfa`. Inactiva con puntero grueso o
  movimiento reducido.
- Límite: **validación visual pendiente** en navegador real a 320/390/768/1440,
  ambos temas y reduce on/off. jsdom no mide layout ni pintura; esta comprobación
  es estructural y corresponde al PO.

### Corrección de la dirección A (ronda 2, 2026-12-09)

- `npm run test`: 434 pruebas en 29 ficheros, todas verdes. `App.vistas.test.ts`
  pasa la lista de la nav a `["Jugar", "Estadísticas", "Logros"]`, reescribe la
  prueba de comportamiento («Jugar» enfoca el tablero y las instrucciones se
  abren desde el `summary` del panel) y añade la comprobación estructural del
  apilamiento de tooltips. No se debilita ninguna otra prueba.
- `npm run typecheck`, `npm run lint` y `npm run build`: sin errores; Vite genera
  CSS 43.50 kB y JS 199.26 kB.
- `grep -nE '#[0-9a-fA-F]{3,8}\b' src/interfaz/App.vue`: sin resultados; las
  máscaras usan la palabra clave `black`, no un hexadecimal.
- `grep -n 'nav-enlace' src/interfaz/App.vue`: tres enlaces (Jugar, Estadísticas,
  Logros) en la ronda 2; la ronda 3 retira el menú completo.
- `grep -n 'mask-composite\|mask:' src/interfaz/App.vue`: borde degradado
  presente en barra, banda, paneles, tarjeta y diálogos.
- `grep -n 'grupo-botones\|controles-exportacion' src/interfaz/App.vue`:
  exportación en `flex` de una fila, tres botones de icono de 2,5 rem con
  `aria-label` y tooltip; el `legend` se conserva.
- Tooltips: z-index explícito por superficie (30/20/12/11/8) y `z-index: 20`
  dentro de cada contexto; la comprobación es estructural porque jsdom no pinta.
- Límite: **validación visual pendiente** en navegador real a 320/390/768/1440,
  ambos temas y reduce on/off; la aceptación estética es del PO.

### Retiradas y rediseño (ronda 3, 2026-12-09)

- `npm run test`: 436 pruebas en 29 ficheros, todas verdes. Se retiran la prueba
  de instrucciones de `App.accesibilidad.test.ts` y las aserciones de
  `.nav-enlace`/`details.instrucciones` de `App.vistas.test.ts`; se añaden tres
  pruebas de la cabecera sin menú, las filas de ayuda con icono y las rejillas de
  Progresión/Configuración.
- `npm run typecheck`, `npm run lint` y `npm run build`: sin errores; Vite genera
  CSS 51.67 kB y JS 199.24 kB.
- `grep -nE '#[0-9a-fA-F]{3,8}\b' src/interfaz/App.vue`: sin resultados.
- `grep -n 'nav-cabecera\|instrucciones\|abrirInstrucciones' src/interfaz/App.vue`:
  sin resultados; el desplegable de ayuda y el menú ya no existen.
- `grep -n 'mask-composite' src/interfaz/App.vue`: borde degradado en barra,
  banda, paneles, tarjeta, diálogos, tarjetas de progresión y tarjetas de
  configuración.
- `grep -n 'ayuda-boton' src/interfaz/App.vue`: tres filas de ayuda con icono,
  etiqueta y coste mono a la derecha.
- Límite: **validación visual pendiente** en navegador real a 320/390/768/1440,
  ambos temas y reduce on/off; la aceptación estética es del PO.

## Exportación, impresión, PWA y build (2026-12-08)

### Exportación e impresión (RF-80 a RF-84, C-09, D-19)

- `src/exportacion/index.ts` es puro respecto de Vue, DOM y almacenamiento:
  recibe el mismo `EstadoPartida` que representa la vista y devuelve cadenas.
- `posicionDeLetra` en `src/interfaz/coordenadas.ts` es la geometría única de la
  letra (`x = columna + 0.5`, `y = fila + 0.7`); la vista y la exportación la
  comparten para que no puedan divergir. Las letras se emiten como `<text>` con
  `text-anchor="middle"` y `font-size="0.7"`, igual que en el tablero.
- `svgAutonomo` produce un SVG con declaración XML, `xmlns` y un `<style>`
  embebido; no usa `href`, `src`, `url()`, `@import` ni fuentes externas. La
  lista de palabras objetivo se dibuja a la derecha del tablero (RF-83). La
  paleta es una instantánea del tema claro porque un fichero autónomo no puede
  leer las variables de `tema.css`; es el único lugar que duplica esos valores y
  su pareja con el tema está cubierta por las pruebas de exportación.
- La versión con solución añade una `<line>` por colocación real entre el centro
  de `inicio` y el de `fin`; la variante sin solución no emite ni un atributo de
  esas colocaciones. Ambas comparten tablero y lista y solo difieren en esas
  líneas (C-09).
- La vista descarga el SVG con `Blob` + `a[download]` y nombre
  `lexigrid-<categoría>.svg`; no interviene ningún servicio.
- Impresión (D-19): el botón correspondiente monta una hoja en el documento con
  un `<style>` propio (`.lexi-hoja { display: none; }` y `@media print` con
  `body * { visibility: hidden }`, la hoja visible y `@page`), espera al
  siguiente ciclo y llama a `window.print()`. La hoja no existe en el DOM hasta
  que se imprime, de modo que pantalla y exportación no comparten vista.
- Neutralización (RNF-29): todo texto interpolado en el SVG y en la hoja pasa
  por escapado de `&`, `<`, `>` y `"`.

### PWA offline (RF-92, RF-93)

- Se descarta `vite-plugin-pwa`: una dependencia más y su configuración pesan
  más que el requisito. `public/sw.js` manual (~70 líneas) cubre el shell.
- Estrategia sin backend: en `install` se precargan las rutas fijas (índice,
  manifiesto, favicon y las cinco fuentes) y se lee el `index.html` construido
  para descubrir con una expresión regular los assets con hash de `/assets/`,
  que se añaden a la caché. En `activate` se borran cachés de versiones
  anteriores y se toma el control de las pestañas. En `fetch`, las navegaciones
  van primero a la red y actualizan el índice cacheado, con respaldo offline;
  el resto de recursos propios es cache-first y se rellena con la primera
  respuesta de red correcta. Las navegaciones primero por red hacen que un
  build nuevo llegue aunque el `sw.js` no cambie de bytes. No hay peticiones a
  otros orígenes. La caché de assets con hash puede acumular versiones
  anteriores; no rompe el offline.
- Límite declarado: el service worker solo se registra en producción
  (`import.meta.env.PROD`) para no interferir con el recambio en caliente.
- `public/manifest.webmanifest` declara nombre, `start_url`, `scope`, modo
  `standalone`, colores de fondo y tema e icono. El icono es
  `/favicon.svg` (`sizes: "any"`, `image/svg+xml`), la misma identidad del
  logotipo y sin raster del tablero (RNF-05). No se generan PNG 192/512: algunos
  motores exigen PNG para ofrecer la instalación, pero no para el uso offline
  de RF-93; si se necesita el aviso de instalación se añadirán con un script
  propio sin tocar el tablero.
- `src/main.ts` registra `/sw.js` tras `load` y solo en el build; `index.html`
  enlaza el manifiesto y declara `theme-color`.

### Build y despliegue (RF-91, RF-94)

- `npm run build` ejecuta `vue-tsc --noEmit` y `vite build` y produce `dist/`
  estático con `index.html`, `assets/`, `fonts/`, `favicon.svg`,
  `manifest.webmanifest` y `sw.js`.
- `netlify.toml` fija `npm run build`, `publish = "dist"`, Node 22, la regla SPA
  `/* → /index.html 200` y cabeceras: inmutable para `/assets/*` y `/fonts/*`,
  `no-cache` para índice, service worker y manifiesto, con su tipo MIME. No hay
  funciones, backend ni redirecciones externas; publicar exige autorización del
  PO (ADR-003), por lo que este corte no despliega nada.

### Verificación de este corte (2026-12-08)

- `npm run typecheck`: sin errores.
- `npm run test`: 408 pruebas en 29 ficheros, todas verdes (389 previas + 9 de
  exportación + 5 de la vista de exportación + 5 de PWA).
- `npm run lint`: Biome sin diagnósticos.
- RF-84: las pruebas comparan, contra el `EstadoPartida`, cada letra con su
  fila y columna, `x`/`y`, la lista completa y las colocaciones con `inicio` y
  `fin` (variante con solución). El SVG declara XML y no contiene `href`, `src`,
  `url(` ni `@import`; su único `http://` es el `xmlns` obligatorio.
- RF-81/82/83: la variante sin solución no emite líneas ni `data-palabra`; la
  variante con solución emite una línea por colocación; ambas incluyen todas las
  palabras. Quitar las líneas de la variante con solución reproduce byte a byte
  la variante sin solución (C-09).
- Hoja de impresión: oculta con `display: none` en pantalla, visible en
  `@media print` con `visibility`, y ausente del DOM hasta que se pulsa
  imprimir; el clic llama a `window.print()` (sustituido en jsdom).
- PWA: manifiesto válido y enlazado desde el índice; el service worker contiene
  precarga, cache-first de assets, navegación primero por red con respaldo del
  índice, `skipWaiting`, `clients.claim`, sin URLs externas.
- RF-94 observado: `npm run build` genera 2 assets y copia manifiesto, service
  worker, favicon y fuentes a `dist/`; el patrón de precarga del SW descubre los
  dos assets reales del índice construido (un JS y un CSS). `npx vite preview --port 4173` sirvió `/`, `/sw.js`,
  `/manifest.webmanifest` y una ruta profunda con 200.
- Límite declarado: el offline real en navegador (red cortada tras la primera
  carga) no se ha ejecutado en este corte; la comprobación es estructural más
  `vite preview`, no una verificación de Playwright.

## Gobierno

- Los valores de `tema.css` son el contrato; no se copian a otros ficheros ni se
  sobrescriben en componentes.
- Un cambio de paleta exige actualizar `tema.css`, la tabla de este documento y
  volver a ejecutar `npm run test`; la prueba de contraste es la puerta.
- Añadir una pareja de colores a la interfaz exige añadirla a la prueba.
- Un movimiento nuevo consume los tokens de duración y curva, declara su
  alternativa con reduce y se añade al inventario de este documento.
- La paleta de encontradas se aplica por palabra cuando el estado la exponga;
  hasta entonces, la vista usa el tono 1.
- Las claves, la versión de esquema y la fórmula de puntuación son contrato:
  cambiarlas exige actualizar este documento y sus pruebas. La instantánea no
  guarda el tablero, sino su configuración exacta y versiones; cualquier cambio
  en esa representación sube `VERSION_ESQUEMA`.
