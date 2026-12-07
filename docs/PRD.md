# PRD — LEXIGRID: El arte de encontrar palabras

> Documento de producto. Estado: borrador para revisión del PO. No está aprobado. Las decisiones no aprobadas por el PO se marcan como `Propuesta`; los huecos se declaran, no se rellenan.

## 1. Metadatos

| Campo | Valor |
|---|---|
| Nombre | LEXIGRID — El arte de encontrar palabras |
| Tipo | Producto nuevo |
| Versión | 0.1.0 |
| Estado | Borrador (en revisión) |
| Propietario | Alfredo González P. (PO) |
| Fecha | 2026-12-07 |
| Redacción | Agente delegado, encargo de la baraja con id `6bdd22d33d0e`, tarea `tk-1` |
| Fuentes | Encargo de producto literal (§1–§15, sin §10); ADR-001, ADR-002 y ADR-003 (aceptados el 2026-12-07); `AGENTS.md` del proyecto; tablero `.tasks-ai` (`tk-1` a `tk-11`); skills `prd-cartographer` y `controlled-technical-spanish` |

Condiciones que obligan a revisar este documento: cambio del encargo, de los ADR, del alcance, de la política del desafío diario, de la política de normalización, del esquema de persistencia o de los criterios de aceptación globales.

## 2. Resumen y propósito

LEXIGRID es una aplicación web de sopas de letras para escritorio y móvil, utilizable sin registro, sin servidor y sin servicios externos obligatorios. Genera partidas mediante un motor determinista reproducible, las presenta en un tablero SVG interactivo, ofrece cinco dificultades, cinco modos de juego, contenido bilingüe en al menos doce categorías, progresión derivada de partidas reales, personalización, ayudas, exportación vectorial e impresión, y funcionamiento offline como PWA. El resultado exigido es un producto de calidad publicable, no un prototipo, una demostración técnica ni un MVP incompleto.

El proyecto tiene una segunda dimensión declarada en el encargo: sirve como prueba integral del sistema de orquestación de agentes. El producto y el proceso se evalúan por separado; este PRD gobierna el producto y remite las evidencias de proceso al informe final.

Este documento convierte el encargo en requisitos con identificadores (`RF-nn` funcionales, `RNF-nn` no funcionales), criterios de aceptación observables y trazabilidad a la sección del encargo que los origina. No diseña la implementación: fija comportamientos, restricciones y contratos entre módulos; los detalles reversibles quedan como decisiones abiertas en la sección 18.

## 3. Misión y modelo de idea

### 3.1 Misión

Diseñar, desarrollar, verificar y entregar una aplicación web completa de sopas de letras, moderna, visualmente diferenciada, accesible y utilizable en escritorio y dispositivos móviles, con experiencia de juego cuidada, variedad de contenidos, personalización, progresión y funcionamiento autónomo. La aplicación debe poder utilizarse sin registro, sin servidor y sin servicios externos obligatorios.

La misión incluye una restricción de calidad, no una aspiración: el producto debe ser revisable y aceptable por el PO, con evidencia de verificación y sin reducción unilateral del alcance.

### 3.2 Universal Idea Model

Una aplicación web de sopas de letras para personas que juegan en escritorio o en el móvil que genera partidas reproducibles y ofrece progresión, personalización y contenido bilingüe sin registro ni servidor, para disfrutar de sesiones de juego completas y reanudables. Las personas obtienen sesiones de juego íntegras, incluso sin conexión y sin ceder datos ni crear una cuenta, cuando abren la aplicación y eligen una partida.

La formulación anterior es una síntesis del encargo, no una validación de mercado. La evidencia de usuarios y la evidencia de negocio no existen en las fuentes disponibles y se declaran en la sección 4.

## 4. Problema, usuarios y límites de la evidencia

### 4.1 Qué fija el encargo

El encargo no documenta un problema de usuario investigado ni una oportunidad de mercado validada. Fija un producto por decisión de producto y exige ejecutarlo con calidad publicable. Por tanto, el problema se describe como mandato de producto, no como hallazgo:

- El producto debe resolver la ausencia de una experiencia de sopas de letras pulida, accesible, personalizable y autónoma, sin registro ni dependencia de servicios.
- El valor esperado es una sesión de juego completa, comprensible, reanudable y agradable, en español e inglés, en escritorio y en móvil.
- El éxito no se mide por adopción ni retención: no existe instrumentación prevista ni permitida. Se mide por cumplimiento verificable de requisitos y criterios de aceptación.

### 4.2 Evidencia disponible y ausente

| Elemento | Grado | Fuente | Límite |
|---|---|---|---|
| El producto, su alcance y sus restricciones están fijados | Hecho | Encargo de producto, §2–§9 | No incluye investigación de usuarios ni datos de mercado |
| La pila tecnológica está decidida | Decisión aprobada | ADR-001 | No se contrastan alternativas |
| El motor debe ser puro y determinista | Decisión aprobada | ADR-002 | No fija algoritmo, PRNG ni estructura de datos |
| El producto es estático, local y sin backend | Decisión aprobada | ADR-003 | No fija el mecanismo de persistencia |
| Existen segmentos de usuario objetivo | Hipótesis | Inferencia del encargo (§2, §4) | Sin entrevistas, analítica ni pruebas de usuario |
| Existen umbrales de éxito de uso | UNKNOWN | — | Sin telemetría ni línea base; añadirla queda fuera de alcance |

### 4.3 Usuarios y personas (hipótesis)

No se inventan nombres, edades, cargos, citas ni frustraciones. Los segmentos son hipótesis de trabajo derivadas del encargo y deben validarse con el PO o con pruebas de uso si se habilitan.

| Segmento (hipótesis) | Contexto | Necesidad | Evidencia | Qué lo diferencia |
|---|---|---|---|---|
| Jugador de sesiones cortas en móvil | Uso táctil, pantallas estrechas, interrupciones | Partidas reanudables, controles precisos, lectura sin desbordamiento | Inferencia de §4 y §7 | Prioriza tablero, guardado automático y recuperación |
| Jugador de sesiones largas en escritorio | Sesión prolongada, ratón y teclado | Variedad, progresión, estadísticas y personalización | Inferencia de §4 y §7 | Prioriza panel lateral, historial y ajustes |
| Persona que requiere accesibilidad | Teclado, lector de pantalla, contraste, movimiento reducido | Jugar sin ratón y sin depender del color o del sonido | Requisito explícito de §8 | Convierte la accesibilidad en criterio de aceptación, no en mejora |

## 5. Objetivos y resultados esperados

### 5.1 Objetivos

- **O1.** Entregar el producto completo definido en el encargo, con calidad publicable y sin reducción unilateral del alcance.
- **O2.** Hacer el motor determinista, reproducible y verificable de forma independiente de la interfaz.
- **O3.** Ofrecer un tablero SVG real, interactivo y preciso en ratón, tacto y teclado.
- **O4.** Construir una identidad visual propia, coherente en modo claro y oscuro, sin aspecto de plantilla.
- **O5.** Garantizar persistencia, recuperación y progresión derivadas de partidas reales.
- **O6.** Alcanzar accesibilidad WCAG 2.2 AA como referencia, distinguiendo lo comprobado de lo no verificable.
- **O7.** Preparar un build estático para Netlify y funcionamiento offline, sin despliegue público sin autorización.
- **O8.** Producir evidencia de verificación y un informe final que separe calidad del producto y calidad del proceso.

### 5.2 Resultados esperados

- Cualquier partida generada es válida, completable y reproducible a partir de semilla, configuración y versión del generador.
- Una persona puede completar una partida en escritorio y en móvil, con ratón, tacto o teclado.
- Al recargar el navegador, la partida en curso se recupera sin pérdida de progreso.
- Las estadísticas y los logros mostrados proceden de partidas realmente jugadas.
- El desafío diario es idéntico para la misma fecha, idioma y versión del contenido.
- El tablero exportado e impreso corresponde exactamente a la partida real.
- La aplicación funciona offline tras la primera carga y se sirve como sitio estático.
- El PO dispone de evidencias para aceptar o rechazar el resultado sin confiar en afirmaciones del agente.

## 6. Métricas de éxito y límites de medida

No hay analítica ni telemetría, y el encargo prohíbe crear un sistema adicional de telemetría. Las métricas de producto basadas en uso no son medibles y se declaran `UNKNOWN`. El éxito se evalúa con puertas de calidad verificables.

| Métrica | Definición | Método | Fuente | Línea base | Objetivo | Plazo | Umbral de fracaso |
|---|---|---|---|---|---|---|---|
| Cobertura de requisitos | Requisitos `RF` y `RNF` con evidencia adjunta / total | Matriz de trazabilidad y evidencias | Informe de verificación | UNKNOWN (producto nuevo) | 100 % de los comprometidos | Antes de la aceptación | Cualquier requisito comprometido sin evidencia |
| Reproducibilidad del motor | Semillas reproducidas idénticamente / semillas probadas | Pruebas unitarias con semilla, configuración y versión | Suite de pruebas | UNKNOWN | 100 % sobre el lote definido | Antes de la aceptación | Una sola divergencia |
| Cobertura de la lista de verificación | Puntos de §11 del encargo con verificación ejecutada o limitación declarada / puntos totales | Matriz de verificación | Informe de verificación | UNKNOWN | 100 %, con limitaciones explícitas | Antes de la aceptación | Punto sin verificar y sin declarar |
| Accesibilidad AA | Criterios aplicables de WCAG 2.2 AA comprobados sin fallo conocido / criterios aplicables | Revisión manual, herramienta y navegador | Informe de accesibilidad | UNKNOWN | Sin fallo conocido en los criterios aplicables | Antes de la aceptación | Fallo AA conocido y no corregido |
| Defectos críticos abiertos | Defectos que impiden jugar, guardar, exportar u operar offline | Registro de defectos | Informe final | UNKNOWN | 0 | Antes de la aceptación | Cualquier defecto crítico abierto |
| Uso real (partidas, retención) | No definida | No instrumentada | — | UNKNOWN | UNKNOWN | — | No evaluable: la telemetría necesaria queda fuera de alcance |

## 7. Alcance

### 7.1 In scope

