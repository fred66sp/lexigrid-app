# LEXIGRID

Sopa de letras web en español e inglés: sin registro, sin servidor y sin
servicios externos. El tablero se genera con un motor procedural determinista y
se juega sobre SVG con ratón, tacto o teclado; la partida, las estadísticas y las
preferencias se guardan en el navegador, y la aplicación funciona sin red tras la
primera carga cuando se sirve el build de producción.

## Características

- **Tablero SVG interactivo:** letras como texto SVG, selección por arrastre,
  por inicio y fin y por teclado, en las direcciones permitidas (hasta las ocho)
  y en ambos sentidos.
- **Cinco niveles de dificultad:** Principiante, Fácil, Normal, Difícil y
  Experto, cada uno con su tablero, cantidad y longitud de palabras, direcciones
  y pistas.
- **Modos de juego:** Clásico, Contrarreloj, Relajado y Desafío diario. La
  personalización de la partida (dimensiones, categoría, cantidad y lista propia
  de palabras, direcciones) es el quinto modo del encargo y se ofrece en el panel
  de configuración; no existe una etiqueta de modo «Personalizado» en la vista
  (ver la observación sobre RF-42 en `docs/verificacion.md`).
- **Desafío diario determinista:** la semilla se deriva de la fecha UTC, el idioma
  y la versión del contenido; la misma clave produce el mismo tablero.
- **Ayudas con coste:** pista, revelar una palabra y solución completa, con
  penalización de puntos registrada en el resumen y el historial.
- **Progresión real:** puntuación, historial, mejores marcas, tiempo medio,
  precisión, rachas, estadísticas por categoría y dificultad y logros; las cifras
  se derivan de las partidas guardadas y un perfil nuevo no inventa datos.
- **Persistencia local sin registro:** partida en curso, preferencias, historial
  y logros en el almacenamiento del navegador, con esquema versionado y descarte
  aislado de registros corruptos.
- **Exportación e impresión:** SVG autónomo descargable y hoja imprimible con o
  sin solución, ambas derivadas del estado real de la partida.
- **PWA offline:** manifiesto y service worker propios; el build se juega sin red
  después de una primera carga completa.
- **Interfaz en español e inglés**, tema claro y oscuro, sonidos desactivables y
  respeto a `prefers-reduced-motion`.

## Requisitos

- **Node 22 (`>=22.12.0`).** Es el mínimo de Vite 7, que también admite
  `^20.19.0`; `netlify.toml` fija la versión 22 para el despliegue.
