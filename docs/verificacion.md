# Informe de verificación — LEXIGRID

Fecha: 2026-12-08. Alcance: criterios globales `GC-01` a `GC-14` del PRD (§14),
requisitos funcionales (§9) y no funcionales (§10), contrastados contra evidencia
ejecutada. Método: ronda de verificación sobre producto completo (skill de
pruebas de software), sin cambios de producto. Toda fila declara su evidencia o,
si no se pudo comprobar, el motivo. Un requisito implementado no cuenta como
verificado por estarlo: solo cuenta la evidencia de su criterio de aceptación
(RNF-36).

Las sesiones de navegador se hicieron en Chromium headless con `playwright-cli`
0.1.22 sobre el servidor de desarrollo (`http://localhost:5173`) y sobre el build
de producción (`dist`) servido con `vite preview` y con un servidor estático
simple. Perfil en memoria, sin datos personales. Las capturas quedaron fuera del
repositorio, en `/tmp/opencode/`.

## 1. Puertas del repositorio

| Comprobación | Comando | Resultado |
|---|---|---|
| Pruebas | `npm run test` | 29 ficheros, **409 pruebas en verde** (2026-12-08; 408 en la ronda + la guarda de D-01) |
| Tipos | `npm run typecheck` | Sin errores |
| Formato y análisis | `npm run lint` (`biome check .`) | 87 ficheros, sin diagnósticos |
| Build | `npm run build` | `vue-tsc` sin errores; `dist/` generado (`index.html` 0,81 kB, CSS 15,52 kB, JS 185,51 kB; gzip 3,36/65,07 kB) |

No se añadieron pruebas en esta ronda salvo la guarda de D-01 (2026-12-08, con
la corrección): `src/pwa.test.ts` comprueba que las búsquedas del service worker
ignoran `Vary`. Los demás ángulos nuevos (arrastre con ratón y
toque reales, cabeceras HTTP del hosting, comportamiento del service worker ante
`Vary`) no son reproducibles en jsdom ni en el runner actual sin infraestructura
nueva desproporcionada (RNF-34). Quedan como evidencia de sesión, con su método y
su resultado.

## 2. Matriz de criterios globales

| GC | Estado | Evidencia existente | Evidencia nueva de esta ronda |
|---|---|---|---|
| GC-01 | Verificado con reservas | Trazabilidad de §3 y §4 de este informe | — (las reservas están en §3: RF-42 matizado, RNF-32/38/43 documentales) |
| GC-02 | Verificado | `src/motor/generacion.test.ts`, `prng.test.ts`, `src/dificultad/desafio.test.ts` | El desafío diario, pulsado dos veces, produce el mismo tablero letra a letra (§6.8) |
| GC-03 | Verificado | `src/interfaz/App.test.ts`, `App.interaccion.test.ts` | DOM real: raíz `svg`, 100 celdas `text`, 0 `canvas`, 0 `img`, 0 `table`; partida completa por ratón y por toque (§6.1, §6.2) |
| GC-04 | Verificado con defecto menor D-03 | `tema.test.ts`, `App.vistas.test.ts`, `docs/DESIGN.md` | Capturas claro/oscuro en escritorio (1440×900) y móvil (390×844); fuentes Fira Sans e Inconsolata cargadas; logotipo SVG e iconografía (§6.3) |
| GC-05 | Verificado | `docs/accesibilidad.md` §3 (teclado), `App.accesibilidad.test.ts`, `App.interaccion.test.ts` | Partida completa por **ratón** (6/6) y por **emulación táctil** (6/6) (§6.1, §6.2) |
| GC-06 | Verificado | `App.interaccion.test.ts`, `App.configuracion.test.ts` | Auditoría de todos los controles visibles: todos ejecutan su función; ninguno decorativo (§6.5) |
| GC-07 | Verificado | `App.persistencia.test.ts` («un perfil nuevo no muestra partidas, marcas ni logros inventados»), `progresion.test.ts` | Perfil nuevo: historial vacío, estadísticas a cero/«Sin datos», 0 de 4 logros; primera partida real registrada con datos reales (§6.4) |
| GC-08 | Verificado | `App.persistencia.test.ts`, `instantanea.test.ts`, `registro.test.ts` | Recarga real: misma partida (tablero, 2/6, modo); instantánea corrupta: se descarta solo, avisa y el resto de datos sigue operativo (§6.7) |
| GC-09 | Verificado | Este informe §1 | 409 pruebas, typecheck, lint y build ejecutados (la 409 es la guarda de D-01) |
| GC-10 | Verificado el build; RF-93 con defecto D-01 | `src/pwa.test.ts`, `netlify.toml`, `dist/` | Build servido sin backend: la app funciona; offline por PWA verificado en servidor estático y **falla** en `vite preview` por D-01 (§6.6) |
| GC-11 | Verificado (registro abierto) | §5 de este informe | 2 defectos mayores (uno documental, D-04), 4 menores (dos documentales, D-05 y D-06); ninguno crítico conocido |
| GC-12 | Verificado | §7 de este informe | Limitaciones con motivo |
| GC-13 | **No verificado** | — | Requiere aceptación explícita del PO; fuera de este entorno |
| GC-14 | Verificado con reservas | §3 y §5 (RF-42, observaciones) | Comparación requisito a requisito sin falta de alcance salvo el matiz de RF-42, que se declara para decisión |

