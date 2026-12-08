# Informe final — LEXIGRID

Fecha: 2026-12-08. Cubre los entregables documentales de `tk-11` y responde a
`RNF-38` y `RNF-43` del PRD. El informe tiene dos partes separadas: **A) Producto**
y **B) Proceso**. La matriz de requisitos, la evidencia ejecutada y el registro de
defectos viven en `docs/verificacion.md`; este documento no la repite, la
referencia.

**Cómo leerlo.** `HECHO` es una afirmación observada en una fuente identificable
(código, configuración, suite, documentación, tablero del proyecto o registro de
orquestación). `VALORACIÓN` es un juicio del autor de este informe y se marca
siempre como tal. Una ausencia de dato se declara como ausencia, no se rellena.

## Parte A — Producto

### A.1 Objetivo y cumplimiento

El objetivo del PRD es una sopa de letras web sin registro, sin servidor y sin
servicios externos obligatorios, con motor determinista, tablero SVG, contenido
bilingüe, dificultad y modos, progresión persistente, accesibilidad WCAG 2.2 AA
como referencia y build estático.

**HECHO:** el producto cubre el alcance de `tk-2` a `tk-10`, con el matiz de
`RF-42` declarado en §A.7, y la ronda de verificación contrastó `GC-01` a `GC-14`
y los requisitos funcionales y no funcionales contra evidencia ejecutada. El
detalle fila a fila, con su método y su resultado, está en `docs/verificacion.md`
§2 a §4. No se repite aquí.

### A.2 Estado de los criterios globales

Veredicto de la ronda de verificación (`docs/verificacion.md` §2) y efecto de esta
entrega documental:

| GC | Veredicto | Nota de esta entrega |
|---|---|---|
| GC-01 | Verificado con reservas | La reserva documental de `RNF-32`, `RNF-38` y `RNF-43` queda cubierta por esta entrega; permanece el matiz de `RF-42` (§A.7). |
| GC-02 | Verificado | Sin cambios. |
| GC-03 | Verificado | Sin cambios. |
| GC-04 | Verificado con defecto menor | `D-03` sigue abierto (§A.4). |
| GC-05 | Verificado | Sin cambios. |
| GC-06 | Verificado | Sin cambios. |
| GC-07 | Verificado | Sin cambios. |
| GC-08 | Verificado | Sin cambios. |
| GC-09 | Verificado | Las puertas se reejecutaron para esta entrega (§A.8). |
| GC-10 | Verificado el build; `RF-93` con `D-01` | `D-01` corregido y con evidencia; riesgo residual: no se repitió con `vite preview` ni con Netlify real. |
| GC-11 | Verificado (registro abierto) | `D-02` y `D-03` abiertos; `D-04` y `D-05` cerrados aquí; `D-06` nuevo (§A.4). |
| GC-12 | Verificado | Las limitaciones se mantienen y se citan en §A.6. |
| GC-13 | **No verificado** | Requiere aceptación explícita del PO; no se declara cumplido. |
| GC-14 | Verificado con reservas | La reserva es el matiz de `RF-42` (§A.7). |

### A.3 Alcance entregado por corte

| Corte | Entrega |
|---|---|
| `tk-2` | Motor procedural determinista con PRNG propio, colocación en ocho direcciones, intersecciones, validación, errores tipados y terminación acotada por intentos. |
| `tk-3` | Diccionarios bilingües en doce categorías, como datos puros, con API de lectura, longitudes y disponibilidad por longitud. |
| `tk-4` | Tablero SVG interactivo: ratón, tacto y teclado, arrastre con previsualización, inicio-fin, coordenadas, cancelación y bloqueo de desplazamiento. |
| `tk-5` | Sistema de diseño con tokens, temas claro y oscuro, tipografías locales, logotipo, iconografía, layout adaptable, tooltips, progreso y movimiento reducido. |
| `tk-6` | Cinco niveles, modos Clásico, Contrarreloj y Relajado, desafío diario determinista, personalización, sonido sintético e idioma es/en. |
| `tk-7` | Ciclo de partida completo, pausa, reinicio y abandono, ayudas con penalización, persistencia versionada, instantánea, puntuación, historial, estadísticas y logros. |
| `tk-8` | Accesibilidad WCAG 2.2 AA: teclado, semántica del tablero, alternativas al color, contraste, tamaños, regiones vivas e informe `docs/accesibilidad.md`. |
| `tk-9` | Verificación integral en navegador real, matriz de criterios, registro de defectos y corrección de `D-01` con prueba de regresión. |
| `tk-10` | Exportación SVG autónoma, hoja imprimible con y sin solución, PWA offline sin dependencias y build estático para Netlify. |
| `tk-11` | Este README, la exportación de los ADR a `docs/decisions/` y este informe final. |

