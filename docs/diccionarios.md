# Diccionarios de LEXIGRID

Contenido léxico bilingüe en doce categorías, como datos independientes del
motor (ADR-002, RF-46). Este documento describe la estructura, la política de
inclusión, la revisión del vocabulario y cómo ampliar el contenido sin tocar el
motor ni la interfaz.

## Estructura

```text
src/diccionarios/
├── catalogo.ts              # Reúne las doce categorías y sus nombres
├── index.ts                 # API de lectura: palabras y metadatos derivados
├── diccionarios.test.ts     # Invariantes de datos y API
└── datos/
    ├── nature.ts            # Naturaleza
    ├── animals.ts           # Animales
    ├── universe.ts          # Universo
    ├── science.ts           # Ciencia
    ├── technology.ts        # Tecnología
    ├── history.ts           # Historia
    ├── geography.ts         # Geografía
    ├── literature.ts        # Literatura
    ├── art.ts               # Arte
    ├── music.ts             # Música
    ├── sports.ts            # Deportes
    └── gastronomy.ts        # Gastronomía
```

Cada fichero de `datos/` exporta dos listas, `ESPANOL` e `INGLES`, de cadenas
en minúsculas. No importa nada: son datos puros. `catalogo.ts` importa las
listas y las asocia a un identificador estable y a un nombre por idioma.
`index.ts` es la única superficie pública y la única que importa la función de
normalización del proyecto.

La forma elegida —un fichero por categoría con las dos listas— mantiene cada
lote revisable por separado y permite añadir palabras sin editar el catálogo.
El catálogo solo cambia al añadir o retirar una categoría.

## API de lectura

```ts
import { listarCategorias, obtenerDiccionario } from "./src/diccionarios/index.ts";

const categorias = listarCategorias(); // id y nombre en es/en
const diccionario = obtenerDiccionario("naturaleza", "es");
```

`obtenerDiccionario(categoriaId, idioma)` devuelve:

| Campo | Origen |
|---|---|
| `palabras` | Lista del fichero de datos, con `texto`, `normalizado` y `longitud` |
| `longitudes` | Longitudes distintas presentes, ordenadas |
| `frecuencias` | Número de palabras disponibles para cada longitud |
| `version` | `VERSION_CONTENIDO`, común a todo el contenido |
| `nombre` | Nombre de la categoría en el idioma pedido |

`normalizado` se calcula con `src/comun/normalizacion.ts` (I-12): NFD, ñ como
letra propia, sin tildes ni diéresis y en mayúsculas. El texto mostrado conserva
los caracteres originales (RF-09); la clave normalizada es la que usan el motor
y la validación.

`longitudes` y `frecuencias` se derivan en cada lectura de las propias
palabras. No se mantienen a mano. `frecuencias` mide **disponibilidad de
palabras por longitud**, no frecuencia lingüística: el proyecto no usa corpus
externos (ADR-003) y no se inventa una frecuencia que no se pueda justificar.
La dificultad selecciona longitudes a partir de esta disponibilidad real.

## Identificadores y versiones

| Identificador | Categoría (es / en) |
|---|---|
| `naturaleza` | Naturaleza / Nature |
| `animales` | Animales / Animals |
| `universo` | Universo / Universe |
| `ciencia` | Ciencia / Science |
| `tecnologia` | Tecnología / Technology |
| `historia` | Historia / History |
| `geografia` | Geografía / Geography |
| `literatura` | Literatura / Literature |
| `arte` | Arte / Art |
| `musica` | Música / Music |
| `deportes` | Deportes / Sports |
| `gastronomia` | Gastronomía / Gastronomy |

Los identificadores no llevan tildes porque forman parte de la configuración de
partida. El nombre visible sí las conserva.

`VERSION_CONTENIDO` en `catalogo.ts` identifica el conjunto completo. Se
incrementa al añadir, retirar o corregir palabras, porque las partidas guardadas
y el desafío diario referencian esa versión.

## Política de inclusión

Una palabra entra en un diccionario solo si cumple todo lo siguiente:

1. **Es una palabra real** de uso común en el idioma, no un marcador, una
   invención, un acrónimo ni una abreviatura.