## 3. Requisitos funcionales

Cada fila enumera los RF que cubre; todos los identificadores aparecen una sola
vez. La evidencia «existente» es la ya archivada en el repositorio; la «nueva» se
ejecutó en esta ronda y se detalla en §6.

| Bloque | RF | Evidencia existente | Evidencia nueva | Veredicto |
|---|---|---|---|---|
| Motor | RF-01 a RF-16 | `src/motor/generacion.test.ts`, `prng.test.ts`, `normalizacion.test.ts`, `validacion.test.ts`, `errores.test.ts`; invariantes en `docs/motor.md` §6–§8 | Tablero real con 100 celdas de letra, ninguna vacía | Verificado (RF-16: invariantes documentadas y probadas) |
| Tablero SVG e interacción | RF-17 a RF-34 | `App.test.ts` (SVG real, sin canvas/img), `App.interaccion.test.ts` (arrastre, toques, teclado, `pointercancel`, captura, conversión de coordenadas, direcciones, ambos sentidos), `App.accesibilidad.test.ts` | Ratón y toque reales (§6.1, §6.2); DOM sin canvas/img/table (§6.8) | Verificado |
| Dificultad y modos | RF-35 a RF-43 | `dificultad/niveles.test.ts`, `desafio.test.ts`, `personalizacion.test.ts`, `App.configuracion.test.ts`, `App.persistencia.test.ts`; reglas en `docs/DESIGN.md` §«Reglas de los modos» | Cinco niveles y sus números; regla de Contrarreloj visible y temporizador `03:00 left`; desafío diario determinista (§6.5, §6.8) | Verificado, con matiz en RF-42 (§5, observación O-2) |
| Diccionarios | RF-44 a RF-48 | `diccionarios.test.ts` (12 categorías, es/en, versión de contenido), `docs/diccionarios.md`, `docs/DESIGN.md` §«Registro de contenido externo» | Cambio de idioma a inglés en la vista: etiquetas y palabras del diccionario inglés (§6.5) | Verificado (RF-45: revisión léxica no repetida aquí, ver §7) |
| Gestión de partidas | RF-49 a RF-57 | `App.persistencia.test.ts` (nueva, pausa, reanudar, reiniciar, abandonar, resumen, instantánea, corrupción), `instantanea.test.ts`, `registro.test.ts` | Pausar/reanudar/reiniciar/abandonar en navegador; recarga y corrupción (§6.5, §6.7) | Verificado |
| Ayudas y puntuación | RF-58 a RF-62 | `dominio/ayudas.test.ts`, `progresion.test.ts`, `App.persistencia.test.ts` | Pista (contador y celda marcada), revelado (1 de 6), solución (6 de 6 con penalización) (§6.5) | Verificado |
| Progresión | RF-63 a RF-70 | `progresion.test.ts` (puntuación, mejores marcas, media, precisión, rachas, grupos, logros), `App.persistencia.test.ts` | Perfil nuevo sin datos y primera partida registrada: 1 partida, 1 completada, 574 puntos, 00:26, 100 % (6/6), racha 1, 2 logros (§6.4) | Verificado |
| Personalización | RF-71 a RF-79 | `personalizacion.test.ts`, `App.configuracion.test.ts`, `registro.test.ts` (preferencias), `sonido.test.ts` | Formulario completo aplicado: 9×9, 5 palabras, una sola dirección, tema oscuro, idioma inglés, sonido persistido; rechazos motivados con `role="alert"` (§6.5) | Verificado |
| Exportación | RF-80 a RF-84 | `exportacion/index.test.ts`, `App.exportacion.test.ts` (SVG autónomo, hoja imprimible, C-09) | Descarga real `lexigrid-animales.svg`; impresión sin/con solución: `window.print` invocado y hoja con 0 y 6 colocaciones (§6.5) | Verificado |
| Layout e identidad | RF-85 a RF-89 | `App.vistas.test.ts`, `tema.test.ts`, `docs/accesibilidad.md` §5 y §6, `docs/DESIGN.md` | Cuatro capturas de ambos temas y layouts; Fira Sans e Inconsolata cargadas; logotipo SVG, 17 iconos SVG, favicon (§6.3) | Verificado con defecto menor D-03 |
| Sin servidor, sin registro, offline, build | RF-90 a RF-94 | `pwa.test.ts`, `src/main.ts`, `netlify.toml`, `public/manifest.webmanifest`; redes de `sw.js` limitadas al propio origen | Offline con servidor estático y con `vite preview` (§6.6); build servido sin backend; ninguna petición externa observada | Verificado en parte: RF-93 falla con `Vary: Origin` (D-01); RF-94 no desplegado (RNF-39) |