- Motor procedural determinista, reproducible y validable, con semilla, configuración y versión del generador.
- Tablero SVG nativo e interactivo, con selección por ratón, tacto y teclado.
- Cinco dificultades y cinco modos de juego, incluido el desafío diario determinista.
- Al menos doce categorías de vocabulario en español e inglés, como datos independientes y ampliables.
- Gestión completa de partidas: nueva, pausa, reanudación, reinicio, guardado automático, recuperación, abandono y resumen.
- Ayudas con penalizaciones coherentes; puntuación, historial, mejores marcas, estadísticas, rachas y logros derivados de partidas reales.
- Personalización de tablero, contenido, dificultad, palabras propias, direcciones, apariencia, sonido e idioma.
- Exportación SVG autónoma y versiones imprimibles con y sin solución, incluida la lista de palabras.
- Identidad visual propia, layouts de escritorio y móvil, microinteracciones y celebración de fin de partida.
- Accesibilidad con WCAG 2.2 AA como referencia y comunicación accesible de estados.
- PWA offline, build estático para Netlify y documentación de producto, arquitectura, diseño y decisiones.
- Pruebas unitarias, de integración, de componente y de navegador, con evidencias y limitaciones declaradas.

### 7.2 Out of scope

- Backend, cuentas de usuario, servicios cloud y bases de datos remotas: el producto es local y estático (ADR-003).
- Canvas, WebGL, imágenes rasterizadas del tablero y tablas HTML como sustituto de la interfaz SVG (ADR-002).
- Frameworks gráficos pesados y frameworks de gestión de estado sin complejidad que los justifique.
- Contenido de terceros sin condiciones de uso comprobadas y documentadas.
- Telemetría, analítica de uso o cualquier sistema adicional de registro de la orquestación.
- Despliegue público o release sin autorización expresa del PO.
- Reducción unilateral del alcance, prototipos presentados como producto y funcionalidades simuladas.
- Mecanismos paralelos que sustituyan la delegación, las tareas, la continuidad o la verificación del sistema de orquestación.

## 8. Hechos, decisiones y convenciones

### 8.1 Grados de certeza

| Grado | Significado |
|---|---|
| Hecho | Enunciado fijado por una fuente disponible y verificable |
| Decisión aprobada | Decidido por el PO o registrado en un ADR aceptado |
| Propuesta | Decisión del equipo o del agente, pendiente de confirmación del PO |
| Hipótesis | Suposición explícita que requiere validación |
| Abierta | Elección de implementación o de producto todavía no cerrada (sección 18) |
| UNKNOWN | Dato no disponible; no se sustituye por una invención |

### 8.2 Hechos y decisiones vigentes

| Elemento | Grado | Fuente |
|---|---|---|
| Pila: Vue 3 (Options API), TypeScript, Vite, SVG nativo, CSS moderno con variables, PWA, Vitest | Decisión aprobada | ADR-001; encargo §3 |
| El motor y las reglas de dominio son módulos puros, fuera de Vue, del DOM, de la persistencia y de la representación | Decisión aprobada | ADR-002; encargo §3 y §9 |
| El estado del juego vive en dominio; la interfaz se deriva de él | Decisión aprobada | ADR-002; encargo §6 |
| Prohibidos Canvas, WebGL, imágenes rasterizadas del tablero y tablas HTML | Decisión aprobada | ADR-002; encargo §3 |
| Diccionarios como datos independientes del motor | Decisión aprobada | ADR-002; encargo §5 y §7 |
| Sitio estático sin backend, sin cuentas y sin servicios cloud | Decisión aprobada | ADR-003; encargo §2 y §3 |
| Persistencia local con la solución más sencilla que satisfaga los requisitos | Decisión aprobada | ADR-003 |
| Sin contenido de terceros sin condiciones de uso comprobadas | Decisión aprobada | ADR-003; encargo §7 |
| Sin despliegue público ni release sin autorización del PO | Decisión aprobada | ADR-003; encargo §13 |
| El producto se entrega con calidad publicable, no como prototipo | Hecho | Encargo §2 y §12 |
| El proyecto también evalúa el sistema de orquestación | Hecho | Encargo §14 |
| Los requisitos de este PRD | Propuesta | Derivación del encargo y de los ADR |

### 8.3 Glosario operativo

| Término | Significado en este documento |
|---|---|
| Partida | Instancia de juego con configuración, tablero, progreso, tiempo y resultado |
| Tablero | Rejilla de filas y columnas con un carácter por celda |
| Colocación | Palabra objetivo situada en el tablero con inicio, fin, dirección y celdas |
| Palabra objetivo | Palabra que la persona debe encontrar |
| Aparición ambigua | Palabra objetivo localizable por más de una trayectoria válida |
| Selección | Intención de recorrer celdas desde un inicio hasta un fin |
| Intento de selección | Selección registrada, válida o no, para calcular precisión |
| Instantánea | Representación serializable suficiente para restaurar una partida |
| Versión del generador | Identificador que cambia cuando el algoritmo puede alterar tableros |
| Versión del contenido | Identificador del conjunto de diccionarios usado por una partida o por el desafío diario |
| Semilla | Valor de entrada que determina la generación junto con configuración y versión |

## 9. Requisitos funcionales

Los requisitos se agrupan por capacidad. Cada uno declara su origen en el encargo y un criterio observable. En las tablas, `§n` remite a la sección n del encargo, no a una sección de este documento. Ningún requisito está verificado a fecha de este documento: el repositorio no contiene todavía implementación ni pruebas; el estado de verificación se llevará en el informe de evidencias.

| Grupo de requisitos | Objetivo | Persona o hipótesis servida |
|---|---|---|
| Motor (RF-01 a RF-16) | O2 | Ambos segmentos: la partida debe ser válida y reproducible |
| Interacción SVG (RF-17 a RF-34) | O3, O6 | Jugador móvil, jugador de escritorio y persona que usa teclado |
| Dificultad y modos (RF-35 a RF-43) | O1, O5 | Ambos segmentos: variedad y progresión |
| Contenido (RF-44 a RF-48) | O1 | Ambos segmentos en español e inglés |
| Gestión de partidas (RF-49 a RF-57) | O5 | Jugador móvil con interrupciones y jugador de escritorio |
| Ayudas (RF-58 a RF-61) | O1, O5 | Ambos segmentos: partidas completables sin frustración |
| Progresión (RF-62 a RF-70) | O5, O8 | Jugador de sesiones largas y evidencia real de juego |
| Personalización (RF-71 a RF-79) | O1, O4 | Ambos segmentos |
| Exportación (RF-80 a RF-84) | O1, O7 | Jugador de escritorio y uso imprimible |
| Presentación (RF-85 a RF-89) | O4, O6 | Ambos segmentos y persona con necesidades de accesibilidad |
| Plataforma (RF-90 a RF-94) | O7 | Ambos segmentos: uso sin registro, sin servidor y offline |

### 9.1 Motor de generación (RF-01 a RF-16)

| ID | Requisito | Origen | Criterio de aceptación observable |
|---|---|---|---|
| RF-01 | Generar tableros rectangulares y cuadrados. | §5 | Dado un lote de configuraciones cuadradas y rectangulares, cuando se generan, entonces cada tablero tiene el número exacto de filas y columnas solicitado y ninguna celda queda sin carácter. |
| RF-02 | Trabajar con semillas reproducibles. | §5 | Dadas la misma semilla, configuración, palabras candidatas y versión del generador, cuando se genera dos veces, entonces ambos tableros son idénticos en estructura y contenido. |
| RF-03 | Colocar palabras en las ocho direcciones posibles, según la dificultad. | §5 | Con una configuración que permite las ocho direcciones, cuando se generan tableros sobre un lote de semillas, entonces aparecen colocaciones en las ocho y ninguna colocación usa una dirección no permitida por la dificultad. |
| RF-04 | Permitir intersecciones compatibles. | §5 | Cuando dos palabras comparten una celda, entonces ambas tienen el mismo carácter mostrado y normalizado y ninguna intersección altera la lectura de la otra. |
| RF-05 | Gestionar palabras de diferentes longitudes. | §5 | Dadas palabras de longitudes distintas que caben en el tablero, cuando se colocan, entonces se conservan completas y ninguna se trunca ni se deforma. |
| RF-06 | Rellenar las posiciones libres. | §5 | Cuando termina la generación, entonces toda celda sin palabra contiene un carácter de relleno permitido y no existe ningún marcador vacío. |
| RF-07 | Validar la correspondencia entre palabras y coordenadas. | §5 | Dada una partida generada, cuando se recalcula cada palabra desde su inicio, fin y dirección, entonces las celdas coinciden con la palabra; una modificación de una celda produce validación negativa. |
| RF-08 | Detectar duplicados y apariciones ambiguas de palabras objetivo. | §5 | Dadas palabras duplicadas o una palabra con dos trayectorias válidas, cuando se valida el tablero, entonces el motor las detecta y aplica la política documentada; ninguna palabra objetivo queda con más de una trayectoria válida sin declaración explícita. |
| RF-09 | Gestionar correctamente caracteres Unicode, tildes y la letra ñ. | §5 | Con palabras que contienen tildes, diéresis y ñ, cuando se muestran y se seleccionan, entonces se ven con sus caracteres originales y la selección las reconoce sin pérdida. |
| RF-10 | Aplicar una política explícita y consistente de normalización. | §5 | Cuando se aplica normalización en diccionario, generación, validación y selección, entonces las cuatro usan la misma función y las pruebas con «niño», «pingüino» y «árbol» obtienen la misma clave normalizada. |
| RF-11 | Rechazar configuraciones imposibles mediante errores comprensibles. | §5 | Dada una configuración imposible, cuando se solicita, entonces se devuelve un error tipado con causa y acción posible dentro del presupuesto de tiempo, sin tablero y sin excepción no controlada. |
| RF-12 | Garantizar una terminación acotada del proceso de generación. | §5 | Dadas configuraciones adversas, cuando se generan, entonces toda ejecución termina dentro del presupuesto de intentos y de tiempo documentado y ninguna prueba queda colgada. |
| RF-13 | No entregar tableros parciales o inválidos como partidas correctas. | §5 | Cuando la generación no puede completarse, entonces devuelve únicamente un error; ninguna interfaz recibe un tablero parcial como partida válida. |
| RF-14 | Reproducir cada partida a partir de su semilla, configuración y versión del generador. | §5 | Dada una partida guardada con semilla, configuración, versión del generador y versión del contenido, cuando se reproduce, entonces se obtiene el mismo tablero; si la versión no está disponible, se informa y no se presenta como reproducida. |
| RF-15 | Registrar la versión del generador. | §5 | Cuando cambia el algoritmo de forma que altera tableros, entonces la versión del generador cambia y la partida registra la versión usada. |
| RF-16 | Definir y documentar las invariantes del motor. | §5 | Cuando se revisa la documentación del motor, entonces enumera las invariantes y cada una tiene al menos una prueba asociada. |