### A.4 Defectos y deuda declarada

El registro de la ronda está en `docs/verificacion.md` §5. Esta tabla declara el
estado tras el cierre documental.

| Defecto | Gravedad | Estado | Responsabilidad y evidencia |
|---|---|---|---|
| `D-01` PWA sin red con `Vary: Origin` | Mayor | **Cerrado** | Corregido con `ignoreVary` en las búsquedas de `public/sw.js` y guarda en `src/pwa.test.ts`; evidencia en `docs/verificacion.md` §5. |
| `D-02` «Partida en pausa» tras completar o abandonar | Menor | **Abierto, no corregido** | Deuda declarada del producto: información contradictoria para productos de apoyo (`RNF-23`). Requiere cambio de estado o de vista; no entra en una entrega documental. |
| `D-03` Tooltips recortados en móvil | Menor | **Abierto, no corregido** | Deuda declarada del producto (`RF-87`, `RNF-25`). Mitigación existente: el nombre accesible del control está en `aria-label`, por lo que el tooltip no es la única fuente. |
| `D-04` Falta el README comprometido | Mayor, documental | **Cerrado** | `README.md` con instalación, ejecución, compilación, estructura, navegadores y enlaces; ADR exportados e informe final producido. |
| `D-05` Sin lista declarada de navegadores | Menor, documental | **Cerrado** | `README.md` §«Navegadores soportados», con la validación real y sus límites declarados. |
| `D-06` `D-NN` con dos significados | Menor, documental | **Abierto, no corregido** | Registrado en `docs/verificacion.md` §5 al detectarse en este cierre; el informe final califica el espacio de nombres. |

**HECHO:** `docs/verificacion.md` conserva el estado de la ronda de verificación
con su fecha; los cierres de `D-04` y `D-05` y la cobertura documental de
`RNF-32`, `RNF-38` y `RNF-43` son posteriores y se evidencian en este documento y
en el README. No se reescriben las filas de esa matriz salvo el alta de `D-06`.

### A.5 Decisiones del PO que atravesaron el proyecto

| Decisión | Fecha | Qué fijó | Dónde consta |
|---|---|---|---|
| Normalización `D-12` del PRD | 2026-12-07 | NFD, ñ como letra propia, sin tildes ni diéresis, mayúsculas; el texto mostrado conserva los caracteres originales. | Comentario de `tk-2` y `tk-3`; `src/comun/normalizacion.ts`; `docs/motor.md` §3. |
| Sonidos `D-16` del PRD | 2026-12-07 | Tonos generados con Web Audio, sin ficheros ni licencias externas, desactivables. | Comentario de `tk-6`; `src/interfaz/sonido.ts`; `docs/DESIGN.md`. |
| `D-04` y `D-05` del PRD | 2026-12-07 | Rangos de dimensiones y tabla de dificultades como **propuestas documentadas** sujetas a revisión. | `docs/DESIGN.md` §«Modo de dificultad y modos»; `src/dificultad/niveles.ts`; comentario de `tk-6`. |
| Biome como formateador y linter | 2026-12-07 | Adopción de Biome con soporte experimental de Vue. | Nota de cierre de `tk-4`; `biome.json`; `package.json`. |
| Corrección de `D-01` | 2026-12-08 | Autoriza corregir la PWA con `ignoreVary` y añadir la guarda de regresión. | Comentario de `tk-9`; `docs/verificacion.md` §5. |

**HECHO, discrepancia declarada:** el encargo de esta entrega atribuye al PO la
aceptación de `D-04` y `D-05` del PRD como propuestas documentadas. Los registros
consultados (tablero del proyecto y `docs/DESIGN.md`) mantienen la revisión del PO
como pendiente y no contienen un acto de aceptación explícito. No se resuelve la
discrepancia por redacción: se conservan las propuestas tal como están y se deja
constancia. **VALORACIÓN:** la implementación entregada aplica esas propuestas de
forma coherente, pero la confirmación formal sigue siendo una decisión del PO.

**HECHO:** las restantes decisiones abiertas del PRD `D-06`, `D-07`, `D-08`,
`D-09`, `D-11` y `D-19` se implementaron con la propuesta por defecto que el
propio PRD §18 declara, documentada en `docs/DESIGN.md`. No consta confirmación
explícita del PO para ellas.

### A.6 Limitaciones declaradas