## 4. Requisitos no funcionales

| RNF | Estado | Evidencia |
|---|---|---|
| RNF-01 | Verificado | `package.json` (Vue 3, TS, Vite, Vitest); `App.vue` en Options API |
| RNF-02 | Verificado | `svg.tablero` en el DOM; `src/interfaz/tema.css` con variables |
| RNF-03 | Verificado | `dominio/pureza.test.ts`; compilación y pruebas del dominio en Node sin DOM |
| RNF-04 | Verificado | `App.interaccion.test.ts` («mutar el SVG no altera el estado»); estado en `src/dominio` |
| RNF-05 | Verificado | `App.test.ts`; DOM real con 0 `canvas`/`img`/`table` (§6.8) |
| RNF-06 | Verificado | Sin backend ni servicios externos: build estático; `sw.js` solo mismo origen |
| RNF-07 | Verificado | `src/interfaz/almacen-local.ts` (`localStorage`) |
| RNF-08 | Verificado | Sin store ni bus: `App.vue` + módulos de dominio |
| RNF-09 | Verificado | Dependencia única de ejecución: Vue |
| RNF-10 | Verificado | Arquitectura por capas en `docs/PRD.md` §6 y `docs/DESIGN.md` |
| RNF-11 | Verificado con reservas | Identidad y capturas (§6.3); el juicio de calidad visual no es de esta ronda |
| RNF-12 | Verificado | GC-07 (§6.4): perfil nuevo sin datos ficticios |
| RNF-13 | Verificado | GC-06 (§6.5) |
| RNF-14 | Verificado | `docs/accesibilidad.md` §3; `App.accesibilidad.test.ts` |
| RNF-15 | Verificado | `docs/accesibilidad.md` §2; reglas `:focus-visible` |
| RNF-16 | Retirado por decisión del PO | `docs/PRD.md`, RNF-16; la evidencia anterior corresponde a una interfaz ya sustituida. |
| RNF-17 | Verificado | `docs/accesibilidad.md` §7; `App.accesibilidad.test.ts` |
| RNF-18 | Verificado | `docs/accesibilidad.md` §2; `App.accesibilidad.test.ts` |
| RNF-19 | Verificado | `tema.test.ts`; `docs/accesibilidad.md` §4 (24 parejas medidas) |
| RNF-20 | Verificado | `docs/accesibilidad.md` §5 (mínimo 24×24; botones 44×44) |
| RNF-21 | Verificado | `tema.css`; `App.vistas.test.ts`; `docs/accesibilidad.md` §2 |
| RNF-22 | Verificado | `sonido.test.ts`; partida completa sin sonido en navegador |
| RNF-23 | Verificado | `App.accesibilidad.test.ts`; anuncios observados («Palabra lobo encontrada. 1 de 6.») — con la salvedad de D-02 |
| RNF-24 | Verificado | `docs/accesibilidad.md` §2 y §8; §7 de este informe |
| RNF-25 | Verificado (con D-03) | `docs/accesibilidad.md` §6 (320 px y 160 px sin desbordamiento de página); los tooltips recortados son un defecto menor, no desbordan la página |
| RNF-26 | Verificado | Sin telemetría ni cuentas; `sw.js` filtra por origen y no hay peticiones externas observadas en la sesión |
| RNF-27 | Verificado en terminación; rendimiento no medido | `motor/errores.test.ts` (presupuesto de intentos); build de 185 kB sin code-splitting necesario. Sin métricas de tiempo de ejecución fiables (§7) |
| RNF-28 | Verificado | `registro.test.ts`; GC-08 (§6.7) |
| RNF-29 | Verificado | `exportacion/index.test.ts` («neutraliza el texto introducido por la persona usuaria»); escapado en la vista |
| RNF-30 | Verificado | `textos.test.ts` (claves es/en); cambio real de idioma en la vista (§6.5) |
| RNF-31 | Verificado | `docs/DESIGN.md` §«Registro de contenido externo» y licencias OFL en `public/fonts/` |
| RNF-32 | **No verificado** | No existe lista declarada de navegadores y motores soportados (D-05); solo se declaran los no probados en `docs/accesibilidad.md` §8 |
| RNF-33 | Verificado | `prng.test.ts`, `motor/*.test.ts`: determinismo e invariantes probados sin navegador |
| RNF-34 | Verificado | 409 pruebas en 29 ficheros por capa (la 409 es la guarda de D-01) y sesiones de navegador puntuales; sin infraestructura nueva |
| RNF-35 | Verificado | `docs/accesibilidad.md` y este informe: comportamiento visual y de interacción en navegador real |
| RNF-36 | Verificado por construcción | Este informe separa verificado de no verificado y cada fila cita su evidencia |
| RNF-37 | Verificado | `npm run build` y build servido sin backend (§6.6); sin defectos críticos conocidos (D-01 es mayor) |
| RNF-38 | **No verificado (incompleto)** | Falta `README.md` con instalación, ejecución y compilación (D-04); ADR sin exportar a `docs/decisions/`; informe final pendiente |
| RNF-39 | Verificado | No hay despliegue ni release: `netlify.toml` no se ha usado para publicar; sin URL pública ni historial de despliegue en el repositorio |
| RNF-40 | **No verificado** | Metodología y orquestación: fuera del alcance del repositorio |
| RNF-41 | **No verificado** | Decisiones técnicas reversibles documentadas en `docs/DESIGN.md`; la parte de proceso corresponde al orquestador |
| RNF-42 | Verificado con reservas | Alcance comparado requisito a requisito (§3); RF-42 entregado como configuración, no como modo con nombre propio (O-2) |
| RNF-43 | **No verificado** | Informe final de producto y proceso todavía no producido |
| RNF-44 | Verificado | `docs/motor.md`, `docs/DESIGN.md`, `docs/diccionarios.md` coherentes con el código en los puntos comprobados |
| RNF-45 | Verificado | `progresion.test.ts` (cifras derivadas del historial; sin partidas no inventa); en navegador, historial de 1 partida cuadra con 1 partida, 574 puntos y 100 % (§6.4) |