### 9.2 Interacción SVG (RF-17 a RF-34)

| ID | Requisito | Origen | Criterio de aceptación observable |
|---|---|---|---|
| RF-17 | Construir el tablero con SVG nativo y letras mediante elementos de texto SVG. | §6 | Cuando se inspecciona el DOM del tablero, entonces la raíz es `svg`, cada celda se representa como elemento de texto y ninguna letra es una imagen. |
| RF-18 | Representar el tablero exclusivamente de forma vectorial, sin Canvas, WebGL, imágenes rasterizadas ni tablas HTML. | §3, §6, ADR-002 | Cuando se inspeccionan el tablero renderizado y el código de la capa SVG, entonces no hay `canvas`, contexto WebGL, imágenes rasterizadas ni tabla HTML usada como tablero. |
| RF-19 | Permitir la selección con ratón. | §6 | Dado un tablero en escritorio, cuando se arrastra con el ratón desde el inicio hasta el fin de una palabra, entonces la palabra se marca como encontrada. |
| RF-20 | Permitir la selección táctil precisa. | §6 | Dado un tablero en emulación táctil, cuando se desliza el dedo sobre una palabra, entonces la selección coincide con la de ratón y no hay selección desplazada. |
| RF-21 | Permitir la selección mediante teclado. | §6 | Dado el tablero enfocado, cuando se navega con flechas y se confirman inicio y fin, entonces se puede encontrar una palabra completa sin ratón. |
| RF-22 | Convertir correctamente coordenadas de pantalla a coordenadas SVG. | §6 | Dado un tablero escalado o trasladado por `viewBox`, cuando se pulsa sobre una letra, entonces la celda calculada coincide con la letra pulsada. |
| RF-23 | Permitir la selección de una palabra mediante arrastre. | §6 | Cuando se arrastra desde una celda, entonces la previsualización sigue el recorrido y, al soltar sobre una palabra válida, se registra la selección. |
| RF-24 | Permitir la selección alternativa mediante inicio y final. | §6 | Cuando se activa una celda de inicio y después una de fin alineada y válida, entonces la selección equivale a la de arrastre. |
| RF-25 | Previsualizar la trayectoria de selección. | §6 | Mientras se selecciona, entonces se muestra la trayectoria provisional; al terminar o cancelar, la trayectoria provisional desaparece. |
| RF-26 | Restringir la selección a direcciones válidas. | §6 | Cuando el puntero se desplaza fuera de una dirección permitida, entonces la selección no se extiende por direcciones no válidas. |
| RF-27 | Permitir la selección de palabras en ambos sentidos. | §6 | Dada una palabra colocada en cualquier dirección, cuando se selecciona en sentido inverso, entonces se reconoce como la misma palabra. |
| RF-28 | Resaltar de forma persistente las palabras encontradas. | §6 | Cuando una palabra se encuentra, entonces permanece resaltada con la paleta de encontradas hasta el final de la partida y se distingue también sin color. |
| RF-29 | Representar correctamente las intersecciones. | §6 | Cuando dos palabras se cruzan, entonces la celda compartida muestra una letra legible y ambos resaltados son perceptibles. |
| RF-30 | Cancelar las selecciones inválidas. | §6 | Cuando se suelta sobre una trayectoria que no corresponde a palabra, entonces se cancela la selección, no cambia el estado y se comunica el error de forma accesible. |
| RF-31 | Gestionar `pointercancel` y la pérdida de captura. | §6 | Cuando el sistema emite `pointercancel` o se pierde la captura, entonces la selección se cancela sin palabra fantasma y el juego queda en el estado anterior. |
| RF-32 | Prevenir selecciones accidentales y desplazamientos involuntarios durante el juego. | §6 | Cuando se toca o arrastra el tablero durante el juego, entonces no se produce desplazamiento de página ni selección accidental; fuera del tablero, el desplazamiento funciona. |
| RF-33 | Adaptar el tablero mediante `viewBox` sin perder precisión. | §6 | Cuando el contenedor cambia de tamaño entre 320 px y escritorio, entonces el tablero conserva proporción y precisión y las letras siguen legibles sin recorte. |
| RF-34 | Derivar la representación gráfica del estado de dominio, sin que el juego dependa del estado visual del SVG. | §6, ADR-002 | Cuando se destruye y reconstruye la vista desde el mismo estado de dominio, entonces el tablero representa lo mismo; modificar atributos del SVG no altera el estado del juego. |

### 9.3 Dificultad y modos de juego (RF-35 a RF-43)

| ID | Requisito | Origen | Criterio de aceptación observable |
|---|---|---|---|
| RF-35 | Ofrecer cinco niveles de dificultad: Principiante, Fácil, Normal, Difícil y Experto. | §7 | Cuando se abre la selección de dificultad, entonces existen exactamente esos cinco niveles, con esos nombres, y todos son seleccionables. |
| RF-36 | Hacer que cada nivel modifique de manera significativa el tablero, las direcciones permitidas, la cantidad y longitud de palabras y las ayudas disponibles. | §7 | Para la misma categoría y semilla, cuando se comparan los cinco niveles, entonces cada uno difiere de los demás en al menos una característica observable de tablero, direcciones, cantidad o longitud de palabras, o ayudas, y la tabla de parámetros está documentada. |
| RF-37 | Ofrecer el modo Clásico. | §7 | Cuando se juega en Clásico, entonces se aplican las reglas documentadas del modo y el resumen final refleja esas reglas. |
| RF-38 | Ofrecer el modo Contrarreloj. | §7 | Cuando expira el tiempo en Contrarreloj, entonces la partida termina, se muestra el resumen y no se admiten más selecciones. |
| RF-39 | Ofrecer el modo Relajado, sin presión temporal. | §7 | Cuando se juega en Relajado, entonces no existe límite temporal que termine la partida ni indicador de presión temporal. |
| RF-40 | Ofrecer un Desafío diario determinista y reproducible. | §7 | Dados la misma fecha, idioma y versión del contenido, cuando dos sesiones abren el desafío diario, entonces reciben la misma semilla, configuración y tablero. |
| RF-41 | Disponer de una política explícita de fecha, idioma y versión del contenido para el desafío diario. | §7 | Cuando se consulta la política del desafío diario, entonces define la fecha y zona horaria de corte, el idioma y la versión del contenido, y las pruebas en el límite del día respetan esa política. |
| RF-42 | Ofrecer el modo Personalizado. | §7 | Cuando se inicia una partida Personalizada, entonces se aplican exactamente las opciones elegidas y toda combinación inválida se rechaza con mensaje comprensible. |
| RF-43 | Hacer visibles las reglas y el estado temporal de cada modo. | §7 | Cuando se elige un modo, entonces la interfaz muestra sus reglas y su estado temporal antes o durante la partida. |

### 9.4 Contenido (RF-44 a RF-48)

| ID | Requisito | Origen | Criterio de aceptación observable |
|---|---|---|---|
| RF-44 | Incluir al menos doce categorías: Naturaleza, Animales, Universo, Ciencia, Tecnología, Historia, Geografía, Literatura, Arte, Música, Deportes y Gastronomía. | §7 | Cuando se abre el selector de categorías, entonces existen al menos las doce categorías nombradas y cada una es seleccionable en ambos idiomas. |
| RF-45 | Usar vocabulario real, suficiente y revisado, adecuado al idioma. | §7 | Para cada combinación admitida de categoría, idioma, tamaño y dificultad, cuando se genera una partida, entonces el diccionario dispone de palabras suficientes y ninguna es marcador, palabra de relleno ni palabra inventada; la revisión queda registrada. |
| RF-46 | Mantener los diccionarios independientes del motor y fácilmente ampliables. | §5, §7, ADR-002 | Cuando se añade una categoría o un lote de palabras como dato, entonces se juega sin modificar el motor y las pruebas de esquema aceptan el dato. |
| RF-47 | Incluir español e inglés. | §7 | Cuando se elige español o inglés, entonces interfaz y palabras objetivo usan ese idioma y todas las categorías existen en ambos. |
| RF-48 | No utilizar contenido externo sin comprobar y documentar sus condiciones de uso. | §7, ADR-003 | Cuando se incorpora contenido externo, entonces existe registro de fuente, licencia o condiciones y fecha de comprobación; sin ese registro, el contenido no se incluye. |

### 9.5 Gestión de partidas (RF-49 a RF-57)

| ID | Requisito | Origen | Criterio de aceptación observable |
|---|---|---|---|
| RF-49 | Iniciar una nueva partida. | §7 | Cuando se solicita una nueva partida, entonces se crea con la configuración vigente, progreso a cero y temporizador en el estado inicial del modo. |
| RF-50 | Pausar la partida. | §7 | Cuando se pausa, entonces el estado pasa a pausado, el tiempo deja de avanzar y la selección queda bloqueada. |
| RF-51 | Reanudar la partida. | §7 | Cuando se reanuda, entonces el tiempo restante y el progreso son los que había al pausar, sin saltos. |
| RF-52 | Reiniciar la partida. | §7 | Cuando se reinicia, entonces se aplica la semántica documentada de reinicio sin dejar palabras, tiempo ni puntuación residuales. |
| RF-53 | Guardar automáticamente la partida. | §7 | Cuando ocurre un cambio material, como palabra encontrada, ayuda, pausa o fin, entonces el estado queda guardado sin acción del usuario. |
| RF-54 | Recuperar la partida tras cerrar o recargar el navegador. | §7 | Cuando se cierra o recarga el navegador y se vuelve a abrir, entonces se recupera la misma partida: tablero, encontradas, tiempo, puntuación, ayudas, modo e idioma. |
| RF-55 | Permitir el abandono explícito. | §7 | Cuando se abandona explícitamente, entonces la partida termina como abandonada, se registra con ese resultado y no se contabiliza como completada. |
| RF-56 | Mostrar un resumen final de la partida. | §7 | Cuando termina una partida, entonces el resumen muestra palabras encontradas y totales, tiempo, puntuación, ayudas y penalizaciones, todos derivados del estado real. |
| RF-57 | Recuperarse con seguridad ante datos persistidos incompatibles o corruptos. | §7 | Dado un dato persistido corrupto o de versión incompatible, cuando se carga, entonces se descarta solo ese dato, se informa y el resto de datos y la aplicación siguen operativos. |

### 9.6 Ayudas (RF-58 a RF-61)

