# Motor de generación de LEXIGRID

Documentación de las invariantes, la política y la API del motor procedural
determinista (`src/motor/`). El motor cumple `RF-01` a `RF-16` del PRD y las
invariantes `I-01` a `I-12` de su sección 12.1.

## 1. Frontera

El motor es TypeScript puro: no importa Vue, DOM, SVG, almacenamiento, red ni
reloj (`C-01`, `C-14`, `ADR-002`). Recibe palabras ya resueltas por idioma y
categoría y no conoce diccionarios ni categorías (`C-03`). No genera dificultad,
no puntúa y no persiste: la tabla de dificultades pertenece a `tk-6` y las reglas
de juego al dominio.

Superficie pública (`src/motor/index.ts`): `generar`, `generarPartida` (alias),
`validarPartida`, `buscarTrayectorias`, `normalizar`, `DIRECCIONES`,
`DIRECCIONES_OCHO`, `ErrorGeneracion`, `esErrorGeneracion`, `VERSION_GENERADOR`,
`INTENTOS_MAXIMOS_POR_DEFECTO` y los tipos de `tipos.ts`.

```ts
const partida = generar({
  filas: 12,
  columnas: 12,
  palabras: ["NIÑO", "PINGÜINO", "ÁRBOL", "CAÑÓN"],
  direcciones: [...DIRECCIONES_OCHO],
  relleno: [..."ABCDEFGHIJKLMNÑOPQRSTUVWXYZ"],
  semilla: 1234,
});
// partida.tablero.celdas, partida.objetivos, partida.semilla,
// partida.versionGenerador, partida.intentos
```

`partida.objetivos` es la misma referencia que `partida.tablero.colocaciones`:
las palabras objetivo con inicio, fin, dirección y celdas ocupadas.

## 2. Determinismo y PRNG

- PRNG propio `mulberry32` (`src/motor/prng.ts`): estado de 32 bits, aritmética
  entera con `Math.imul` y `>>> 0`, sin reloj ni estado global (`C-12`).
- La semilla de la partida se reduce a 32 bits sin signo (`semilla >>> 0`).
- Cada intento usa una semilla derivada (`derivarSemilla(semilla, intento)`,
  mezcla entera estilo murmur3), de modo que reintentos sucesivos no comparten
  secuencias correlacionadas.
- El orden de colocación es una mezcla Fisher-Yates sembrada seguida de una
  ordenación estable por longitud descendente.
- Misma semilla, configuración, palabras y `VERSION_GENERADOR` producen la misma
  partida en cualquier plataforma (`C-02`, `I-08`).

## 3. Normalización y caracteres mostrados

La política es la decisión `D-12` y su única implementación es
`src/comun/normalizacion.ts` (`I-12`), congelada para el resto del proyecto:
NFD, la ñ se protege como letra propia, se eliminan tildes y diéresis y todo se
convierte a mayúsculas. Corpus verificado: `niño → NIÑO`, `pingüino → PINGUINO`,
`árbol → ARBOL`, `ñ → Ñ`, `cañón → CAÑON`.

Reglas del tablero:

- Cada celda muestra **un** carácter original de la palabra que la escribió; la
  comparación de palabras y la búsqueda de trayectorias usan la clave
  normalizada (`RF-09`, `RF-10`).
- Una intersección exige el **mismo carácter mostrado**, no solo la misma clave
  normalizada (`I-04`). Así `ÁRBOL` conserva su tilde y no se cruza con una `A`
  sin tilde.
- El llamante entrega palabras en forma compuesta (NFC). Una palabra
  descompuesta (`n` + tilde combinable) o que se expanda al normalizar se
  rechaza con `CONFIGURACION_INVALIDA`, porque una celda solo puede mostrar un
  carácter por letra.
- El relleno se entrega en mayúsculas ya normalizadas; un carácter que no sea
  único o que cambie al normalizar se rechaza con `RELLENO_INVALIDO` (`RF-06`).

## 4. Colocación, intersecciones y relleno

1. Se validan dimensiones, semilla, direcciones, relleno, palabras y duplicados
   antes de gastar presupuesto (`RF-11`).
2. Cada intento coloca las palabras de más a menos largas. Para cada palabra se
   enumeran todas las posiciones legales de las direcciones permitidas; son
   compatibles si las celdas ocupadas conservan exactamente el carácter
   mostrado; se prefiere el máximo de intersecciones y el PRNG desempata.
3. Las celdas libres se rellenan con caracteres del alfabeto aportado.
4. Se valida el tablero completo con `buscarTrayectorias`: cada objetivo debe
   tener **exactamente una** trayectoria de celdas (`I-05`, `I-06`). Si alguna
   palabra admite otra lectura, el intento se descarta y se pasa al siguiente.

Un palíndromo leído en sentidos opuestos sobre las mismas celdas cuenta como una
sola trayectoria, porque la selección recibe las mismas celdas.