2. **Tiene entre 3 y 12 caracteres**, ambos incluidos.
3. **Es una palabra común en minúsculas**: nombre o adjetivo lexicalizado
   como término de la categoría. No se admiten nombres propios, gentilicios,
   marcas ni títulos de obras. Las palabras lexicalizadas de origen propio (por
   ejemplo, deportes con nombre de lugar) solo se aceptan si el uso común ya las
   trata como nombre común.
4. **Usa el alfabeto del idioma**: en español, letras de la `a` a la `z` más
   `á`, `é`, `í`, `ó`, `ú`, `ü` y `ñ`; en inglés, solo `a`–`z`. Sin espacios,
   guiones, apóstrofos, dígitos ni signos.
5. **No duplica otra entrada bajo la normalización única.** `pingüino` y
   `pinguino` serían la misma clave y solo puede quedar una.
6. **Pertenece de forma reconocible a la categoría.** Se evitan palabras
   genéricas que podrían pertenecer a cualquiera.
7. **Aporta variedad de longitud.** Cada categoría e idioma cubre las
   longitudes 3 a 12, con al menos tres palabras de 3 a 10 letras y al menos dos
   de 11 y 12.

No se usa ninguna lista de palabras de terceros. El vocabulario se redactó para
este proyecto y no arrastra condiciones de licencia externas (RNF-31, ADR-003).
Tampoco se usan diccionarios de frecuencias externos: la única frecuencia que se
publica es la derivada de los datos.

### Registro de revisión

| Fecha | Alcance | Criterios comprobados | Resultado |
|---|---|---|---|
| 2026-12-07 | Doce categorías, español e inglés | Palabras reales, longitud 3–12, alfabeto, sin nombres propios ni marcas, sin duplicados normalizados, cobertura de longitudes | Revisión léxica inicial del agente; pruebas automáticas en verde. Pendiente validación humana del vocabulario antes de la aceptación del producto |

La validación humana es deliberada: las pruebas detectan estructura, duplicados,
longitudes y caracteres, pero no pueden demostrar que una palabra sea adecuada
para el público o que no sea una marca. Esa comprobación se registra aquí.

## Capacidad y límites

El PRD no fija dimensiones máximas de tablero ni cantidades máximas de palabras
(§11.7, `D-05`). El contenido garantiza, por categoría e idioma:

- al menos **60 palabras** distintas;
- todas las longitudes de **3 a 12**;
- al menos **3 palabras** por longitud de 3 a 10 y **2** por longitud de 11 y 12.

Eso cubre cualquier configuración que pida hasta 60 palabras y combine
longitudes disponibles. No cubre una configuración que exigiera, por ejemplo,
más palabras de 12 letras de las que una categoría tiene. Si el producto fija
dimensiones o cantidades mayores, hay que subir el mínimo de la prueba y ampliar
los lotes; el motor no cambia.

## Cómo ampliar el contenido

### Añadir palabras a una categoría

1. Edita el fichero `datos/<categoria>.ts` y añade la palabra a `ESPANOL`, a
   `INGLES` o a ambas.
2. Comprueba que cumple la política de inclusión.
3. Incrementa `VERSION_CONTENIDO` en `catalogo.ts`.
4. Ejecuta las pruebas:

   ```bash
   npx vitest run src/diccionarios
   ```

5. Anota la revisión en la tabla anterior.

No hay que tocar el motor, la interfaz ni el catálogo. Las pruebas recorren
`CATEGORIAS`, así que validan el lote nuevo sin cambios.

### Añadir una categoría

1. Crea `datos/<nombre-en-ingles>.ts` con `ESPANOL` e `INGLES`.
2. Impórtala en `catalogo.ts` y añade una entrada a `CATEGORIAS` con `id`,
   `nombre.es`, `nombre.en` y las dos listas.
3. Incrementa `VERSION_CONTENIDO`.
4. Ejecuta `npx vitest run src/diccionarios` y añade la revisión al registro.

La categoría aparece automáticamente en `listarCategorias()` y en las pruebas.
El motor sigue recibiendo solo palabras ya resueltas por idioma y categoría
(C-03).

## Frontera con el motor

Este módulo no importa `src/motor/**`, Vue, el DOM ni APIs del navegador. Solo
importa `src/comun/normalizacion.ts` y sus propios datos. La selección de
palabras según dificultad pertenece al motor; aquí solo se publican las listas y
la disponibilidad por longitud.
