# Informe de accesibilidad — LEXIGRID

Fecha: 2026-12-08. Alcance: RNF-14 a RNF-25 del PRD (§10.2), con WCAG 2.2 AA
como referencia. Criterio de forma: RNF-24; toda comprobación hecha se acompaña
de su método y toda ausencia se declara con su motivo.

## 1. Entorno y métodos

| Recurso | Uso |
|---|---|
| Vitest + jsdom (Node) | Pruebas de componente, estructura del DOM y reglas CSS nominales. jsdom no calcula layout, foco nativo ni estilos resueltos. |
| Chromium headless, sesión `playwright-cli` | Recorrido real con teclado, medidas de cajas, estilos resueltos, árbol de accesibilidad, contraste forzado y movimiento reducido. Viewport 320×800 y 160×800 (proxy de ampliación). |
| `src/interfaz/contraste.ts` + `tema.test.ts` | Fórmula WCAG 2.2 y medición de las parejas de tokens de ambos temas. |
| `npm run typecheck`, `npm run test`, `npm run lint` | Puertas del repositorio: sin errores; 26 ficheros y 389 pruebas verdes. |

La verificación en navegador se hizo sobre el servidor de desarrollo local
(`http://localhost:5173`), sin datos personales y con almacenamiento local
limpiado al inicio. Las capturas quedaron fuera del repositorio, en
`/tmp/opencode/`.

## 2. Resultado por criterio

Los resultados de esta sección y las mediciones siguientes corresponden a la
versión examinada en el recorrido original; no acreditan el rediseño actual.
RNF-16 ha sido retirado por decisión del PO.

| Criterio | Estado | Comprobación y método | Evidencia |
|---|---|---|---|
| RNF-14. Uso completo sin ratón | Verificado | Prueba de componente del recorrido completo y recorrido real en Chromium con `Tab`, flechas, `Enter` y `Espacio`: pausa, reanudación, ayuda, selección de palabras, fin y resumen. | `App.accesibilidad.test.ts`; sesión de navegador del §3. |
| RNF-15. Foco visible | Verificado | Reglas `:focus-visible` con contorno de 2 px y medición del estilo resuelto al tabular. | `App.vue` (`.boton`, `.tablero`, `.instrucciones summary`, `.configuracion`); botones, tablero, resumen y campos de configuración con `outline: 2px solid`. |
| RNF-16. Instrucciones accesibles | Retirado | El PO ha retirado el requisito; el despliegue ya no forma parte de la interfaz. | `docs/PRD.md`, RNF-16. |
| RNF-17. Información semántica | Verificado | Cada celda `<text>` lleva `aria-label` con fila, columna, letra y estado; el árbol de accesibilidad del navegador expone esos nombres. La lista de palabras marca las encontradas con icono y texto oculto. | `App.accesibilidad.test.ts`; instantánea de accesibilidad del §7. |
| RNF-18. Alternativas al color | Verificado | Encontrado, provisional, pista y cursor difieren por subrayado sólido, doble, punteado y contorno discontinuo; con contraste forzado emulado el subrayado se mantiene. | `App.accesibilidad.test.ts`; `App.vue`; navegador: `text-decoration-line: underline` con `forced-colors: active`. |
| RNF-19. Contraste | Verificado | Fórmula WCAG 2.2 sobre los tokens: 12 parejas de texto por tema (24 mediciones) a ≥ 4.5:1 y 1 pareja de componente por tema (2) a ≥ 3:1. Medición adicional de valores resueltos en navegador. | `tema.test.ts`; §4. |
| RNF-20. Tamaños de interacción | Verificado | Reglas CSS nominales mínimas y medida real de cajas en Chromium a 320 px. | `App.accesibilidad.test.ts`; §5: mínimo 24×24, botones 44×44. |
| RNF-21. `prefers-reduced-motion` | Verificado | Tokens de duración a cero y alternativa estática; en navegador con movimiento reducido la celda queda `transition-property: none`. | `tema.css`; `App.vue`; `App.vistas.test.ts`; navegador: `--lexi-duracion-micro: 0.01ms`. |
| RNF-22. Independencia del sonido | Verificado | El estado y las reglas no dependen del audio; el sonido se desactiva y su preferencia persiste. | `sonido.test.ts` y pruebas de vista existentes; el recorrido del §3 se completó sin sonido. |
| RNF-23. Comunicación accesible | Verificado | Región `aria-live="polite"` para hallazgo y error, y `aria-live="assertive"` para el fin; mensajes derivados del estado. | `App.accesibilidad.test.ts`; navegador: «Palabra rata encontrada. 2 de 6.» y «Partida completada. 6 de 6 palabras.». |
| RNF-24. Distinguir comprobado de no verificable | Verificado | Este informe enumera ambos grupos con método o motivo. | §2, §3–§7 y §8. |
| RNF-25. 320 px y ampliación | Verificado (320 px real; 200 % por proxy CSS) | Medición real sin desbordamiento horizontal a 320 px y a 160 px (ancho CSS equivalente al 200 % sobre 320), con reflujo de cabecera bajo 304 px. | Navegador: 320/320 y 160/160 de `scrollWidth/clientWidth`; capturas móvil y zoom. |