Se mantienen las de la ronda, con su motivo, en `docs/verificacion.md` §7. En
resumen, no se verificaron: el despliegue real en Netlify y las cabeceras de su
CDN; Firefox y Safari/WebKit; un lector de pantalla real; un dispositivo táctil
físico; el zoom real del 200 %; el diálogo nativo de impresión; el alto contraste
real del sistema operativo; una auditoría externa (axe, Lighthouse); el
rendimiento con métricas fiables; y la revisión léxica humana de los diccionarios.
La aceptación del PO (`GC-13`) queda fuera del alcance del repositorio.

### A.7 Pendientes declarados

1. **`RF-42`, matiz `O-2` de `docs/verificacion.md`.** El modo Personalizado se
   entrega como configuración, no como modo con etiqueta propia. **HECHO
   comprobado en el código de la vista:** `src/interfaz/textos.ts` declara
   etiquetas de modo solo para Clásico, Contrarreloj y Relajado, y la
   personalización se aplica desde el panel mediante `configuracionPersonalizada`
   en `src/interfaz/App.vue`. El README lo describe así. Queda para decisión del
   PO si esa lectura satisface `RF-42`.
2. **Icono PNG del manifiesto.** El manifiesto declara un icono SVG
   (`sizes: "any"`). Algunos motores exigen PNG 192/512 para ofrecer la
   instalación; el uso offline no depende de ello (`docs/DESIGN.md`).
3. **Revisión léxica humana** de los diccionarios, registrada como pendiente en
   `docs/diccionarios.md`; las pruebas solo cubren estructura, longitudes,
   caracteres y duplicados.
4. **Filas documentales de la ronda.** Las filas `RNF-32`, `RNF-38` y `RNF-43` de
   `docs/verificacion.md` §4 y el registro de `D-04`/`D-05` conservan el estado de
   la ronda; su actualización no forma parte de este encargo.
5. **`D-02` y `D-03`** siguen abiertos como deuda del producto (§A.4).
6. **Despliegue público:** fuera de alcance por política (`RNF-39`, `ADR-003`); no
   se declara verificado el comportamiento del hosting real.

### A.8 Artefactos de `RNF-38` y puertas de esta entrega

| Artefacto de `RNF-38` | Dónde |
|---|---|
| README con instalación, ejecución y compilación | `README.md` |
| Documentación de producto y arquitectura, en castellano y con nombres de fichero en inglés | `docs/PRD.md`, `docs/DESIGN.md`, `docs/motor.md`, `docs/diccionarios.md`, `docs/accesibilidad.md`, `docs/verificacion.md`, `docs/informe-final.md` |
| Sistema de diseño y recursos SVG | `docs/DESIGN.md`, `src/interfaz/tema.css`, `src/interfaz/Icono.vue`, `public/favicon.svg` |
| Diccionarios | `docs/diccionarios.md`, `src/diccionarios/` |
| Pruebas | Suites de `src/` (Vitest) |
| ADR | `docs/decisions/` (exportación desde la base del tablero) |
| Evidencias | `docs/verificacion.md`, `docs/accesibilidad.md`; capturas de la ronda fuera del repositorio, nombradas en `docs/verificacion.md` §6 |
| Informe final | este documento |

**HECHO, ejecutado para esta entrega:** `npm run test` en verde, `npm run
typecheck` sin errores, `npm run lint` sin diagnósticos, build de producción
correcto y `tasks-ai adr export --check --dir docs/decisions` con código de salida
0. La verificación no cambia código de producto.

**HECHO:** `docs/DESIGN.md` se actualiza en un punto donde la revisión documental
reveló un hueco: el panel de configuración ofrece «Seguir al sistema» además de
claro y oscuro, mientras el documento describía el botón alterno de la cabecera y
negaba esa opción.

## Parte B — Proceso

Esta parte responde a `RNF-43`. Usa únicamente registros existentes y no crea
telemetría.

### B.1 Fuentes y límites de la parte B

**HECHO:** las fuentes consultadas son el tablero del proyecto (tareas, estados y
comentarios), el registro de orquestación (delegaciones, retornos y notas de
cierre) y la documentación fechada del repositorio. Esta entrega se hizo como
subagente delegado: no se abrió una sesión de memoria de continuidad distinta de
la que consta en el encargo, y por eso no se consulta la memoria de ACM.

**Límites declarados:** no hay registro de compactaciones de contexto ni de
consumo de recursos (tokens, tiempo o coste). No se inventan. Las fechas que se
citan son las de los registros; no miden esfuerzo.

### B.2 Intervenciones del PO

**HECHO** (con la salvedad de `D-04`/`D-05` en §A.5):