- npm (incluido con Node).
- Un navegador moderno; ver [Navegadores soportados](#navegadores-soportados).

## Instalación

```bash
npm install
```

No hay dependencias de ejecución fuera de Vue, y no se descargan fuentes ni
contenido en tiempo de ejecución: todo viaja en el repositorio.

## Desarrollo

Servidor de Vite en primer plano:

```bash
npm run dev
```

O en segundo plano, con registro y control de estado:

```bash
./serve-web.sh          # arranca el servidor si no está en marcha
./serve-web.sh status   # dice si está en marcha y dónde escucha
./serve-web.sh stop     # lo para
```

El script escucha en `http://localhost:5173` o en el puerto de la variable
`PORT`. En desarrollo el service worker no se registra, para no interferir con el
recambio en caliente.

## Pruebas y puertas de calidad

| Comando | Qué comprueba |
|---|---|
| `npm run test` | Suite completa de Vitest (una pasada). |
| `npm run test:watch` | La misma suite en modo vigilancia. |
| `npm run typecheck` | Tipos de TypeScript y de las plantillas Vue con `vue-tsc`. |
| `npm run lint` | Formato y análisis con Biome (`biome check .`). |
| `npm run build` | `vue-tsc --noEmit` y el build de producción de Vite. |

Los informes de la ronda de verificación y de accesibilidad están en
`docs/verificacion.md` y `docs/accesibilidad.md`.

## Producción

```bash
npm run build
npx vite preview --port 4173 --strictPort
```

El build queda en `dist/`: HTML, assets con hash, fuentes, manifiesto, favicon y
service worker. `netlify.toml` declara el comando de build, la carpeta publicada,
la regla de aplicación de una sola página y las cabeceras de caché; no hay
funciones ni backend.

Publicar exige autorización expresa del PO (ADR-003); la configuración de
`netlify.toml` no despliega por sí sola.

## Uso offline (PWA)

El service worker se registra solo en el build de producción. Para probarlo:

1. Construye y sirve el build (`npm run build` y `npx vite preview`).
2. Abre la aplicación con red y espera a que el service worker tome el control.
3. Recarga sin conexión: la aplicación abre, permite jugar y guardar.

El respaldo en caché ignora la cabecera `Vary`, que era la causa del fallo
observado con `vite preview`. La corrección se verificó en Chromium contra un
servidor estático que envía esa cabecera; no se repitió con `vite preview` ni
con un alojamiento real. La estrategia completa está en `docs/DESIGN.md`.

## Exportación e impresión

- **Descargar SVG:** genera un SVG autónomo con el tablero y la lista de
  palabras, sin recursos externos, y lo descarga como
  `lexigrid-<categoría>.svg`.
- **Imprimir sin solución / con solución:** monta una hoja de impresión con las
  letras y, según la variante, las colocaciones reales, y abre el diálogo del
  navegador. Ambas variantes se derivan de la partida en curso.

## Estructura del repositorio

```text
src/
├── motor/          Generación determinista, PRNG, validación y errores del tablero.
├── dominio/        Estado y ciclo de la partida, selección, ayudas y reglas de modo.
├── dificultad/     Niveles, personalización y semilla del desafío diario.
├── diccionarios/   Contenido bilingüe en doce categorías y API de lectura.
├── comun/          Función única de normalización compartida.
├── persistencia/   Puerto de almacenamiento, registro versionado, instantánea y preferencias.
├── progresion/     Puntuación, historial, estadísticas, rachas y logros.
├── exportacion/    SVG autónomo y hoja de impresión.
└── interfaz/       App.vue, textos, tema, iconos, sonido y adaptador de almacenamiento local.
```

`public/` contiene el favicon, las tipografías con sus licencias, el manifiesto y
el service worker. `docs/` reúne la documentación de producto y técnica.
`index.html` es la entrada de Vite y `netlify.toml` la configuración de
despliegue estático.

## Navegadores soportados

Se soportan las versiones actuales de los motores **Chromium** (Chrome, Edge),
**Gecko** (Firefox) y **WebKit** (Safari). Requisitos técnicos: SVG con texto,
Pointer Events, `localStorage`, `prefers-color-scheme`, `prefers-reduced-motion` y
service workers; Web Audio es opcional y solo se usa con el sonido activado.

Nota de validación: la comprobación real de esta entrega se hizo en Chromium
(escritorio y emulación táctil). Firefox y Safari/WebKit no se probaron. La
decoración de las palabras encontradas usa `text-decoration` y `stroke` sobre
texto SVG, cuya representación puede variar fuera de Chromium; el estado no
depende solo de esa decoración, porque también se comunica con color, contorno y
texto. Los límites de verificación están en `docs/accesibilidad.md` y
`docs/verificacion.md`.

## Idiomas, accesibilidad y licencias

- **Idiomas:** la interfaz alterna entre español e inglés desde la configuración;
  los diccionarios incluyen palabras en ambos idiomas.
- **Accesibilidad:** WCAG 2.2 AA como referencia, con recorrido completo por
  teclado, foco visible, regiones vivas, contraste medido y alternativas al color.
  El informe está en `docs/accesibilidad.md`.
- **Licencias:** Fira Sans e Inconsolata se distribuyen con SIL Open Font
  License 1.1; los textos de licencia están en `public/fonts/` y el registro en
  `docs/DESIGN.md`. El logotipo, el favicon y los iconos son originales del
  proyecto. El repositorio no incluye un fichero de licencia para el código.

## Documentación

- [`docs/PRD.md`](docs/PRD.md) — producto, requisitos y criterios de aceptación.
- [`docs/DESIGN.md`](docs/DESIGN.md) — sistema de diseño, modos, exportación, PWA y build.
- [`docs/motor.md`](docs/motor.md) — invariantes, política y API del motor.
- [`docs/diccionarios.md`](docs/diccionarios.md) — contenido, política de inclusión y ampliación.
- [`docs/accesibilidad.md`](docs/accesibilidad.md) — informe de accesibilidad.
- [`docs/verificacion.md`](docs/verificacion.md) — matriz de criterios, requisitos y defectos.
- [`docs/informe-final.md`](docs/informe-final.md) — informe final de producto y proceso.
- [`docs/decisions/`](docs/decisions/README.md) — decisiones de arquitectura (ADR).