## 5. Registro de defectos (GC-11)

No se corrigió ningún defecto durante la ronda de verificación. D-01 se corrigió
después, el 2026-12-08, y su entrada conserva el registro original seguido de la
corrección; esa corrección deja sin efecto las menciones de fallo de §2 (GC-10),
§3 (RF-93) y §8, que se mantienen como registro de la ronda. D-06 se registra en
el cierre documental posterior (tk-11), no en la ronda. Ninguno es crítico en el
sentido de impedir jugar, guardar o exportar con la aplicación cargada.

### D-01 (mayor) — CORREGIDO el 2026-12-08 — La PWA no abría sin red cuando el servidor responde `Vary: Origin`

- **Esperado (RF-93, GC-10):** tras una primera carga con red, recargar sin
  conexión abre la aplicación y permite generar, jugar y guardar una partida.
- **Observado:** con el build servido por `vite preview`, la primera recarga sin
  red deja la página en blanco (`#app` vacío, 0 celdas). El service worker sirve
  la navegación (`fromServiceWorker: true`, 200) y el favicon; fallan el JS, el
  CSS y las dos fuentes precargadas con `net::ERR_FAILED`.
- **Repro:**
  1. `npm run build`.
  2. `npx vite preview --port 4173 --strictPort` (comprobado: responde
     `Vary: Origin`).
  3. Abrir `http://localhost:4173/` con red y esperar a que el service worker
     controle la página (caché `lexigrid-v1` con 11 entradas).
  4. Poner la pestaña sin conexión (DevTools/`context.setOffline(true)`).
  5. Recargar.
- **Causa raíz (aislada):** `dist/index.html` marca `crossorigin` en el módulo,
  la hoja de estilos y los `preload` de fuentes. Esas peticiones llevan
  `Origin`; el service worker precarga con `cache.add(url)` (peticiones sin
  `Origin`) y busca con `cache.match(request)` sin `ignoreVary`. Con
  `Vary: Origin` en la respuesta, la búsqueda no coincide, no hay red y el
  handler devuelve `Response.error()`.
- **Aislamiento del entorno:** el mismo `dist` servido con
  `python3 -m http.server` (sin esa cabecera) funciona sin red: 100 celdas, jugada
  y guardada. Añadiendo *solo* `Vary: Origin` al mismo servidor se reproduce el
  fallo; con *solo* `Vary: Accept-Encoding` funciona. Tras una visita adicional
  con red, las entradas quedan re-guardadas con `Origin` y el offline pasa a
  funcionar (verificado limpiando la caché HTTP del navegador), lo que confirma
  la causa y explica por qué puede pasar inadvertido.
- **Impacto:** RF-93 y GC-10. `vite preview` es la vía documentada para validar
  el build en este entorno. No se probó Netlify real: `netlify.toml` no declara
  `Vary: Origin`, por lo que es posible que en producción no ocurra; no
  verificado (§7).
- **Sugerencia (origen de la corrección):** `cache.match(request, { ignoreVary: true })` en
  `public/sw.js`, o precargar con peticiones que lleven `Origin`, o retirar
  `crossorigin` del HTML construido. La decisión es del orquestador.