| Fecha | Intervención | Efecto observado |
|---|---|---|
| 2026-12-07 | Fija la política de normalización `D-12`. | Se congela `src/comun/normalizacion.ts` y se usa como ancla de contrato en motor, diccionarios y validación. |
| 2026-12-07 | Resuelve `D-16` con sonidos Web Audio. | `src/interfaz/sonido.ts` sin ficheros ni licencias; el juego no depende del audio. |
| 2026-12-07 | Decide adoptar Biome como formateador y linter. | Se integra `biome.json` con soporte de Vue y la puerta `npm run lint`. |
| 2026-12-07 | Encarga documentar `D-04` y `D-05` del PRD como propuestas para su revisión. | Tabla de niveles y rangos en `docs/DESIGN.md`; la revisión formal no consta en los registros. |
| 2026-12-08 | Autoriza la corrección de `D-01`. | Cambio en `public/sw.js`, guarda en `src/pwa.test.ts` y puertas verdes. |

**HECHO, ausencia declarada:** los cierres de `tk-4` a `tk-10` figuran como
`done` en el tablero, pero el tablero no conserva el acto de aceptación del PO
para cada corte o slice. Constan las decisiones de §B.2 y la corrección de
`D-01`; no consta una aceptación por entrega. No se infiere una aceptación que no
consta.

**HECHO:** el registro de `tk-4` deja una decisión técnica «a validar con la
persona»: TypeScript queda en `^5.9.3` mientras `vue-tsc` no admite TypeScript 7.
No consta una validación posterior en los registros consultados; la versión sigue
así.

### B.3 Bloqueos y causas

- **Herramienta del tablero sin ruta.** **HECHO declarado en el encargo de esta
  entrega** (no está registrado en el tablero ni en el registro de orquestación
  consultado): invocar `tasks-ai` sin ruta devuelve el error 127; la superficie
  real es `.tasks-ai/bin/tasks-ai`. La causa es que el binario no está en `PATH`.
  Se resuelve invocándolo por ruta.
- **Sin navegador en los primeros cortes.** **HECHO:** los cierres de `tk-4` a
  `tk-7` declaran la validación visual como pendiente; `docs/DESIGN.md` registra
  que la herramienta de render exigía confirmación explícita y no se dispuso de
  ella. La verificación visual se concentró en `tk-8` y `tk-9`, con Chromium y
  `playwright-cli`.
- **Sin lector de pantalla, táctil físico, Firefox, Safari ni Netlify real.**
  **HECHO:** declarados como límites en `docs/accesibilidad.md` §8 y
  `docs/verificacion.md` §7. El despliegue exige autorización del PO.
- **Tablero sin bloqueos.** **HECHO:** el tablero no registra bloqueos entre
  tareas.

### B.4 Errores de coordinación, repeticiones y desviaciones

1. **`D-01` descubierto después de cerrar `tk-10`.** **HECHO:** `tk-10` cerró con
   el offline verificado solo de forma estructural y declaró que el offline real
   en navegador no se había ejecutado; la ronda de `tk-9` lo probó en Chromium y
   encontró el fallo con `vite preview`. **Causa:** la verificación en navegador
   se aplazó a un corte posterior. **Consecuencia:** una entrega adicional sobre
   `tk-9`, un cambio de producto y una prueba de regresión. **VALORACIÓN:** es la
   desviación de proceso de mayor efecto; un defecto mayor se detectó cuando el
   corte que lo contenía ya estaba cerrado.
2. **Repetición de `tk-9`.** **HECHO:** la ronda de verificación y la corrección
   de `D-01` se registraron como dos entregas distintas sobre la misma tarea.
3. **Validación visual aplazada de forma repetida.** **HECHO:** `tk-4`, `tk-5`,
   `tk-6` y `tk-7` cierran con la validación visual pendiente. **Consecuencia:**
   los defectos menores `D-02` y `D-03` aparecen en la ronda final.
4. **Deuda técnica de `tk-4`.** **HECHO:** el slice A dejó una configuración de
   Vitest duplicada; el slice B la fusionó. También quedó la rebaja de TypeScript.
5. **Documentación acumulada al final.** **HECHO:** el README, la exportación de
   los ADR y este informe se asignaron a `tk-11`, el último corte.
   **VALORACIÓN:** mantener abiertos `RNF-32`, `RNF-38` y `RNF-43` hasta el final
   retrasó la detección de huecos documentales; se cierran aquí.
6. **Ambigüedad de aceptación de `D-04`/`D-05` del PRD.** **HECHO:** el encargo de
   esta entrega las da por aceptadas; el tablero y `docs/DESIGN.md` las mantienen
   pendientes de revisión (§A.5). **VALORACIÓN:** es un error de coordinación
   documental, no de producto.
