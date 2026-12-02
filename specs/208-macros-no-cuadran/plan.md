# Plan Spec 208
1. `src/utils/validacionComida.js`: `kcalNoCuadran(valores)` → N (kcal de los macros) si se cumple CA-1, si no null. Constantes `DESVIO_MACROS_PCT = 0.25`, `DESVIO_MACROS_KCAL = 100`.
2. `src/components/ModalComidaManual.jsx` (~242 y ~509): `const kcalOtras = !sinCalorias && !hayErrores ? kcalNoCuadran(valores) : null;` y el texto bajo los campos, junto a los otros `textoAyuda`.
3. Tests unitarios del umbral y uno del modal (texto aparece y el botón Guardar sigue activo).