- **Corrección aplicada (2026-12-08):** en `public/sw.js`, las dos búsquedas del
  respaldo ignoran `Vary`: la navegación con
  `cache.match("/index.html", { ignoreVary: true })` y los assets con
  `cache.match(request, { ignoreVary: true })`. Es la opción mínima de las tres
  sugeridas: no altera el HTML construido ni las peticiones de precarga, y deja
  intactas las estrategias (navegación network-first con respaldo en caché,
  assets cache-first). Guarda contra regresión: `src/pwa.test.ts` exige que
  todas las llamadas a `cache.match` lleven `ignoreVary: true` (prueba de
  fuente, porque `caches` no existe en jsdom y reimplementar el handler
  duplicaría la lógica). Puertas: **409 pruebas en verde**, `typecheck` y `lint`
  sin diagnósticos.
- **Evidencia de la corrección:** servidor estático de Node sobre `dist/` que
  añade a mano `Vary: Origin` a todas las respuestas, para aislar el defecto
  sin depender de `vite preview`. ANTES del cambio (11 entradas en
  `lexigrid-v1`, 100 celdas con red): primera recarga sin red → `#app` con 0
  hijos y 0 celdas; JS, CSS y las dos fuentes precargadas con
  `net::ERR_FAILED`. DESPUÉS del cambio y de reconstruir `dist/`: recarga sin
  red → `#app` con 1 hijo y 100 celdas, 0 peticiones fallidas, y una partida
  nueva generada y guardada en `lexigrid.instantanea` durante la misma sesión
  sin red. Captura: `/tmp/opencode/lexigrid-d01-after-offline-funciona.png`.
  No se repitió contra `vite preview` ni Netlify tras la corrección; queda
  como riesgo residual menor.

### D-02 (menor) — La vista dice «Partida en pausa» con la partida completada o abandonada

- **Esperado:** tras completar o abandonar, la zona del tablero muestra un estado
  coherente con el ciclo (`completada`/`abandonada`) o ninguna etiqueta de pausa.
- **Observado:** al cerrar el resumen con «Ver tablero», bajo el tiempo aparece
  «Partida en pausa» (`role="status"`) mientras el progreso es «6 de 6 palabras» y
  el anuncio asertivo dice «Partida completada. 6 de 6 palabras.». Con
  «Abandonar» ocurre lo mismo con el resumen «Partida abandonada».
- **Repro:** jugar con «Solución» → resumen «¡Partida completada!» → «Ver
  tablero»; leer el texto bajo el temporizador. Alternativa: «Abandonar» y cerrar
  el resumen.
- **Impacto:** RNF-23 y GC-04; información contradictoria para productos de apoyo.
  Captura: `/tmp/opencode/lexigrid-defecto-pausa-tras-completar.png`.

### D-03 (menor) — Tooltips recortados en anchos móviles

- **Esperado:** el texto del tooltip se lee completo dentro del viewport.
- **Observado:** `.tooltip` (`position: absolute; right: 0; width: max-content`)
  desborda el borde izquierdo. A 320 px, los **9** tooltips quedan con `x`
  negativo (de −4 a −137 px); a 390 px, cuatro (tema −38, reiniciar −121, pista
  −109, revelar −19). Se ve en la captura móvil: al pulsar el botón de tema, el
  tooltip aparece cortado por la izquierda.
- **Repro:** viewport 320×800 o 390×844; enfocar o pulsar el botón de tema
  (también pista, revelar, reiniciar).
- **Impacto:** RF-87, GC-04 y RNF-25 en lectura visual; no hay desbordamiento de
  la página y el nombre del control sigue en `aria-label`, por eso es menor.

### D-04 (mayor, documental) — Falta el README comprometido (RNF-38)

- **Esperado:** README con instalación, ejecución y compilación.
- **Observado:** `git ls-files | grep -i readme` no devuelve nada; no existe
  `README.md`. `docs/decisions/` no existe (ADR en la base del tablero sin
  exportar) y el informe final no está producido.
- **Impacto:** RNF-38 y parte de GC-01. No afecta al funcionamiento.

### D-05 (menor, documental) — Sin lista declarada de navegadores soportados (RNF-32)

- **Esperado:** lista de navegadores y motores soportados, con los no probados
  declarados (D-17).
- **Observado:** `docs/accesibilidad.md` §8 declara los no probados, pero no
  existe lista de soportados.
- **Impacto:** RNF-32.

### D-06 (menor, documental) — El código `D-NN` identifica a la vez decisiones abiertas y defectos

- **Esperado:** un identificador `D-NN` con un único significado en la
  documentación del proyecto.
- **Observado:** `docs/PRD.md` §18 numera `D-01` a `D-21` como decisiones abiertas
  de producto y técnica; este informe numera `D-01` a `D-06` como defectos.
  `docs/DESIGN.md` cita «D-04 (propuesta)» y «D-05 (propuesta)» refiriéndose a las
  decisiones del PRD, mientras aquí `D-04` es la falta de README y `D-05` la falta
  de lista de navegadores. El encargo de la entrega documental (tk-11) reproduce
  el cruce al citar «O-3» para el matiz de RF-42, que en este informe es O-2.
- **Repro:** comparar `docs/PRD.md` §18, `docs/DESIGN.md` §«Modo de dificultad y
  modos» y este §5; buscar `D-04` y `D-05` en los tres.
