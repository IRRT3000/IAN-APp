# Tareas de la Spec 293
## Parte A
- [x] Preferencia `preferenciaVistaKcal` y cifra de kcal con toque (CA-1). Mientras se lee la preferencia se reserva el alto de la cifra (no se pinta ningún modo). El enlace «Meta» («Editar meta diaria») se conserva tal cual junto a la cifra, porque lo exigen `spec168Encabezado` y `registrarYSaltar`.
- [x] Macros en una línea (CA-2), con «+N g» (p. ej. «+17 g») sin color de error.
- [x] Agua sin caja (CA-3)
- [x] Sin `Tarjeta` en el resumen; revisión semanal fuera (CA-4). Ya va en el pie, dentro de una `Seccion` sin título (el título «Revisión semanal» lo sigue pintando el propio componente).
- [x] Tests Parte A y gate. Test nuevo: `__tests__/spec293NutricionSinCajas.test.js`.

### Tests actualizados a propósito (Parte A)
- `nutricionManualUI` («barra de progreso y textos de meta»): «de 2000 kcal» pasa a «Comiste 500 de 2000» y «de 150 g» a «40/150».
- `spec160EstadosCero` (CA-4): lo mismo; la etiqueta de la cifra pasa a «Te quedan 1500 de 2000 kcal. Toca para ver lo comido».
- `spec288TextoSinRelleno` (CA-1 y CA-2): «de N kcal» y «de N g» pasan a «Comiste X de N» y «X/N»; sin meta, la línea muestra los gramos («40 g») y su etiqueta «Proteína 40 g, …».
- `spec289UnSoloAcento` (CA-2): ya no hay barra de grasas; el exceso se comprueba en la etiqueta de `linea-macros` (sigue el «+17 g» visible).
- `tokensV3` (barras de Nutrición): sin barras de macros; quedan el agua y las kcal.
- `datosSeguros` (CA-5): sin barras de macros ya no hay salvia ni check por macro; se comprueba la línea y el «+30 g».
## Parte B
- [ ] `agruparPorMomento` y encabezados por momento con «+» (CA-5)
- [ ] Filas de comida sin caja y papelera (CA-6)
- [ ] Barra fija «Anotar comida» y hoja de opciones (CA-7)
- [x] Revisión semanal en el pie (hecho en la Parte A, por el CA-4)
- [ ] Tests Parte B y gate