## 3. Recorrido completo solo con teclado (RNF-14)

Partida real de 10×10 con 6 palabras, jugada en Chromium sin ratón:

1. Cinco `Tab` recorren apariencia, configuración, desafío, progresión e
   instrucciones. `Enter` abre el despliegue y el texto completo queda visible.
2. `Tab` llega al tablero (`role="application"`, contorno de 2 px) y a los
   controles. `Enter` sobre «Pausar» muestra «Partida en pausa»; `Tab` alcanza
   «Reanudar» y `Enter` continúa la partida.
3. `Tab` alcanza «Revelar»; `Enter` resuelve una palabra y la región viva anuncia
   «Palabra lobo encontrada. 1 de 6.».
4. Con el tablero enfocado, flechas, `Enter` y `Espacio` seleccionan las cinco
   palabras restantes. Cada hallazgo se anuncia: «Palabra rata encontrada. 2 de
   6.» … «Palabra mula encontrada. 6 de 6.».
5. Al completar, el diálogo de resumen recibe el foco y anuncia en modo
   asertivo «Partida completada. 6 de 6 palabras.».
6. `Tab` y `Enter` activan «Nueva partida»; el diálogo desaparece, el progreso
   vuelve a 0 de 6 y el foco queda en el control estable.

El mismo recorrido de selección, pausa y fin se comprueba sin navegador en
`src/interfaz/App.accesibilidad.test.ts`; el detalle de teclado del tablero ya
estaba cubierto por `App.interaccion.test.ts`.

## 4. Contraste medido (RNF-19)

`tema.test.ts` mide todas las parejas de tokens de ambos temas. Valores
resueltos en navegador (ratio calculado con la misma fórmula WCAG):

| Pareja | Claro | Oscuro | Umbral |
|---|---|---|---|
| Texto / fondo | 13.82:1 | 15.96:1 | 4.5:1 |
| Texto / superficie | 12.44:1 | 14.20:1 | 4.5:1 |
| Letra / superficie del tablero | 10.92:1 | 13.10:1 | 4.5:1 |
| Encontrada / superficie | 5.48:1 | 11.20:1 | 4.5:1 |
| Provisional / superficie | 5.85:1 | 12.68:1 | 4.5:1 |
| Foco / fondo | 6.14:1 | 11.16:1 | 4.5:1 |
| Relleno de progreso / pista | 4.13:1 | 7.78:1 | 3:1 |

El foco sobre superficie y las cuatro variantes de encontrada también se miden
en `tema.test.ts`; ninguna pareja queda por debajo de su umbral.

## 5. Tamaños de interacción (RNF-20)

Reglas nominales mínimas: botones 2.75 rem de alto, botón de icono 2.75 rem de
ancho, botón en línea y resumen 1.5 rem, casillas y opciones 1.5×1.5 rem. Con
base de 16 px, el mínimo es 24×24 CSS px. Medición real en Chromium a 320 px:

| Control | Medida |
|---|---|
| Botones de cabecera y de partida | 44×44 px de alto mínimo; anchos de 83 a 288 px |
| Resumen «Cómo jugar» | 288×24 px |
| Casillas y botones de opción | 24×24 px |
| Selectores | 223×32 px |
| Campos numéricos | 223×30 px |
| Área de texto | 223×81 px |

## 6. 320 px y ampliación (RNF-25)

- 320×800: `scrollWidth = 320`, `clientWidth = 320`. La cabecera ocupa una fila
  (57 px), el tablero fluye al ancho disponible y la lista de palabras pasa a dos
  columnas.
- 160×800, ancho CSS equivalente al 200 % de zoom sobre 320: `scrollWidth = 160`,
  `clientWidth = 160`. La cabecera refluye a dos filas (149 px) y no hay recorte
  ni desplazamiento horizontal.
- La prueba de reglas de `App.accesibilidad.test.ts` vigila que no haya anchos
  fijos mayores que 320 px, que no se use `overflow-x: hidden` como parche y que
  la cabecera se repliegue bajo 304 px.

## 7. Semántica del tablero (RNF-17)

Cada `<text>` del SVG lleva `aria-label` con la forma «fila 3, columna 4, letra
N, encontrada»; los estados se acumulan (cursor, selección provisional, pista y
encontrada). Se eligió `aria-label` por celda y no un `<title>` hijo porque el
`<title>` altera el contenido textual del elemento y la lectura directa de las
letras; el nombre accesible cumple la misma función sin duplicar texto visible.
En el árbol de accesibilidad de Chromium cada celda aparece como nodo con ese
nombre, y `aria-activedescendant` sigue apuntando a la celda del cursor.

## 8. No verificado (RNF-24)

| Elemento | Motivo |
|---|---|
| Lector de pantalla real (NVDA, JAWS, VoiceOver, TalkBack) | No disponible en el entorno. La instantánea del árbol de accesibilidad y las etiquetas ARIA no equivalen a la locución real de un producto de apoyo. |
| Alto contraste real del sistema operativo | Solo se emuló `forced-colors: active` en Chromium; no se probó la combinación de un SO y un navegador reales. |
| Zoom real del 200 % | Se usó un viewport CSS de 160 px como equivalente de reflujo; no se accionó el control de zoom del navegador. |
| Táctil en dispositivo físico | Sin dispositivo ni emulación táctil de hardware; la interacción táctil se cubre con pruebas de eventos de puntero, no con un dedo real. |
| Navegadores distintos de Chromium | Firefox y Safari no se probaron; la aplicación de `text-decoration` y `stroke` sobre texto SVG puede variar entre motores. |
| Auditoría automática externa (axe, Lighthouse) | No ejecutada; la evidencia es la suite del proyecto y la medición directa en Chromium. |
| Parpadeo de `aria-activedescendant` en móvil real | El cursor de celda mantiene el atributo, pero el parpadeo solo puede observarse con un lector de pantalla real en un dispositivo móvil. |

## 9. Riesgos residuales

- La semántica por celda depende de que el producto de apoyo exponga el nombre
  de elementos SVG `<text>`; la comprobación con lector real queda pendiente.
- Las alternativas de forma usan `text-decoration` y `stroke`; su equivalencia
  visual en todos los motores no se ha medido fuera de Chromium.
- Bajo 304 px la cabecera ocupa dos filas para evitar desbordamiento; es una
  decisión de reflujo, no una pérdida de contenido.

## 10. Referencias

- `docs/PRD.md` §10.2 (RNF-14 a RNF-25).
- `src/interfaz/App.accesibilidad.test.ts`: semántica, formas, instrucciones,
  anuncios, tamaños y recorrido completo.
- `src/interfaz/App.interaccion.test.ts`: teclado, puntero y cancelación.
- `src/interfaz/tema.test.ts` y `src/interfaz/contraste.ts`: contraste.
- `src/interfaz/App.vistas.test.ts`: progreso, celebración y movimiento reducido.
- `src/interfaz/textos.ts`: textos accesibles en español e inglés.