| ID | Requisito | Origen | Criterio de aceptación observable |
|---|---|---|---|
| RF-58 | Ofrecer pista de localización. | §7 | Cuando se pide una pista de localización, entonces se señala una posición real de una palabra no encontrada y se registra el uso. |
| RF-59 | Ofrecer revelado de una palabra. | §7 | Cuando se revela una palabra, entonces queda marcada como encontrada, se registra la ayuda y se aplica la penalización documentada. |
| RF-60 | Ofrecer la solución completa. | §7 | Cuando se pide la solución completa, entonces se muestran todas las colocaciones de la partida, se registra la ayuda y se aplica el estado final documentado para esa ayuda. |
| RF-61 | Aplicar penalizaciones coherentes cuando corresponda. | §7 | Cuando se usa cualquier ayuda, entonces la penalización es la documentada y coincide en estado, resumen y estadísticas; la partida registra que se usó. |

### 9.7 Progresión (RF-62 a RF-70)

| ID | Requisito | Origen | Criterio de aceptación observable |
|---|---|---|---|
| RF-62 | Calcular una puntuación. | §7 | Cuando se completa o abandona una partida, entonces la puntuación se calcula con la fórmula documentada a partir de eventos reales y es reproducible. |
| RF-63 | Mantener historial de partidas. | §7 | Cuando se consulta el historial, entonces contiene una entrada por partida terminada o abandonada con fecha, modo, categoría, dificultad, idioma y resultado. |
| RF-64 | Registrar mejores marcas. | §7 | Cuando se consultan las mejores marcas, entonces cada una es el máximo del historial según la dimensión documentada y el criterio de empate está definido. |
| RF-65 | Calcular el tiempo medio. | §7 | Cuando se consulta el tiempo medio, entonces es la media de las partidas completadas con tiempo, excluye las abandonadas e indica el número de partidas usadas. |
| RF-66 | Calcular la precisión de selección. | §7 | Cuando se consulta la precisión de selección, entonces se calcula con la definición documentada sobre intentos reales y coincide con el historial. |
| RF-67 | Calcular rachas. | §7 | Cuando se consultan las rachas, entonces se calculan con la definición documentada y se reinician en la condición que esa definición fija. |
| RF-68 | Ofrecer estadísticas por categoría y dificultad. | §7 | Cuando se filtran estadísticas por categoría y dificultad, entonces las cifras se obtienen del historial filtrado y una combinación sin partidas muestra ausencia de datos, no ceros inventados. |
| RF-69 | Desbloquear logros. | §7 | Cuando se cumple la condición documentada de un logro, entonces se desbloquea una sola vez, persiste y no aparece desbloqueado sin haberse cumplido. |
| RF-70 | Derivar todas las estadísticas de partidas reales. | §7 | Con un perfil recién creado, cuando se abren estadísticas e historial, entonces no existe ninguna partida, marca ni logro simulado. |

### 9.8 Personalización (RF-71 a RF-79)

| ID | Requisito | Origen | Criterio de aceptación observable |
|---|---|---|---|
| RF-71 | Permitir elegir las dimensiones del tablero. | §7 | Cuando se eligen dimensiones admitidas, entonces la partida generada tiene exactamente esas filas y columnas; las no admitidas se rechazan con mensaje. |
| RF-72 | Permitir elegir la categoría. | §7 | Cuando se elige una categoría, entonces las palabras objetivo pertenecen a su diccionario en el idioma activo. |
| RF-73 | Permitir elegir la dificultad. | §7 | Cuando se elige una dificultad, entonces la partida aplica sus parámetros documentados. |
| RF-74 | Permitir elegir la cantidad de palabras. | §7 | Cuando se elige una cantidad admitida, entonces el tablero contiene esa cantidad de palabras objetivo; una cantidad inviable se rechaza con mensaje comprensible. |
| RF-75 | Permitir una lista propia de palabras. | §7 | Cuando se introduce una lista propia válida, entonces se usa en la partida; las entradas vacías, duplicadas o con caracteres no permitidos se señalan y no se presentan como aceptadas. |
| RF-76 | Permitir elegir las direcciones permitidas. | §7 | Cuando se elige un subconjunto de las ocho direcciones, entonces el motor usa solo ese subconjunto y rechaza un conjunto vacío. |
| RF-77 | Permitir elegir la apariencia. | §7 | Cuando se elige modo claro u oscuro, entonces la interfaz cambia de apariencia y la elección persiste tras recargar. |
| RF-78 | Permitir activar y desactivar los sonidos. | §7 | Cuando se desactivan los sonidos, entonces no se reproduce ninguno y la elección persiste; la partida no depende del sonido. |
| RF-79 | Permitir elegir el idioma. | §7 | Cuando se elige español o inglés, entonces la interfaz y el contenido usan ese idioma, la elección persiste y el cambio no corrompe la partida en curso. |

### 9.9 Exportación (RF-80 a RF-84)

| ID | Requisito | Origen | Criterio de aceptación observable |
|---|---|---|---|
| RF-80 | Exportar el tablero como SVG autónomo. | §7 | Cuando se exporta, entonces se obtiene un archivo SVG que representa el tablero real y puede abrirse sin la aplicación. |
| RF-81 | Ofrecer una versión imprimible sin solución. | §7 | Cuando se solicita la versión sin solución, entonces la salida imprimible contiene el tablero y la lista de palabras y no revela las colocaciones. |
| RF-82 | Ofrecer una versión imprimible con solución. | §7 | Cuando se solicita la versión con solución, entonces la salida imprimible muestra las colocaciones reales de la partida. |
| RF-83 | Incluir la lista de palabras en las exportaciones. | §7 | Cuando se revisa cualquier exportación o impresión, entonces incluye la lista de palabras objetivo de la partida. |
| RF-84 | Hacer que los elementos exportados correspondan exactamente a la partida real. | §7 | Cuando se compara una exportación con el estado canónico, entonces letras, posiciones, colocaciones y lista de palabras coinciden sin diferencias. |

### 9.10 Presentación y layouts (RF-85 a RF-89)

| ID | Requisito | Origen | Criterio de aceptación observable |
|---|---|---|---|
| RF-85 | Componer el layout de escritorio con cabecera, título y descripción de categoría, indicadores, tablero protagonista, panel lateral, progreso, controles y accesos. | §4 | Dada una ventana de escritorio, entonces la pantalla de juego contiene cabecera con logotipo, navegación y selector de apariencia; título y descripción de categoría; indicadores de tiempo, progreso y puntuación; tablero como elemento principal; panel lateral de palabras; indicador gráfico de progreso; controles de pistas, pausa y nueva partida; acceso a estadísticas, desafíos y configuración. |
| RF-86 | Componer el layout móvil con tablero prioritario, distribución vertical, selección táctil, lista compacta, controles separados y sin desbordamiento horizontal. | §4 | Dada una ventana móvil de 320 px de ancho, entonces la distribución es vertical con tablero prioritario, lista de palabras compacta y adaptable, controles cómodos y separados, y ningún desbordamiento horizontal. |
| RF-87 | Definir una identidad visual propia según la dirección artística fijada. | §4 | Cuando se revisa la identidad, entonces existen modo oscuro con fondos azul noche, superficies diferenciadas y acentos turquesa; modo claro con fondos cálidos, tonos naturales y acentos verdes; paleta diferenciada de palabras encontradas; Fira Sans en la interfaz; Inconsolata en letras e indicadores numéricos; logotipo SVG original, favicon coherente e iconografía SVG consistente; y la revisión visual no encuentra aspecto de plantilla genérica, abuso de degradados, sombras excesivas, decoración innecesaria ni animaciones que dificulten la lectura. |
| RF-88 | Incluir microinteracciones, transiciones suaves, celebración al completar y tooltips explicativos. | §4 | Cuando se juega y se completa una partida, entonces existen microinteracciones, transiciones suaves, celebración visual de fin y tooltips explicativos, y todos respetan la preferencia de movimiento reducido. |
| RF-89 | Mostrar indicadores de tiempo, progreso y puntuación fieles al estado real, con indicador gráfico de progreso. | §4 | Cuando avanza la partida, entonces tiempo, progreso y puntuación reflejan el estado real y el indicador gráfico avanza con las palabras encontradas. |

### 9.11 Plataforma (RF-90 a RF-94)

| ID | Requisito | Origen | Criterio de aceptación observable |
|---|---|---|---|
| RF-90 | Funcionar sin registro. | §2 | Desde un navegador sin sesión, cuando se usa la aplicación, entonces todas las funciones están disponibles sin crear cuenta ni identificarse. |
| RF-91 | Funcionar sin servidor ni backend. | §2, §3, ADR-003 | Cuando se sirve la compilación, entonces no existe backend ni función de servidor y el juego funciona con archivos estáticos. |
| RF-92 | No depender de servicios externos obligatorios. | §2, §3 | Cuando se bloquean las peticiones a dominios externos, entonces la aplicación carga y se juega sin servicios externos obligatorios. |
| RF-93 | Funcionar offline como PWA. | §3 | Tras una primera carga con red, cuando se recarga sin conexión, entonces la aplicación abre y una partida puede generarse, jugarse y guardarse. |
| RF-94 | Producir un build de producción preparado para Netlify, sin despliegue público no autorizado. | §3, §13, ADR-003 | Cuando se ejecuta la compilación de producción, entonces produce un sitio estático desplegable en Netlify sin backend; no se publica sin autorización del PO. |

## 10. Requisitos no funcionales

### 10.1 Arquitectura y tecnología (RNF-01 a RNF-13)

