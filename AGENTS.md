# AGENTS.md

LEXIGRID — El arte de encontrar palabras. Sopa de letras web: sin registro, sin
servidor, calidad de producto publicable. La fuente del encargo de producto es
[`docs/PRD.md`](docs/PRD.md): la prosa no puede contradecirlo.

## Qué se busca → dónde vive

| Qué se busca | Dónde vive |
|---|---|
| Producto, requisitos, alcance y criterios de aceptación | [`docs/PRD.md`](docs/PRD.md) |
| Trabajo del repositorio: crear, mover, bloquear y cerrar tareas | [`.tasks-ai/AGENTS.md`](.tasks-ai/AGENTS.md) |
| Etiquetas: tipos, estructura, ámbito y catálogo | [`.tasks-ai/CONTRATO_ETIQUETAS.md`](.tasks-ai/CONTRATO_ETIQUETAS.md) |
| Decisiones durables del proyecto | ADR en la base de `.tasks-ai/`, exportados a `docs/decisions/` |
| Servidor del tablero en segundo plano | [`serve.sh`](serve.sh) |

## Convenciones del proyecto

- Contenido documental en castellano; nombres de fichero en inglés.
- `src/` alberga motor, dominio, estado, diccionarios, persistencia e interfaz:
  la separación de capas está en la arquitectura del PRD.
- El motor de juego no conoce Vue, DOM, SVG ni persistencia; las invariantes
  viven en la documentación del motor cuando exista.
- Conventional commits; sin atribuciones a IA.

## Arrancar el tablero

@.tasks-ai/AGENTS.md — contrato y operaciones del tablero.

@.tasks-ai/CONTRATO_ETIQUETAS.md — clases y catálogo de etiquetas.

Para el servidor web del tablero: `./serve.sh` (status/stop).