- **Impacto:** RNF-44 y la lectura de informes; no afecta al producto. Detectado
  en el cierre documental (tk-11), no en la ronda de verificación; no corregido.
  Mitigación aplicada en el informe final: cada mención califica el espacio de
  nombres («decisión D-04 del PRD» o «defecto D-04»).

### Observaciones (no defectos)

- **O-1.** Un perfil nuevo escribe `lexigrid.instantanea` al cargar: es la
  instantánea de la partida en curso (autoguardado de RF-53), no progresión
  ficticia. Historial, estadísticas y logros están vacíos (§6.4).
- **O-2.** RF-42: no hay un modo seleccionable llamado «Personalizado»; la
  personalización (dimensiones, palabras, direcciones, lista propia) se ofrece
  dentro de los tres modos de reglas. Las combinaciones inválidas se rechazan con
  mensaje comprensible, como exige el RF. Se declara para que el PO confirme si
  esa lectura satisface el requisito.
- **O-3.** El desafío diario se juega con las reglas de Clásico y la línea de
  modo dice «Clásico · Sin límite de tiempo»; no hay distintivo de «desafío
  diario». El PRD (RF-40, RF-41) no exige un nombre visible, solo determinismo y
  política; se registra por si el PO quiere identificarlo.

## 6. Evidencia nueva ejecutada

### 6.1 Partida completa con ratón (GC-05, RF-19, RF-23)

Servidor de desarrollo en 5173, viewport 1280×720. Se leyó la rejilla del DOM y
la lista de palabras, se localizó cada palabra en las ocho direcciones y se
arrastró con `page.mouse` real (ratón abajo, 12 movimientos y arriba) desde la
primera a la última celda. Resultado palabra a palabra: «Palabra lobo
encontrada. 1 de 6.» … «Palabra mula encontrada. 6 de 6.»; progreso 1→6 de 6 y
resumen «Has encontrado las 6 palabras.» con «Puntuación: 574». La prueba del
arrastre vivo ya está en `App.interaccion.test.ts`; aquí se confirma el recorrido
completo con puntero real. Captura: `/tmp/opencode/lexigrid-gc05-raton-fin.png`
(tomada durante la entrada del resumen; el resumen completo se ve en §6.2).

### 6.2 Partida completa con emulación táctil (GC-05, RF-20, RF-24)

`playwright-cli open --device "iPhone 15"` (393×659 CSS, `maxTouchPoints` 1,
DPR 3). El arrastre se emitió con CDP `Input.dispatchTouchEvent`
(`touchStart`/10×`touchMove`/`touchEnd`), que produce eventos de puntero reales.
Resultado: las seis palabras encontradas (1..6 de 6) y resumen «Has encontrado las
6 palabras.» con tiempo 00:07 y 593 puntos. Captura:
`/tmp/opencode/lexigrid-gc05-tactil-fin.png`.

### 6.3 Tema claro y oscuro, escritorio y móvil (GC-04, RF-77, RF-87)

Se forzó la apariencia con el propio control de tema y se comprobó
`data-theme` y el color de fondo resuelto:

| Vista | Tema | `data-theme` | Fondo | Captura |
|---|---|---|---|---|
| 1440×900 | Claro | sistema (resuelve claro; `prefers-color-scheme: light`) | `rgb(251, 247, 240)` | `/tmp/opencode/lexigrid-gc04-escritorio-claro.png` |
| 1440×900 | Oscuro | `dark` | `rgb(11, 19, 32)` | `/tmp/opencode/lexigrid-gc04-escritorio-oscuro.png` |
| 390×844 | Oscuro | `dark` | `rgb(11, 19, 32)` | `/tmp/opencode/lexigrid-gc04-movil-oscuro.png` |
| 390×844 | Claro | `light` | `rgb(251, 247, 240)` | `/tmp/opencode/lexigrid-gc04-movil-claro.png` |

El fondo del tema claro se midió en la vista móvil y coincide con el token
`--lexi-fondo: #fbf7f0` de `tema.css`; el oscuro, en ambas. Identidad (RF-87)
comprobada en el navegador: cuerpo con `Fira Sans` (`document.fonts.check`
verdadero), letras y cifras con `Inconsolata` (verdadero), logotipo SVG presente,
17 SVG decorativos en línea (logotipo e iconos), `favicon.svg` y manifiesto
enlazados. En móvil, 390 px sin desbordamiento de página. Defecto menor D-03 en
los tooltips.

### 6.4 Perfil nuevo y primera partida real (GC-07, RNF-12, RF-63 a RF-70)