| ID | Requisito | Origen | Criterio de aceptación observable |
|---|---|---|---|
| RNF-01 | Usar Vue 3 con Options API, TypeScript, Vite y Vitest. | §3, ADR-001 | Cuando se revisan configuración y componentes, entonces la pila es la fijada, los componentes usan Options API y las pruebas unitarias y de componente se ejecutan con Vitest. |
| RNF-02 | Usar SVG nativo, CSS moderno y variables de diseño. | §3, ADR-001 | Cuando se revisan estilos y tablero, entonces no hay framework CSS, el tablero es SVG y los valores visuales se consumen desde variables de diseño. |
| RNF-03 | Mantener el motor y las reglas de dominio independientes del framework, del DOM, de la persistencia y de la representación. | §3, §9, ADR-002 | Cuando se importan los módulos del motor y dominio en entorno Node, entonces cargan sin Vue, sin `document`, sin `window` y sin acceso a almacenamiento. |
| RNF-04 | Mantener el estado de partida en dominio y derivar la interfaz de él. | §6, ADR-002 | Cuando se prueba la interfaz con un estado dado, entonces la representación se deriva de ese estado y ningún componente decide reglas de juego. |
| RNF-05 | Prohibir Canvas, WebGL, imágenes rasterizadas del tablero y tablas HTML como sustituto de la interfaz SVG. | §3, ADR-002 | Cuando se auditan código y DOM, entonces no existe ninguna de esas representaciones en el tablero. |
| RNF-06 | No incorporar backend, cuentas, servicios cloud, bases de datos remotas ni frameworks gráficos pesados sin autorización del PO. | §3, ADR-003 | Cuando se revisan dependencias y build, entonces no hay backend, cuentas, servicios remotos ni framework gráfico pesado sin autorización registrada. |
| RNF-07 | Usar la persistencia local más sencilla que satisfaga los requisitos. | §3, ADR-003 | Cuando se revisa la solución de persistencia, entonces supera las pruebas de tamaño, restauración e integridad y su elección está documentada como la más simple suficiente. |
| RNF-08 | Evitar framework de gestión de estado, capas artificiales, buses de eventos, microservicios y sistemas de plugins sin caso de uso real. | §9, ADR-002 | Cuando se revisa el grafo de dependencias, entonces no hay framework de estado, bus de eventos, microservicio ni plugin sin justificación escrita. |
| RNF-09 | No introducir dependencias sin necesidad demostrable. | §1 | Cuando se revisa cada dependencia de ejecución, entonces tiene justificación documentada y licencia comprobada. |
| RNF-10 | Aplicar simplicidad, determinismo, eficiencia y reutilización, evitando la sobreingeniería. | §1 | Cuando se revisa el diseño, entonces no existen módulos, opciones ni abstracciones sin un caso de uso real y el motor reutiliza sus propias funciones de validación. |
| RNF-11 | Tratar la calidad funcional y visual como requisito de producto, no como prototipo. | §1, §2 | Cuando se prepara la aceptación, entonces existe evidencia visual y funcional en navegador y no quedan marcadores de prototipo en la interfaz. |
| RNF-12 | No simular funcionalidades ni presentar datos ficticios como resultados reales. | §1, §12 | Cuando se audita la aplicación, entonces ninguna función, estadística ni partida se simula, el funcionamiento offline no se finge y todo dato mostrado es trazable a una acción real. |
| RNF-13 | No dejar controles decorativos aparentes. | §12 | Cuando se audita la interfaz, entonces cada control visible ejecuta su función o se ha retirado. |

### 10.2 Accesibilidad (RNF-14 a RNF-25)

| ID | Requisito | Origen | Criterio de aceptación observable |
|---|---|---|---|
| RNF-14 | Permitir utilizar la aplicación sin ratón, con navegación completa por teclado. | §8 | Cuando se recorre la aplicación y se completa una partida solo con teclado, entonces se alcanzan todas las pantallas y controles, se seleccionan palabras, se pausa, se pide ayuda, se termina y se revisa el resumen. |
| RNF-15 | Garantizar foco visible. | §8 | Cuando se recorre la interfaz con Tab, entonces todo elemento interactivo muestra un indicador de foco perceptible. |
| RNF-16 | Ofrecer instrucciones de juego accesibles. | §8 | Cuando se abre la ayuda o la pantalla de juego, entonces las instrucciones están disponibles como texto y son alcanzables con teclado y lector de pantalla. |
| RNF-17 | Proporcionar información semántica para lectores de pantalla. | §8 | Cuando se inspecciona el árbol de accesibilidad, entonces el tablero expone su estructura y cada celda su posición, letra y estado, y la lista de palabras comunica cuáles están encontradas. |
| RNF-18 | Ofrecer alternativas a la identificación exclusivamente por color. | §8 | Cuando se revisa la interfaz en escala de grises o modo de contraste forzado, entonces selección, palabras encontradas y errores se distinguen por forma, línea, texto o información semántica. |
| RNF-19 | Alcanzar contraste suficiente, tomando WCAG 2.2 AA como referencia. | §8 | Cuando se miden los colores de ambos temas, entonces el texto cumple 4.5:1, el texto grande 3:1 y los componentes de interfaz 3:1, con medición registrada. |
| RNF-20 | Ofrecer tamaños de interacción adecuados. | §8 | Cuando se miden los objetivos táctiles en móvil, entonces ninguno queda por debajo de 24×24 CSS px, criterio AA de WCAG 2.2. |
| RNF-21 | Respetar `prefers-reduced-motion`. | §8, §4 | Cuando se emula movimiento reducido, entonces se suprimen o atenúan transiciones y celebración sin perder información. |
| RNF-22 | No depender del sonido y permitir desactivarlo. | §8 | Cuando el sonido está desactivado o no existe, entonces la partida sigue siendo comprensible y ninguna información depende solo del audio. |
| RNF-23 | Comunicar de forma accesible palabras encontradas, errores y finalización. | §8 | Cuando ocurre un hallazgo, un error de selección o el fin de partida, entonces existe un anuncio accesible y el estado se refleja en la interfaz. |
| RNF-24 | Distinguir las comprobaciones de accesibilidad realizadas de las no verificables. | §8 | Cuando se entrega el informe de accesibilidad, entonces enumera criterios comprobados con método y criterios no verificables con su motivo. |
| RNF-25 | Adaptarse sin desbordamiento horizontal y soportar ampliación. | §8, §4 | Cuando se prueba a 320 px de ancho y con zoom al 200 %, entonces no aparece desplazamiento horizontal de página ni contenido cortado. |

### 10.3 Integridad, rendimiento y compatibilidad (RNF-26 a RNF-33)

| ID | Requisito | Origen | Criterio de aceptación observable |
|---|---|---|---|
| RNF-26 | No recoger datos personales ni enviar telemetría. | §2, ADR-003 | Cuando se inspecciona el tráfico y el almacenamiento, entonces no hay envío de datos a terceros ni recogida de datos personales. |
| RNF-27 | Mantener un rendimiento aceptable y una terminación acotada. | §5, §11 | Dada la configuración máxima admitida, cuando se genera y se juega, entonces la generación termina dentro del presupuesto declarado (propuesta: 2 s en el equipo de referencia) y la interacción no queda bloqueada de forma indefinida; la medición se registra. |
| RNF-28 | Preservar la integridad de los datos persistidos. | §7, ADR-003 | Cuando se simula un cierre durante el guardado o un registro corrupto, entonces no se pierde el resto de datos ni se restaura una partida inconsistente. |
| RNF-29 | Neutralizar contenido introducido por la persona usuaria en interfaz y exportaciones. | §7, §13 | Cuando la lista propia contiene caracteres como `<`, `>` o `&`, entonces se muestra y se exporta como texto literal, sin ejecutar ni alterar el SVG. |
| RNF-30 | Internacionalizar toda la interfaz en español e inglés. | §7, §8 | Cuando se recorren las dos variantes, entonces no hay cadenas visibles sin traducir y fechas y números usan el formato del idioma activo. |
| RNF-31 | Documentar la procedencia y licencia de todo recurso externo. | §7, ADR-003 | Cuando se revisan fuentes, iconos y palabras, entonces cada recurso externo tiene fuente, licencia y fecha de comprobación, o no se incluye. |
| RNF-32 | Declarar y verificar los navegadores soportados. | §3, §11 | Cuando se entrega la verificación, entonces existe una lista de navegadores y motores soportados y se declaran los no probados. |
| RNF-33 | Hacer el determinismo y las invariantes verificables sin navegador. | §5, §11, ADR-002 | Cuando se ejecutan las pruebas del motor, entonces no requieren DOM ni framework y cubren reproducibilidad, validez y terminación. |

### 10.4 Verificación y entrega (RNF-34 a RNF-45)

| ID | Requisito | Origen | Criterio de aceptación observable |
|---|---|---|---|
| RNF-34 | Usar pruebas unitarias, de integración y de navegador según corresponda, con infraestructura proporcionada. | §11 | Cuando se revisa el plan de pruebas, entonces cada capa tiene pruebas con propósito definido y no existe infraestructura desproporcionada para el producto. |
| RNF-35 | Verificar comportamientos reales, incluida la comprobación visual en navegador. | §11 | Cuando se acepta una funcionalidad visual o interactiva, entonces existe evidencia de navegador y no solo inspección de código. |
| RNF-36 | No considerar terminada una funcionalidad por estar implementada. | §1, §12 | Cuando se cierra un requisito, entonces adjunta evidencia de su criterio de aceptación ejecutado. |
| RNF-37 | Compilar y ser desplegable como sitio estático sin defectos críticos conocidos. | §12 | Cuando se ejecuta la compilación y se sirve el resultado, entonces el sitio funciona sin backend y no quedan defectos críticos abiertos. |
| RNF-38 | Entregar la documentación y los artefactos comprometidos, conforme a las convenciones del repositorio. | §13 | Cuando se revisa la entrega, entonces existen README con instalación, ejecución y compilación, documentación de producto y arquitectura en castellano con nombres de fichero en inglés, sistema de diseño y recursos SVG, diccionarios, pruebas, ADR, evidencias e informe final. |
| RNF-39 | No desplegar públicamente ni publicar un release sin autorización expresa del PO. | §13, ADR-003 | Cuando se revisa el historial de despliegues, entonces no existe publicación pública sin autorización registrada. |
| RNF-40 | Aplicar la metodología ODD y respetar el sistema de orquestación vigente, sin mecanismos paralelos ni modificación de sus herramientas. | §1 | Cuando se revisa el proceso, entonces se inspeccionaron previamente repositorio, entorno, herramientas y skills, y tareas, delegaciones, continuidad y fricciones usan los mecanismos existentes sin haberse alterado para facilitar la prueba. |
| RNF-41 | Resolver autónomamente las decisiones técnicas reversibles y consultar al PO solo por producto, contradicción o riesgo significativo. | §1 | Cuando se revisan las decisiones, entonces las reversibles están documentadas y las consultas al PO se limitan a los casos previstos. |
| RNF-42 | No reducir el alcance unilateralmente. | §12 | Cuando se compara lo entregado con este PRD, entonces no falta ningún requisito comprometido sin decisión expresa del PO. |
| RNF-43 | Producir un informe final que separe producto y proceso y distinga hechos de valoraciones. | §14 | Cuando se entrega el informe, entonces usa los registros existentes del sistema de orquestación, no crea telemetría adicional, distingue hechos observados de valoraciones, cubre intervenciones del PO, bloqueos y causas, errores de coordinación, repeticiones, integración, pérdida de contexto, desviaciones y defectos detectados, y añade consumo de recursos solo si existen métricas fiables. |
| RNF-44 | Mantener documentadas las invariantes, los contratos y las decisiones de arquitectura. | §5, §9, §13 | Cuando se revisa la documentación técnica, entonces refleja el código y los ADR vigentes sin contradicciones. |
| RNF-45 | Calcular toda cifra de progresión desde el historial y no desde agregados divergentes. | §7 | Cuando se comparan estadísticas e historial, entonces toda cifra mostrada es reproducible a partir de las partidas registradas. |