## 5. Duplicados, ambigüedad y errores

Política `D-18`: se rechazan los duplicados bajo la normalización y se exige una
trayectoria única por palabra; no se entrega una partida ambigua.

| Código | Cuándo | Acción sugerida |
|---|---|---|
| `CONFIGURACION_INVALIDA` | Dimensiones, semilla, direcciones, palabras o `intentosMaximos` mal formados; palabras vacías, con espacios o descompuestas | Corregir el parámetro indicado en el detalle |
| `PALABRA_DUPLICADA` | Dos palabras comparten la clave normalizada (por ejemplo `niño` y `NIÑO`) | Retirar una de las dos |
| `PALABRA_NO_CABE` | La palabra no cabe en ningún sentido de las direcciones permitidas | Acortarla, ampliar el tablero o permitir otra dirección |
| `RELLENO_INVALIDO` | Lista vacía o carácter que no es uno normalizado en mayúsculas | Aportar caracteres válidos |
| `GENERACION_AGOTADA` | Se agota el presupuesto de intentos sin tablero válido | Ampliar el tablero, reducir palabras o longitud, permitir más direcciones o subir `intentosMaximos` |

Todo fallo lanza `ErrorGeneracion`, que extiende `Error` y expone `codigo`,
`detalle` y `accionSugerida`. Nunca se devuelve ni se adjunta un tablero parcial
(`I-10`, `RF-13`). Los errores también son deterministas.

## 6. Terminación acotada

- El presupuesto se mide en **intentos**, nunca en tiempo de reloj (`C-01`): la
  misma entrada consume exactamente los mismos intentos.
- Por defecto `INTENTOS_MAXIMOS_POR_DEFECTO = 200`; `intentosMaximos` admite de
  1 a 1000.
- Límites de configuración: lados de 1 a 50 y como máximo 2500 celdas.
- El coste por intento está acotado por `filas × columnas × direcciones ×
  longitud de palabra × palabras`; con los límites anteriores toda ejecución
  termina (`I-09`, `RF-12`). La generación máxima admisible debe medirse en el
  equipo de referencia antes de aceptar `RNF-27` (hoy no medida).

## 7. Invariantes y pruebas

| Invariante | Dónde se verifica |
|---|---|
| I-01 tablero completo | `generacion.test.ts` › «respeta filas y columnas…»; `validacion.test.ts` › «detecta una celda vacía» |
| I-02 palabra = celdas de inicio, fin y dirección | `generacion.test.ts` › «conserva todas las palabras completas…»; `validacion.test.ts` › «detecta una celda alterada» |
| I-03 ninguna colocación sale del tablero | `validacion.test.ts` › «detecta una colocación fuera de los límites» |
| I-04 intersección con el mismo carácter mostrado y normalizado | `generacion.test.ts` › «produce intersecciones compatibles…» |
| I-05 ninguna palabra objetivo sin trayectoria | `generacion.test.ts` › «ninguna palabra objetivo queda imposible…» |
| I-06 una sola trayectoria por palabra | Igual que I-05; `validacion.test.ts` › «detecta una palabra con dos trayectorias» |
| I-07 solo direcciones permitidas | `generacion.test.ts` › «nunca usa una dirección fuera…»; `validacion.test.ts` › «detecta una dirección no permitida» |
| I-08 determinismo | `generacion.test.ts` › «la semilla N produce la misma partida dos veces»; `prng.test.ts` |
| I-09 terminación acotada | `errores.test.ts` › «una configuración imposible… sin colgarse» y «respeta el presupuesto» |
| I-10 sin tablero parcial | `errores.test.ts` › «no devuelve ninguna partida parcial» |
| I-11 validez independiente de SVG | `validacion.test.ts` completo: el validador solo usa el tablero y las colocaciones |
| I-12 normalización única | `normalizacion.test.ts` y «el motor registra la misma clave que la función única» |

Comprobación global de validez: `validarPartida(partida, direccionesPermitidas)`
recalcula cada palabra desde su inicio, fin y dirección, busca todas sus
trayectorias en el tablero y comprueba límites, direcciones, duplicados y
trayectoria única. No confía en las colocaciones declaradas para I-05/I-06.

## 8. Versión del generador

`VERSION_GENERADOR` (`src/motor/generacion.ts`) identifica el algoritmo y se
registra en toda partida (`RF-15`). Cualquier cambio que altere los tableros
debe incrementarla; reproducir una partida con otra versión no es una
reproducción válida y debe informarse (`RF-14`). La versión del generador es
independiente de la versión de la aplicación y de la versión del contenido.

## 9. Fuera de alcance

Dificultades y sus parámetros (`tk-6`), diccionarios y contenido, reglas de
dominio, puntuación, reloj, persistencia, interfaz, SVG, exportación y la
política de fecha del desafío diario. Las palabras del llamante deben ser
reales y estar resueltas por idioma y categoría; el motor no las filtra por
dificultad.