Contexto nuevo, sin almacenamiento previo. Tras cargar, la única clave es
`lexigrid.instantanea` (partida en curso). El panel de progresión muestra:
historial **0** entradas y «Todavía no hay partidas registradas.»; Partidas 0,
Completadas 0, Abandonadas 0, Mejor puntuación/tiempo/medio/precisión «Sin
datos.», rachas 0; grupos por categoría y dificultad vacíos («Sin datos.»);
logros «0 de 4 desbloqueados», los cuatro bloqueados. Captura:
`/tmp/opencode/lexigrid-gc07-perfil-vacio.png`.

Después se completó la partida de §6.1 y el panel pasó a: historial con una
entrada «2026-12-07 · Clásico · Normal · animales · Completada · 00:26 · 574
puntos»; Partidas 1, Completadas 1, mejor puntuación 574, mejor tiempo 00:26,
tiempo medio 00:26, precisión 100 % (6/6), racha actual y mejor 1, ayudas 0/0/0;
logros desbloqueados «Primera victoria» y «Sin ayudas». Todas las cifras son
reproducibles desde la única partida registrada. Captura:
`/tmp/opencode/lexigrid-gc07-primera-partida.png`.

### 6.5 Auditoría de controles (GC-06, RNF-13)

| Control visible | Acción observada |
|---|---|
| Apariencia (cabecera) | Cambia `data-theme` claro↔oscuro y repinta |
| Configurar (cabecera) | Abre el diálogo de configuración |
| Desafío diario (cabecera) | Genera el tablero del día; repetirlo da el mismo tablero |
| Progresión (cabecera) | Abre el panel con historial, estadísticas y logros |
| Nueva partida (cabecera) | Tablero distinto y progreso a 0 de 6 |
| Descargar SVG | Descarga `lexigrid-animales.svg` |
| Imprimir sin solución | Invoca `window.print`; hoja con 100 letras y 0 colocaciones |
| Imprimir con solución | Invoca `window.print`; hoja con 100 letras y 6 colocaciones |
| Pausar | «Partida en pausa»; pista, revelar y solución se deshabilitan |
| Reanudar | Reaparece Pausar y las ayudas se habilitan |
| Reiniciar | Tablero distinto, progreso 0, conserva las opciones |
| Abandonar | Resumen «Partida abandonada»; se registra en el historial |
| Pista | Contador 1 pista → 0; una celda queda marcada como pista |
| Revelar | Progreso 1 de 6, registra el revelado |
| Solución | Progreso 6 de 6, resumen con penalización |
| Nueva partida (resumen) | Regenera y cierra el resumen |
| Ver el tablero (resumen) | Cierra el resumen y devuelve el foco al SVG |
| Entendido (aviso de datos) | Cierra el aviso de dato descartado |

Formulario de configuración: los radios de modo actualizan la regla visible
(«Límite de 3 minutos…»), el selector de nivel reescribe dimensiones y palabras
(Experto → 14×14, 10), los números, las casillas de dirección, la lista propia,
el tema, el sonido y el idioma se aplican al empezar (observado: 9×9, 5 palabras,
una sola dirección, tema oscuro, interfaz en inglés, `lexigrid.preferencias` con
apariencia/sonido/idioma). «Cerrar» y «Cancelar» cierran sin aplicar.

Combinaciones inválidas: lista propia sin entradas válidas → alerta «La lista
propia no contiene ninguna entrada válida…», el diálogo sigue abierto
(`role="alert"`); 7×7 con 30 palabras → «Semilla …; última causa: no queda
ninguna posición compatible para "águila"…», con instrucciones para corregir.

Sin controles decorativos: todos los botones visibles ejecutan una función. Los
tooltips no son controles (no tienen acción; acompañan con `role="tooltip"` y
`aria-describedby`).

### 6.6 Offline como PWA (RF-93, GC-10) — tres modos de servidor

| Servidor del build | Primera recarga sin red | Detalle |
|---|---|---|
| `python3 -m http.server` (sin cabecera `Vary`) | **Funciona** | 8 recursos servidos por el SW (`fromServiceWorker: true`), 0 fallos, 100 celdas; partida nueva generada sin red, una palabra encontrada y guardada en la instantánea (captura `/tmp/opencode/lexigrid-gc10-offline-jugando.png`) |
| `vite preview` (responde `Vary: Origin`) | **Falla** (ronda previa a la corrección de D-01) | Página en blanco; JS, CSS y las 2 fuentes precargadas con `net::ERR_FAILED`; la navegación sí sale del SW. Defecto D-01, con causa aislada por experimento |
| Servidor estático con `Vary: Origin` añadida a mano (tras corregir D-01, 2026-12-08) | **Funciona** | 100 celdas sin red, 0 peticiones fallidas, partida nueva generada y guardada; detalle y captura en D-01 (§5) |

Network en el navegador: solo peticiones al propio origen; ninguna a servicios
externos (RNF-06, RNF-26, RF-92).

### 6.7 Persistencia y recuperación (GC-08, RF-53, RF-54, RF-57)