## 11. Arquitectura y contratos entre módulos

> Esta sección fija responsabilidades, fronteras y forma de los datos que el encargo y los ADR determinan. Los nombres concretos de tipos, funciones, ficheros y firmas son una decisión abierta (`D-01`); ninguna firma de este documento se considera aprobada.

### 11.1 Restricciones fijadas

- Vue 3 con Options API, TypeScript, Vite, SVG nativo, CSS moderno con variables, PWA y Vitest (ADR-001).
- Motor y reglas de dominio puros: sin Vue, sin DOM, sin persistencia y sin representación (ADR-002).
- El estado de partida vive en dominio; la interfaz se deriva de él (ADR-002).
- Diccionarios como datos independientes del motor (ADR-002).
- Sitio estático autónomo, sin backend ni cuentas; persistencia local más sencilla suficiente (ADR-003).
- Sin buses de eventos, capas artificiales, microservicios ni plugins sin caso de uso real (ADR-002 y encargo §9).

### 11.2 Módulos y responsabilidades

| Módulo | Responsabilidad | Consume | Produce | Prohibido |
|---|---|---|---|---|
| Motor | Generar y validar tableros reproducibles | Configuración de partida, semilla, palabras candidatas, versión del generador | Tablero válido con colocaciones o error tipado | Vue, DOM, SVG, almacenamiento, red, reloj de pared, azar no sembrado |
| Reglas de dominio | Validar selecciones, puntuar, penalizar, decidir el fin y evaluar logros | Tablero, estado de partida, intento de selección, reloj inyectado | Transiciones y resultado de dominio | Persistencia, representación, Vue |
| Estado de partida | Custodiar la verdad canónica y las transiciones legales | Configuración, eventos de dominio, instantánea restaurada | Instantánea serializable y estado consultable | Generación, entrada/salida, DOM |
| Diccionarios | Aportar palabras por idioma y categoría con metadatos | — | Listas de palabras con longitud y metadatos de dificultad | Lógica de generación, estado, interfaz, red |
| Persistencia | Guardar, cargar y borrar instantáneas y preferencias | Instantánea serializable y clave de almacenamiento | Instantánea válida, ausencia de dato o error de incompatibilidad | Reglas de juego, representación |
| Interfaz y SVG | Representar el estado y capturar intención | Estado, tokens de diseño, textos internacionalizados | Eventos de intención en coordenadas de rejilla | Verdad del juego, generación, acceso directo al almacenamiento |
| i18n | Traducir y formatear la interfaz | Idioma activo y claves | Cadenas y formatos localizados | Reglas de juego, contenido de diccionarios |

La progresión no constituye un módulo separado: la puntuación, las penalizaciones y la evaluación de logros pertenecen a reglas de dominio, y las estadísticas se calculan desde el historial persistido.

### 11.3 Tipos compartidos (forma de los datos)

Los nombres son `Propuesta`; los campos son la información que el encargo exige para poder generar, restaurar, exportar y verificar.

| Tipo | Campos mínimos |
|---|---|
| `ConfiguracionPartida` | Idioma, categoría, dificultad, modo, filas, columnas, cantidad de palabras, lista propia opcional, direcciones permitidas, semilla y versión del generador |
| `Palabra` | Texto mostrado, texto normalizado, longitud y metadatos de dificultad disponibles |
| `Diccionario` | Idioma, categoría, versión del contenido y palabras |
| `Tablero` | Filas, columnas, matriz de caracteres y colocaciones |
| `Colocacion` | Palabra, celda de inicio, celda de fin, dirección y celdas ocupadas |
| `EstadoPartida` | Identificador, configuración, versión del generador, versión del contenido, tablero, estado, palabras encontradas, tiempo, puntuación, ayudas usadas e intentos de selección |
| `IntentoSeleccion` | Celda de inicio y celda de fin en coordenadas de rejilla |
| `ResultadoPartida` | Causa de finalización, palabras encontradas, tiempo, puntuación, ayudas y datos para el historial |
| `Preferencias` | Apariencia, sonido e idioma |
| `Instantanea` | Versión de esquema, estado de partida y datos necesarios para restaurarla |

### 11.4 Contratos entre módulos

- **C-01 Generación pura.** El motor es una función sin efectos: recibe configuración, semilla, palabras candidatas y versión del generador, y devuelve un tablero válido o un error tipado. No lee reloj, red, almacenamiento ni configuración global.
- **C-02 Determinismo.** La misma combinación de semilla, configuración, palabras candidatas y versión del generador produce el mismo tablero en cualquier ejecución y plataforma.
- **C-03 Frontera de diccionarios.** El motor recibe palabras ya resueltas por idioma y categoría; no conoce diccionarios ni categorías. La selección de palabras según dificultad pertenece al motor porque el encargo le atribuye esa gestión. Un diccionario no puede contener duplicados bajo la normalización vigente.
- **C-04 Validación de selección.** La interfaz envía intenciones con celdas de inicio y fin en coordenadas de rejilla, nunca en píxeles. Dominio responde con la palabra aceptada o con un rechazo motivado, aplicando direcciones permitidas y ambos sentidos.
- **C-05 Transiciones de estado.** El estado de partida solo admite las transiciones documentadas entre preparada, en curso, pausada, completada y abandonada. El tiempo avanza solo en curso; las palabras encontradas no disminuyen dentro de una partida.
- **C-06 Instantánea suficiente.** La instantánea contiene todo lo necesario para restaurar la partida exacta: configuración, semilla, versión del generador, versión del contenido, tablero, encontradas, tiempo, puntuación, ayudas, modo e idioma. Restaurar produce un estado equivalente o un error explícito; nunca una partida parcial.
- **C-07 Persistencia como puerto.** La persistencia ofrece guardar, cargar y borrar. Valida el esquema al cargar, aísla el registro corrupto o incompatible y no sobrescribe datos válidos con datos inválidos. Ningún otro módulo accede al almacenamiento directamente.
- **C-08 Representación derivada.** La capa SVG es una función del estado: celdas, encontradas, selección provisional y tema. No guarda verdad del juego. La conversión de pantalla a rejilla vive solo en la vista; el dominio solo recibe coordenadas de rejilla.
- **C-09 Exportación desde la misma fuente.** La exportación SVG y las versiones imprimibles se generan desde el estado canónico y reutilizan la misma información de tablero y colocaciones que la vista, de modo que no puedan divergir. Las variantes con y sin solución solo difieren en la visibilidad de las colocaciones.
- **C-10 Internacionalización.** Toda cadena visible de la interfaz se obtiene por clave; el idioma de la interfaz y el idioma del contenido se resuelven de forma explícita. Los componentes no contienen texto visible fijo.
- **C-11 Reloj inyectable.** El dominio no lee el reloj de pared: recibe el tiempo de una fuente inyectable, para que pausa, reanudación, contrarreloj y desafío diario sean verificables con reloj controlado.
- **C-12 Azar único.** Toda aleatoriedad del producto procede del generador sembrado. Ningún módulo usa azar no reproducible.
- **C-13 Composición sin bus.** La aplicación Vue compone los módulos mediante importaciones y propiedades; no existe bus de eventos, servicio global mutable ni registro de plugins.
- **C-14 Prohibición de ascenso.** Ningún módulo importa hacia arriba: el motor no importa dominio, persistencia ni interfaz; dominio no importa interfaz ni persistencia; interfaz no importa el interior de persistencia; i18n no importa reglas de juego.

### 11.5 Dirección de dependencias y flujo

```text
Diccionarios (datos) ──palabras──▶ Motor ──tablero──▶ Reglas de dominio
                                                        │
                                        eventos de dominio
                                                        ▼
                                                  Estado de partida
                                                   │            │
                                    instantánea    │            │ estado
                                                   ▼            ▼
                                             Persistencia    Interfaz + SVG
                                                   ▲            │
                                                   └─ restaurar ─┘
i18n ──textos──▶ Interfaz + SVG        Exportación ◀── estado canónico
```

Flujo de una partida: la aplicación resuelve idioma y categoría, el motor genera el tablero desde semilla y configuración, el estado de partida lo custodia, la interfaz lo representa y emite intentos de selección, dominio los valida y actualiza el estado, y persistencia guarda instantáneas tras cada cambio material. La exportación y la impresión leen el mismo estado que la vista.

### 11.6 Fronteras de persistencia, reloj y azar

- Persistencia: puerto local; el mecanismo concreto (almacenamiento del navegador) es `D-10`. El esquema lleva versión y validación; la recuperación ante corrupción está en `RF-57`.
- Reloj: fuente inyectable; en producción se conecta al reloj del navegador, en pruebas a un reloj controlado.
- Azar: solo el PRNG del motor, sembrado; el desafío diario deriva su semilla de fecha, idioma y versión del contenido según la política de `RF-41` y `D-11`.

### 11.7 Lo que este PRD no fija

Algoritmo de generación, PRNG, estrategia de relleno, presupuesto de intentos, fórmula de puntuación, penalizaciones concretas, límites de dimensiones y palabras, mecanismo de almacenamiento, esquema exacto de claves, herramienta de PWA, valores de tokens, formato de impresión, modelo de selección por teclado y herramienta de pruebas de navegador. Se cierran en la sección 18 con criterio de cierre y responsable.

## 12. Invariantes del motor y del estado

### 12.1 Motor

| ID | Invariante |
|---|---|
| I-01 | Todo tablero devuelto está completo: todas las celdas tienen carácter. |
| I-02 | Toda palabra colocada aparece exactamente en las celdas que resultan de su inicio, fin y dirección. |
| I-03 | Ninguna colocación sale de los límites del tablero. |
| I-04 | Toda intersección comparte el mismo carácter mostrado y normalizado. |
| I-05 | Ninguna palabra objetivo queda sin trayectoria válida en el tablero devuelto. |
| I-06 | Ninguna palabra objetivo tiene más de una trayectoria válida sin declaración explícita según la política documentada. |
| I-07 | Las direcciones usadas pertenecen al conjunto permitido por la configuración. |
| I-08 | El resultado es determinista para semilla, configuración, palabras candidatas y versión del generador. |
| I-09 | La generación termina dentro del presupuesto documentado o devuelve error. |
| I-10 | Un error de generación nunca se acompaña de un tablero parcial presentado como válido. |
| I-11 | La validez del tablero es independiente de la representación SVG. |
| I-12 | La normalización aplicada a diccionario, generación, validación y selección es la misma. |