7. **Colisión de identificadores `D-NN`.** **HECHO:** el mismo código designa
   decisiones abiertas del PRD y defectos de verificación; el propio encargo de
   esta entrega cita «O-3» para el matiz que el informe registra como `O-2`. Se
   registra como `D-06` (§A.4). **VALORACIÓN:** el código compartido reduce la
   trazabilidad de los informes.
8. **`D-02` y `D-03` no corregidos.** **HECHO:** se mantienen abiertos por
   decisión del encargo. **VALORACIÓN:** es deuda declarada y aceptable para una
   entrega documental, pero no debe confundirse con deuda saldada.

### B.5 Integración de los cortes

**HECHO:** `tk-2` y `tk-3` se ejecutaron en paralelo con ámbitos disjuntos
(motor y diccionarios). `tk-4` y `tk-5` se dividieron en slices A y B, con la
infraestructura o los tokens en el primero y la interacción o la composición en el
segundo. Cada delegación devolvió un retorno estructurado; el orquestador
reejecutó las puertas (`typecheck`, pruebas y lint), auditó el diff contra las
zonas vedadas del encargo y solo entonces cerró la tarea. La verificación integral
se ejecutó después de los cortes de producto, y la corrección de `D-01` se integró
como corte propio con su guarda. Los cortes se integraron con commits
convencionales; no se copian identificadores ni mensajes aquí.

**VALORACIÓN:** el modelo de delegaciones con ámbito cerrado y auditoría
posterior produjo diffs pequeños y verificables, y las puertas se mantuvieron
verdes en cada integración. El coste fue que la verificación transversal llegó
tarde (§B.4).

### B.6 Pérdida de contexto y compactaciones

**HECHO:** no hay registro de compactaciones ni de pérdidas de contexto en las
fuentes consultadas. No se puede afirmar que no ocurrieran. **VALORACIÓN:** el
hecho de que cada encargo delegado llevara objetivo, alcance, contratos y
criterios por escrito reduce el efecto de una pérdida de contexto, pero no la
demuestra.

### B.7 Consumo de recursos

**HECHO:** no hay métricas fiables de tokens, tiempo o coste en las fuentes
consultadas. Conforme a `RNF-43`, no se añade ninguna cifra de consumo. Las fechas
de las delegaciones acotan una secuencia de trabajo, no un esfuerzo medido.

### B.8 Valoraciones del proceso

Se marcan explícitamente como `VALORACIÓN`:

- El patrón de cortes pequeños con puertas reejecutadas y auditoría del diff fue
  eficaz para mantener el producto integrado y verde.
- El riesgo principal fue aplazar la verificación en navegador: se materializó en
  `D-01` (mayor) y en los defectos menores de la ronda final.
- La documentación acumulada al final generó una deuda que este corte salda, pero
  que pudo haberse reducido documentando cada corte al cerrarlo.
- La colisión `D-NN` y la discrepancia sobre `D-04`/`D-05` indican que la
  coordinación de identificadores y de actos de aceptación necesita un registro
  explícito; no afectan a la calidad del producto entregado.
- Con las fuentes disponibles se puede reconstruir qué se hizo, quién lo decidió
  y con qué evidencia; no se puede reconstruir el esfuerzo ni las pérdidas de
  contexto.

### B.9 Evidencias y su alcance

**HECHO:** las capturas de la ronda de verificación no forman parte del
repositorio; `docs/verificacion.md` §6 las nombra y describe qué muestra cada una.
Las capturas no sustituyen a las puertas del repositorio: son evidencia de sesión,
con su método y su resultado. La corrección de `D-01` tiene captura propia en el
mismo registro.

### B.10 Cumplimiento de `RNF-43`

| Exigencia | Dónde se cubre |
|---|---|
| Separa producto y proceso | Parte A y Parte B. |
| Distingue hechos de valoraciones | Marcas `HECHO` y `VALORACIÓN` en todo el texto. |
| Intervenciones del PO | §A.5 y §B.2. |
| Bloqueos y causas | §B.3. |
| Errores de coordinación | §B.4. |
| Repeticiones | §B.4, puntos 2 y 3. |
| Integración | §B.5. |
| Pérdida de contexto | §B.6. |
| Desviaciones | §B.4, puntos 1 y 5. |
| Defectos detectados | §A.4 y `docs/verificacion.md` §5. |
| Sin telemetría nueva | §B.1 y §B.7. |
| Consumo solo con métricas fiables | §B.7: ausencia declarada. |
