# Plan — Spec 089
1. **Lógica pura** `src/utils/gastoAdaptativo.js` (versión vigente en «Cambios tras la revisión»): constantes `DIAS_PESO 28`, `MIN_DIAS_TRAMO 14`, `MIN_PESOS 4`, `MIN_DIAS_COMIDA 10`, `PROPORCION_COMIDA 0.7`, `KCAL_DIA_COMPLETO 800`, `GASTO_MIN 1000`, `GASTO_MAX 6000`, `TOPE_CAMBIO 300`, `UMBRAL_PROPUESTA 100`.
   - `estimarGasto({ comidas, registrosPeso, hoy, metaKcal })`: tramo de pesos, kcal del tramo y pendiente por mínimos cuadrados (fechas con `sumarDias`/`diasEntre`; nunca `new Date("YYYY-MM-DD")`).
   - `metaPropuesta({ estimacion, perfil, metaActiva })`: `caloriasConObjetivo` → ±300 → `aplicarPisoKcal` → redondeo; macros con `repartoMacros` (tope 1000 g).
   - Textos: `textoGasto`, `textoDetalleGasto`, `textoFalta`; kcal sin separador de miles.
2. **Tarjeta** `src/components/nutricion/TarjetaRevisionSemanal.jsx`: props `comidas`, `perfil`, `metaActiva`, `fechaHoy`, `onMetaGuardada(meta)`. Carga los pesos con `cargarCambiosFisicos` (`vigente`). Botón con `Boton variante="secundario"`; candado con ref para no guardar dos veces.
3. **NutricionView** (>500 líneas, por rangos): renderizar la tarjeta tras la línea de media semanal cuando `fechaSeleccionada === fechaHoy`; `onMetaGuardada` hace `setMetaGuardada(guardada)` como `handleGuardarMeta`.
4. **Tests:** `__tests__/gastoAdaptativo.test.js` (CA-1, CA-2) y `__tests__/revisionSemanalUI.test.js` (CA-3) con `cargarCambiosFisicos` y `guardarMetaNutricion` simulados.
5. `npm run gate`, `tasks.md`, revisión de código, `MEMORY.md`.

## Cambios tras la revisión
- **(B1) Un solo tramo.** Pesos de los últimos 28 días hasta ayer. El tramo va del primer al último registro de ese periodo (≥ 14 días entre ambos y ≥ 4 registros). Las kcal se promedian solo sobre los días del tramo (del primero incluido al último excluido), y hacen falta ≥ 10 días completos y ≥ 70 % de los días del tramo.
- **(B2) Sin el retraso de la tendencia.** El cambio de peso sale de la pendiente por mínimos cuadrados de los pesos crudos del tramo (kg/día × días del tramo), que no arrastra el retraso de la media exponencial y amortigua un registro ruidoso. Limitación documentada en la spec: con pocos registros el gasto puede variar ±200 kcal; por eso se exigen 4 pesos.
- **(B3) Ajuste y piso de la app.** Se extrae de `detalleMetaNutricional` la función `caloriasConObjetivo({ objetivo, ritmo, gasto, basal, sexo, menor })` (ritmo o %, topes sobre el gasto que se le pasa, piso de 1500/1200 y basal que solo frena déficits, redondeo a 10 y 800–8000) y se usa con el gasto medido; `detalleMetaNutricional` la llama igual (sin cambios de resultado). Orden: `caloriasConObjetivo(gasto medido)` → tope de ±300 frente a la meta activa → piso otra vez (`aplicarPisoKcal`, gana siempre) → redondeo y 800–8000. Menores de edad: sin propuesta.
- **Macros.** `repartoMacros({ peso, objetivo, preferencia, calorias })` (extraído también de `detalleMetaNutricional`): proteína por g/kg fija, grasa ≥ 25 %, el resto carbohidratos; nunca pasan de 1000 g. Así no se usa `reescalarMacros` y no hay caso de base 0.
- **Días incompletos:** completos = kcal ≥ max(800, 50 % de la meta activa). La nota «Funciona mejor si registras todo lo que comes» se mantiene.
- **Meta propia.** El botón dice «Usar 2300 kcal como meta» y debajo «Pasará a ser tu meta propia; puedes volver a la automática en Editar meta».
- **Sin botón:** con diferencia < 100, «Tu meta ya encaja con tu gasto real.»; sin perfil completo o menor, solo el gasto.
- **Pesos.** La tarjeta carga al montar; Nutrición se monta de nuevo al entrar en la pestaña (`key={vistaActiva}`), así que un peso nuevo se ve al volver. Mientras carga no se pinta nada.
- **Textos:** los días reales del tramo; kcal sin separador de miles, como el resto de Nutrición (la spec se corrige: «2450 kcal»).
- **Anuncio y háptico** en el padre (`onMetaGuardada`), como `handleGuardarMeta`.
- **CA-3** suma: doble pulsación, fallo al guardar y perfil incompleto. **CA-2** suma: menor de edad. **CA-1** suma: hoy excluido en comidas y pesos, y tramo de kcal alineado.