### 12.2 Estado de partida

| ID | Invariante |
|---|---|
| E-01 | Existe una única fuente de verdad del estado; la vista no la duplica. |
| E-02 | Solo se producen transiciones documentadas; una transición ilegal se rechaza. |
| E-03 | El tiempo solo avanza en estado en curso. |
| E-04 | Las palabras encontradas no disminuyen dentro de una partida. |
| E-05 | La puntuación y las penalizaciones son reproducibles a partir de los eventos registrados. |
| E-06 | La instantánea guardada basta para restaurar la partida exacta. |
| E-07 | Restaurar una instantánea válida produce un estado equivalente al guardado. |
| E-08 | Un dato corrupto o incompatible no bloquea el resto de la aplicación ni se presenta como partida válida. |
| E-09 | Toda estadística mostrada es reproducible desde el historial de partidas. |

## 13. Criterios de aceptación globales

| ID | Criterio | Evidencia exigida |
|---|---|---|
| GC-01 | Todas las funcionalidades comprometidas están implementadas. | Matriz de trazabilidad con todos los `RF` y `RNF` verificados |
| GC-02 | El motor es determinista y verificable. | Conjuntos de pruebas de reproducibilidad, validez y terminación |
| GC-03 | El tablero es SVG real e interactivo. | Inspección de DOM y pruebas de interacción en navegador |
| GC-04 | La interfaz tiene identidad visual profesional y consistente. | Evidencia visual de ambos temas y layouts |
| GC-05 | Las partidas son completables en escritorio y móvil. | Recorrido completo en navegador con teclado, ratón y emulación táctil |
| GC-06 | No existe ningún control decorativo aparente. | Auditoría de controles |
| GC-07 | Ningún dato simulado se presenta como real. | Revisión con perfil nuevo y auditoría de estados vacíos |
| GC-08 | La persistencia y la recuperación son correctas. | Pruebas de recarga, cierre, corrupción e incompatibilidad |
| GC-09 | Las pruebas relevantes están ejecutadas y superadas. | Informe de ejecución con resultados |
| GC-10 | La aplicación compila y es desplegable como sitio estático. | Build de producción servido sin backend |
| GC-11 | No quedan defectos críticos conocidos. | Registro de defectos cerrado o declarado |
| GC-12 | Las limitaciones restantes están documentadas. | Informe final y anexo de limitaciones |
| GC-13 | El resultado es revisable y aceptable por el PO. | Aceptación explícita del PO |
| GC-14 | El alcance no se ha reducido unilateralmente. | Comparación requisito a requisito con este PRD |

## 14. Verificación

### 14.1 Matriz de verificación

| Comportamiento a demostrar (§11 del encargo) | Requisitos | Método |
|---|---|---|
| Reproducibilidad de partidas | RF-02, RF-14, RNF-33 | Unitaria de motor con semillas y versiones |
| Tableros válidos con múltiples semillas | RF-01 a RF-13 | Unitaria y de propiedades sobre lotes de semillas |
| Ausencia de palabras objetivo imposibles de encontrar | RF-07, RF-08, I-05 | Unitaria con validador independiente |
| Terminación acotada ante configuraciones difíciles o imposibles | RF-11, RF-12, I-09 | Unitaria con presupuesto y casos adversos |
| Intersecciones | RF-04, RF-29, I-04 | Unitaria de motor y de representación |
| Selecciones en las ocho direcciones e inversas | RF-03, RF-19 a RF-27 | Componente y navegador |
| Unicode y normalización | RF-09, RF-10, I-12 | Unitaria con corpus de tildes, diéresis y ñ |
| Puntuación y penalizaciones | RF-61, RF-62, E-05 | Unitaria e integración de dominio |
| Temporizador, pausa y reanudación | RF-50, RF-51, E-03 | Unitaria con reloj inyectado |
| Restauración de partidas | RF-53, RF-54, RF-57, E-06, E-07 | Integración y navegador |
| Estadísticas a partir de resultados reales | RF-62 a RF-70, E-09 | Unitaria e integración con historial |
| Desafío diario | RF-40, RF-41 | Unitaria con fecha, idioma y versión fijados |
| Exportación coherente con el tablero | RF-80 a RF-84, C-09 | Integración y comparación con estado canónico |
| Funcionamiento offline | RF-93 | Navegador con red desactivada tras primera carga |
| Interacción táctil y por teclado | RF-19 a RF-21, RNF-14 | Navegador con emulación táctil y recorrido solo con teclado |
| Adaptación responsive | RF-86, RNF-25 | Navegador a 320 px, escritorio y zoom 200 % |
| Modos claro y oscuro | RF-77, RF-87, RNF-19 | Evidencia visual y medición de contraste |

### 14.2 Límites de verificación

- Este PRD se redacta antes de la implementación: no hay código, pruebas ni evidencias ejecutadas en el repositorio en la fecha del documento.
- La disponibilidad de pruebas de navegador, emulación táctil y lector de pantalla depende del entorno; toda capacidad no disponible se declara como limitación, no se sustituye por una inspección de código.
- No está prevista una investigación con usuarios reales; la validación de uso queda limitada a la aceptación del PO y a las pruebas funcionales.
- La verificación visual debe realizarse en navegador real; una revisión exclusiva del código no satisface `RNF-35`.

## 15. Trazabilidad encargo → requisitos

| Sección del encargo | Requisitos |
|---|---|
| §1 Principios de trabajo | RNF-09 a RNF-13, RNF-40 a RNF-43 |
| §2 Producto | RF-90, RF-91, RF-92, RNF-11, RNF-26 |
| §3 Tecnología | RNF-01 a RNF-08, RF-18, RF-93, RF-94 |
| §4 Dirección artística | RF-85 a RF-89, RNF-02, RNF-19 a RNF-25 |
| §5 Motor de generación | RF-01 a RF-16, I-01 a I-12, RNF-03, RNF-33 |
| §6 Interacción SVG | RF-17 a RF-34, E-01, E-02 |
| §7 Funcionalidades | RF-35 a RF-84, E-03 a E-09, RNF-45 |
| §8 Accesibilidad | RNF-14 a RNF-25 |
| §9 Arquitectura | RNF-03 a RNF-08, sección 11, C-01 a C-14 |
| §11 Verificación | RNF-34 a RNF-36, sección 14 |
| §12 Criterios globales | GC-01 a GC-14 |
| §13 Entregables | RNF-38, RNF-39, RF-94 |
| §14 Evaluación del sistema | RNF-43, RNF-40 |
| §15 Inicio | Sección 19 y decisiones abiertas |

## 16. Riesgos y mitigaciones

| Riesgo | Efecto sobre el resultado | Probabilidad o impacto | Mitigación | Responsable |
|---|---|---|---|---|
| El motor genera tableros con palabras ambiguas o imposibles en configuraciones límite | Partidas no completables o selección injusta | Media / alto | Validador independiente, política de ambigüedad documentada, pruebas con semillas adversas | Ingeniería |
| La normalización de tildes y ñ difiere entre contenido, motor y selección | Palabras que no se reconocen o duplicados ocultos | Media / alto | Una sola función de normalización, corpus de pruebas y política documentada | Ingeniería y contenido |
| El tablero SVG pierde precisión al escalar o al convertir coordenadas táctiles | Selecciones erróneas en móvil | Media / alto | Conversión con matriz del SVG, pruebas de componente y navegador a varios tamaños | Ingeniería |
| La persistencia local crece o se corrompe | Pérdida de progreso o bloqueo | Media / alto | Pruebas de tamaño, esquema versionado, aislamiento de registros corruptos | Ingeniería |
| El desafío diario cambia según zona horaria o versión del contenido | Ventaja injusta o pérdida de confianza | Media / medio | Política explícita de fecha, idioma y versión, reloj inyectado y pruebas de límite | Producto e ingeniería |
| La accesibilidad del SVG y del teclado se resuelve tarde | Rehacer interacción | Media / alto | Modelo de teclado y semántica definidos antes de la implementación, pruebas solo con teclado | Diseño e ingeniería |
| La amplitud del alcance compromete la calidad publicable | Aceptación fallida | Alta / alto | Requisitos con evidencia, verificación continua y decisiones abiertas cerradas a tiempo | Orquestador |
| Fuentes o contenido externo sin licencia comprobada | Retirada de recursos o incumplimiento | Baja / medio | Registro de licencias y autoalojamiento de fuentes con licencia compatible | Diseño y contenido |
| No hay entorno de verificación visual o de lector de pantalla | Evidencia incompleta | Media / medio | Declarar la limitación y sustituirla por la mejor evidencia disponible, sin afirmar lo no comprobado | QA |
| La medición de éxito de uso no existe | Imposible valorar adopción | Alta / bajo para la aceptación | Declarar `UNKNOWN`; el éxito se mide por puertas de calidad, no por analítica | Producto |

## 17. Supuestos, restricciones y dependencias

| Elemento | Tipo | Enunciado | Grado | Impacto si es falso | Validación o mitigación |
|---|---|---|---|---|---|
| Encargo vigente | Restricción | El encargo literal y los ADR son la autoridad de producto | Hecho | Cambia el alcance | Revisión del PO |
| Pila disponible | Dependencia | Node, Vite, Vue 3, TypeScript y Vitest están disponibles en el entorno | Hipótesis | Bloqueo de desarrollo | Comprobación en la instalación |
| Navegadores modernos | Supuesto | Los navegadores objetivo soportan SVG, Pointer Events y service workers | Inferencia | Funciones no disponibles | Lista de soporte y pruebas (`D-17`) |
| Fuentes autoalojadas | Dependencia | Fira Sans e Inconsolata pueden incluirse con licencia compatible | Hipótesis pendiente de comprobar | Identidad tipográfica alterada u offline incompleto | Registro de licencia antes de incluirlas |
| Sin telemetría | Restricción | No se recogen datos de uso | Decisión aprobada (encargo §14; ADR-003) | Métricas de uso no medibles | Declarar `UNKNOWN` |
| Disponibilidad del PO | Dependencia | El PO puede resolver las decisiones de producto abiertas | Hipótesis | Decisiones quedan en propuesta | Lista de decisiones con propuesta por defecto |
| Entorno de navegador para QA | Dependencia | Existe acceso a navegador para pruebas reales | Hipótesis | Verificación visual limitada | Declarar la limitación |
| Persistencia local suficiente | Supuesto | El almacenamiento del navegador basta para historial y partidas | Inferencia de ADR-003 | Rediseño de persistencia | Pruebas de tamaño e integridad (`D-10`) |
| Contenido bilingüe suficiente | Supuesto | Existen palabras reales suficientes en las doce categorías y dos idiomas | Hipótesis | Categorías incompletas | Recuento y revisión por combinación (`RF-45`) |

