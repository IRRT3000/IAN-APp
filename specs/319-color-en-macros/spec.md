# Spec 319: color de dato en las barras de macros

## Por qué
En la comparación a ciegas del 2026-12-04, la versión vieja ganó «más llamativa» (4 de 6), sobre todo por el color. Las tres barras blancas de proteína, carbos y grasa no se distinguen entre sí. Arte y marketing propusieron volver a los tonos de dato apagados solo en esas tres barras. Ian lo eligió el 2026-12-04 («Las 3 + color en macros»), lo que reabre en parte la Spec 289.

## Criterios
- CA-1: En Nutrición, la barra en curso de cada macro usa su tono de dato: proteína `dato.proteina`, carbos `dato.carbohidratos` y grasa `dato.grasa`, tomados de `TOKENS.colors` (así cambian con el tema claro).
- CA-2: Al cumplir, la barra sigue en salvia (`accent`) y junto a la cifra del macro aparece un icono `check` en `accent`, oculto al lector (la etiqueta del grupo ya lleva el dato). Así cumplido y en curso se distinguen por algo más que el tono.
- CA-3: Pasarse sigue neutro: la barra queda llena en su tono de dato, con «+17 g» en `textSecondary`, sin salvia ni color de peligro (Spec 289 CA-2 y CA-4, Spec 302 CA-6).
- CA-4: Calorías y agua no cambian: blanco cálido y salvia al cumplir. Los anillos de Inicio tampoco cambian.
- CA-5: `spec289UnSoloAcento` CA-1 se actualiza a propósito: sigue prohibiendo `dato.*` en la barra de calorías y en `TarjetaAgua.jsx`, y admite los tres tonos de macros. Test nuevo `__tests__/spec319ColorEnMacros.test.js` cubre CA-1 a CA-4.
