# Decisión de paleta — IXN v3

> 2026-11-28, 12:55 UTC. El dueño eligió la **paleta 1, «Grafito y salvia»**, entre las 4 de `paletas-referencia.md` (vista previa en `paletas-preview.html` y en `capturas/paleta-1.png`). Había rechazado antes la propuesta de un color brillante por área.

## La paleta
Es monocroma en gris cálido, con un único acento verde salvia apagado y los macros en tonos tierra de baja saturación. Sigue la regla 60-30-10: 60 % negro y superficies grafito, 30 % texto y grises cálidos, 10 % salvia y tonos de dato.

| Rol | Hex | Contraste sobre #000 / superficie 1 |
|---|---|---|
| Fondo | `#000000` | — |
| Superficie 1 (tarjetas) | `#121211` | — |
| Superficie 2 (elevada, modales, campos) | `#1C1B19` | — |
| Borde | `#2B2A27` | 1,46 / 1,31 (decorativo) |
| Texto 1 | `#EDEBE6` | 17,63 / 15,73 |
| Texto 2 | `#A9A6A0` | 8,65 / 7,72 |
| Texto 3 | `#8A8780` | 5,86 / 5,23 |
| Acento (salvia) | `#9DB89A` | 9,76 / 8,71 |
| Texto sobre el acento | `#0E120E` | 8,78 sobre el acento |
| Proteína | `#C2B391` | 10,15 / 9,06 |
| Carbohidratos | `#93A7AA` | 8,35 / 7,45 |
| Grasa | `#BE9C8E` | 8,34 / 7,44 |
| Agua | `#8FADBD` | 8,88 / 7,93 |
| Meta cumplida | `#B3D1A8` | 12,60 / 11,25 |

## Reglas de uso (de la investigación)
- Un solo acento: la salvia marca lo principal (la acción principal y el progreso de calorías). No se reparte por toda la pantalla.
- Los tonos de dato (proteína, carbohidratos, grasa y agua) van **solo en datos**: barras, segmentos, leyendas y anillos. Nunca en fondos grandes.
- Ningún dato depende solo del color: siempre lleva su etiqueta, su cifra y su unidad, y los macros llevan leyenda.
- El error (rojo) y el aviso no forman parte de la paleta de áreas: se mantienen como estados, desaturados para que encajen.

## Pendiente (ronda 1 del grill-me)
Falta saber si «meta cumplida» usa la salvia clara `#B3D1A8` (como en la vista previa), si el botón principal pasa de blanco a salvia, y cómo se aplica a Entrenos, Físico y Estudio. Hasta tener las respuestas de Q2 a Q7, la Spec 074 queda en borrador.