## 18. Decisiones abiertas y preguntas

Las decisiones `D-01` a `D-21` no bloquean el inicio del trabajo: cada una tiene una propuesta por defecto y un criterio de cierre. Las marcadas como producto requieren confirmación del PO; las técnicas son reversibles y las resuelve el equipo.

| ID | Decisión | Tipo | Propuesta por defecto | Criterio de cierre |
|---|---|---|---|---|
| D-01 | Nombres, firmas y organización de ficheros de los contratos | Técnica | Nombres en español coherentes con el glosario; capas según la sección 11 | Contratos implementados y documentados sin romper C-01 a C-14 |
| D-02 | Algoritmo de PRNG y derivación de semilla | Técnica | PRNG determinista documentado, con semilla derivada explícita | Reproducibilidad idéntica en el entorno de pruebas |
| D-03 | Estrategia de colocación, presupuesto de intentos y carácter de relleno | Técnica | Colocación con reintentos y presupuesto acotado; relleno desde el alfabeto del idioma | Invariantes I-01 a I-12 verificadas y terminación acotada |
| D-04 | Dimensiones, cantidades de palabras y límites de lista propia admitidos | Producto | Rangos que quepan y sean legibles en móvil | Pruebas de viabilidad y revisión del PO |
| D-05 | Parámetros concretos de cada dificultad | Producto | Tabla que cambie materialmente tablero, direcciones, cantidad, longitud y ayudas | Prueba de diferencia entre los cinco niveles y revisión del PO |
| D-06 | Reglas detalladas de Clásico, Contrarreloj y Relajado | Producto | Clásico sin límite temporal; Contrarreloj con límite documentado; Relajado sin presión temporal | Reglas visibles y pruebas de fin de partida |
| D-07 | Semántica del reinicio | Producto | Reinicio que conserva configuración y descarta progreso | Comportamiento documentado y sin estado residual |
| D-08 | Fórmula de puntuación, penalizaciones de ayuda y estado final de la solución completa | Producto | Fórmula aditiva documentada, penalización por ayuda y cierre de partida al revelar la solución | Valores coherentes en estado, resumen y estadísticas |
| D-09 | Definiciones de precisión de selección y de racha | Producto | Precisión como selecciones válidas entre intentos; racha como días consecutivos con partida completada | Definición visible y pruebas de cálculo y reinicio |
| D-10 | Mecanismo de persistencia, esquema y migraciones | Técnica | Almacenamiento local del navegador con envoltura versionada y validación | Pruebas de tamaño, restauración, corrupción e incompatibilidad |
| D-11 | Fecha y zona horaria de corte del desafío diario y esquema de versión del contenido | Producto y técnica | Fecha local del dispositivo con zona documentada; versión del contenido explícita | Misma fecha, idioma y versión producen el mismo tablero; prueba de límite |
| D-12 | Política detallada de normalización (mayúsculas, tildes, diéresis, ñ) | Técnica y contenido | Clave normalizada única documentada; el texto mostrado conserva los caracteres originales | Corpus de pruebas y política publicada |
| D-13 | Mecanismo de i18n | Técnica | Diccionarios de claves propios, sin dependencia externa | Ambas variantes completas y sin cadenas fijas |
| D-14 | Herramienta y estrategia de PWA y actualización de caché | Técnica | Manifest y service worker sencillos, versión de caché explícita | Prueba offline y actualización controlada |
| D-15 | Tokens visuales concretos y autoalojamiento de fuentes | Diseño | Paleta derivada de la dirección artística, con contraste AA | Tokens documentados, licencias registradas y medición de contraste |
| D-16 | Origen de los sonidos | Diseño y producto | Sonidos generados o recursos con licencia comprobada | Licencia registrada y control de desactivación |
| D-17 | Herramienta de pruebas de navegador y lista de navegadores soportados | Técnica | Herramienta disponible en el entorno y lista declarada | Matriz de navegadores con resultados o limitaciones |
| D-18 | Política ante duplicados y apariciones ambiguas | Técnica | Rechazo o regeneración hasta dejar una única trayectoria por palabra | Validador y pruebas con casos ambiguos |
| D-19 | Formato de la versión imprimible | Producto y técnica | Hoja de impresión de la propia aplicación, sin dependencias | Impresión real verificada con y sin solución |
| D-20 | Modelo de selección por teclado en la rejilla | Diseño y accesibilidad | Navegación por celdas con confirmación de inicio y fin | Partida completa solo con teclado |
| D-21 | Presupuesto de rendimiento y equipo de referencia | Técnica | Generación máxima en 2 s en el equipo de referencia; interacción fluida | Medición registrada en la configuración máxima |

## 19. Plan de validación y revisión

| Área | Qué debe validar | Evidencia o acción | Responsable |
|---|---|---|---|
| Producto | Misión, alcance, modos, dificultades y prioridades | Revisión de este PRD y confirmación de las decisiones de producto abiertas | PO |
| Diseño | Identidad, layouts, temas y accesibilidad visual | Revisión visual en navegador de ambos temas y tamaños | Diseño y PO |
| Ingeniería | Contratos, viabilidad del motor, persistencia y build | Revisión de arquitectura y suites de prueba | Ingeniería |
| QA | Criterios de aceptación y criterios globales | Matriz de verificación con evidencias | QA |
| Usuarios | Necesidad y valor percibido | No planificado en el encargo; se declara como limitación | PO |

La validación humana pendiente no convierte el documento en aprobado. La aceptación final corresponde al PO tras revisar evidencias.

## 20. Registro de decisiones y changelog

| Fecha | Versión | Decisión o cambio | Estado | Responsable | Motivo |
|---|---|---|---|---|---|
| 2026-12-07 | 0.1.0 | Creación del PRD a partir del encargo literal, los ADR y el tablero | Propuesta | Agente delegado | Convertir el encargo en requisitos verificables y trazables |
| 2026-12-07 | 0.1.0 | Adoptar la arquitectura de siete módulos y los contratos C-01 a C-14 | Propuesta | Agente delegado | Fijar fronteras antes de delegar la implementación, conforme a §9 y ADR-002 |
| 2026-12-07 | 0.1.0 | Mantener abiertas las decisiones de producto y técnicas de la sección 18 | Abierta | PO y equipo | No inventar parámetros que el encargo no fija |

## 21. Mapa de evidencia y límites

| Afirmación crítica | Grado | Fuente | Localización | Límite |
|---|---|---|---|---|
| El producto, el alcance y la calidad exigida están fijados | Hecho | Encargo de producto | §1 a §15 | No incluye investigación de usuarios |
| La pila y las prohibiciones técnicas están decididas | Decisión aprobada | ADR-001 y ADR-002 | Campos `decision` | No fijan algoritmos ni estructuras |
| El producto es local, estático y sin servicios | Decisión aprobada | ADR-003 | Campo `decision` | No fija el mecanismo de persistencia |
| Existen al menos doce categorías, cinco modos y cinco dificultades | Hecho | Encargo | §7 | No fija parámetros concretos de cada modo o nivel |
| El desafío diario debe ser determinista con política explícita | Hecho | Encargo | §7 | La política concreta queda abierta (`D-11`) |
| La accesibilidad toma WCAG 2.2 AA como referencia | Hecho | Encargo | §8 | No enumera los criterios aplicables ni el método |
| El proyecto evalúa la orquestación | Hecho | Encargo | §14 | Sin métricas de proceso disponibles en este documento |
| Los segmentos de usuario son relevantes | Hipótesis | Inferencia del encargo | §2 y §4 | Sin evidencia primaria |
| El éxito de uso (adopción y retención) dispone de medición | UNKNOWN | — | — | Sin telemetría; añadirla está fuera de alcance |
| Las fuentes e iconos externos tienen licencia compatible | UNKNOWN | — | — | Debe comprobarse antes de incluirlos |

### Límites de la verificación de este documento

- No existe implementación, suite de pruebas ni build en el repositorio a la fecha de redacción; ninguna afirmación de funcionamiento está verificada.
- No se ha consultado a usuarios ni se dispone de datos de uso.
- No se han comprobado licencias de recursos concretos porque aún no se han elegido.
- La revisión de este PRD contra los artefactos futuros es obligatoria: si la implementación contradice un requisito, manda este documento o se actualiza con decisión del PO.

## 22. Cierre de preparación

```text
Estado de preparación: PARCIAL
Documento entregado: PRD completo (borrador para revisión del PO)
Fuentes inventariadas: encargo de producto literal (baraja 6bdd22d33d0e; §1–§15); ADR-001, ADR-002 y ADR-003 aceptados el 2026-12-07; AGENTS.md del repositorio; tablero tk-1 a tk-11; skills prd-cartographer y controlled-technical-spanish
Afirmaciones críticas y trazabilidad: sección 21; requisitos trazados al encargo en la sección 15
Contradicciones y UNKNOWN: no se detectan contradicciones entre encargo y ADR; UNKNOWN en evidencia de usuarios, métricas de uso y licencias de recursos aún no elegidos
Decisiones pendientes: D-04, D-05, D-06, D-07, D-08, D-09, D-11, D-16 y D-19 requieren confirmación del PO; D-01, D-02, D-03, D-10, D-12 a D-15, D-17, D-18, D-20 y D-21 son técnicas y reversibles
Validaciones necesarias: producto (PO), diseño (identidad y accesibilidad), ingeniería (contratos y viabilidad), QA (criterios y evidencias); usuarios: validación no planificada, declarada como limitación
Veredicto de la puerta de calidad: PARCIAL
```

El estado `PARCIAL` no procede de una contradicción del encargo: procede de que el producto aún no existe, no hay evidencia de usuarios ni métricas de uso, y varias decisiones de producto esperan confirmación. El alcance y los criterios sí están definidos y son verificables.
