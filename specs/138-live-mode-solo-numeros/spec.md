# Spec 138 — Campos de serie de Live Mode solo con números

## Contexto
El tester Nico (B4) vio que los campos de peso y de repeticiones (o segundos) de Live Mode aceptan letras y emoji
(«a1b2,5x😀»). Al guardar salta el error de la Spec 105a y no entra basura en el historial, pero el campo deja
escribirlas. Ian eligió «solo números» (2026-11-30).

## Comportamiento
Al teclear en un campo de serie de Live Mode, se descarta todo lo que no sea una cifra, una coma, un punto o el signo
menos.
- Coma y punto se conservan para no cambiar en silencio el número que se quiso escribir: «12,5» en repeticiones
  sigue dando el error de la 105a y nunca se convierte en 125.
- El menos se conserva por la misma razón: «-80» sigue dando error y nunca se convierte en 80.
- Con lo que queda, el peso pasa por la limpieza de la Spec 092 cuando solo tiene cifras, coma o punto (hasta
  2 decimales, con coma), igual que hoy.
- Nada más cambia: validación, mensajes, borrador y guardado quedan igual.

## Criterios de aceptación
- **CA-1.** En el peso, «a1b2,5x😀» queda como «12,5».
- **CA-2.** En repeticiones, «1e2» queda como «12» y «🔥» queda vacío. En segundos (planes), lo mismo.
- **CA-3.** «12,5» en repeticiones sigue mostrando el error al guardar. «-80» en el peso sigue mostrando el error de
  la 105a.
- **CA-4.** «82,5» y «82.5» en el peso siguen quedando como «82,5». «72,555» queda como «72,55» (Spec 092/106).
- **CA-5.** Lo que se teclea desde ahora nunca llega con letras al borrador. Un borrador viejo con letras sigue dando el error de la 105a al guardar.
- **CA-6.** Ningún test existente cambia. Hay tests nuevos en `__tests__/spec138SoloNumeros.test.js`.