Partida de 10×10 con 2 de 6 palabras encontradas, tablero `BMLOBJMXQG…`, modo
Clásico. Tras recargar: mismo tablero, mismo 2 de 6, mismos objetivos y modo.
Claves conservadas: `lexigrid.preferencias`, `lexigrid.logros`,
`lexigrid.historial`, `lexigrid.instantanea`.

Con `lexigrid.instantanea` corrompida (`{no es json`) y recarga: la aplicación
sigue operativa con una partida nueva (0 de 6), muestra el aviso «Se descartó un
dato guardado por estar dañado o ser incompatible. El resto sigue disponible.» y
conserva las otras tres claves; «Entendido» cierra el aviso. El resto de casos
(clave ausente, envoltorio inválido, versión distinta) están en
`registro.test.ts` e `instantanea.test.ts`.

### 6.8 Determinismo y representación (GC-02, GC-03, RF-17, RF-18, RF-34)

- El botón de desafío diario, pulsado dos veces seguidas, produce exactamente el
  mismo tablero (`QRDQNUaXASGJARblGQXF…`, comparación letra a letra).
- DOM del tablero: raíz `svg`, 100 elementos `text.celda`, 0 `canvas`, 0 `img`,
  0 `table`.
- La representación depende del estado de dominio (probado en
  `App.interaccion.test.ts`): modificar el SVG no altera el estado y reconstruir
  desde el estado da el mismo tablero.

## 7. Limitaciones (GC-12)

| No verificable aquí | Motivo |
|---|---|
| Despliegue real en Netlify y cabeceras de su CDN | Publicar exige autorización expresa del PO (RNF-39). El build se probó en `vite preview` y en un servidor estático local; el comportamiento de las cabeceras de producción no se observó |
| Firefox y Safari/WebKit | No disponibles en el entorno; el informe de accesibilidad también los declara no probados |
| Lector de pantalla real (NVDA, JAWS, VoiceOver, TalkBack) | Sin producto de apoyo instalado; el árbol de accesibilidad y las etiquetas ARIA no equivalen a la locución |
| Dispositivo táctil físico | Solo emulación de toque (CDP sobre iPhone 15 emulado), no un dedo real |
| Zoom real del 200 % | Se usó reflujo a 160 px como equivalente; no se accionó el zoom del navegador |
| Diálogo nativo de impresión | No observable en modo headless; se verificaron la hoja de impresión y la invocación de `window.print`, no el resultado en papel o PDF del sistema |
| Alto contraste real del sistema operativo | Solo `forced-colors: active` emulado (informe de accesibilidad) |
| Audiencia con lector y lupa en móvil real | Requiere dispositivo y producto de apoyo |
| Auditoría automática externa (axe, Lighthouse) | No ejecutada; la evidencia es la suite y la medición directa en Chromium |
| Rendimiento con métricas fiables | Sin perfilador estable en el entorno; solo se verificó la terminación acotada del motor y el tamaño del build |
| Revisión léxica de los diccionarios | La política y el registro de revisión están documentados (`docs/diccionarios.md`); no se repitió una auditoría de vocabulario en esta ronda |
| Proceso ODD, decisiones del PO e informe final (RNF-40, RNF-41, RNF-43) | Pertenecen al sistema de orquestación, no al repositorio |
| Aceptación del PO (GC-13) | Decisión del PO |

## 8. Riesgos residuales

- D-01 afecta a RF-93 solo con servidores que envían `Vary: Origin`; hasta que se
  decida la corrección, el offline debe verificarse con un servidor que no la
  envíe, o tras una visita adicional con red, y no debe darse por bueno en
  cualquier hosting.
- D-02 mantiene un estado verbal contradictorio para lectores de pantalla al
  terminar una partida.
- D-03 deja tooltips parcialmente ilegibles en móvil; no impide operar porque el
  nombre accesible del control está en `aria-label`.
- RNF-38 y RNF-32 siguen abiertos en documentación: la entrega no cumple aún el
  criterio de artefactos hasta que existan README, lista de navegadores y ADR
  exportados.
- La verificación táctil y de offline depende de emulación; un dispositivo real o
  el hosting real pueden mostrar diferencias.

## 9. Referencias

- `docs/PRD.md` §9 (RF-01 a RF-94), §10 (RNF-01 a RNF-45), §14 (GC-01 a GC-14).
- `docs/accesibilidad.md` (informe de accesibilidad, 2026-12-08).
- `docs/motor.md`, `docs/diccionarios.md`, `docs/DESIGN.md`.
- Suites: `src/motor/`, `src/dominio/`, `src/dificultad/`, `src/diccionarios/`,
  `src/persistencia/`, `src/progresion/`, `src/exportacion/`,
  `src/interfaz/*.test.ts`, `src/pwa.test.ts`.
- Capturas fuera del repositorio: `/tmp/opencode/lexigrid-gc04-*`,
  `lexigrid-gc05-*`, `lexigrid-gc07-*`, `lexigrid-gc10-*`,
  `lexigrid-defecto-pausa-tras-completar.png`.
