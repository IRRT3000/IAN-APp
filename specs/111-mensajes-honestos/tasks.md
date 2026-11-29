# Tareas de la Spec 111: mensajes honestos

Estado: plan APROBADO el 2026-11-29 (re-revisión: PLAN_APROBADO). Revisión: CAMBIOS_REQUERIDOS (1 bloqueante), incorporados en «Ajustes tras la revisión» de plan.md (manda). Va después de la 107 (comparte App.js y EntrenamientosView). D1–D3 son de ian.

- [x] 1. `plural.js` y los plurales.
- [x] 2. `textoExcesoKcal` en Nutrición.
- [x] 3. `siguienteAccion` con `comida-pendiente` y `kcal-alta`.
- [x] 4. La revisión semanal con una sola regla.
- [x] 5. Volumen, días pasados y un solo peso en la gráfica.
- [x] 6. `textoSemana`: «Meta cumplida · N días».
- [x] 7. `estadoAgua`: neutro desde el doble de la meta y el tope de 10 L.
- [x] 8. Año en las fechas de otro año.
- [x] 9. Tests, gate, capturas y video.

Implementado el 2026-11-29 (gate en verde: 192 suites). Notas:
- App pasa `comidasHoy={datosEstudioCargados ? comidasDeHoy.length : null}` para no sugerir «Aún no anotas comida» mientras carga.
- Fechas: también se cambiaron `ModalRutinas:40,118` y `renderizarTarjetaCambio:228` (Entrenos y Físico navegan hasta 52 semanas, así que pueden caer en otro año). Sin cambio: `etiquetaDiaSelector` y `etiquetaCeldaHeatmap` (la tira y el mapa ya muestran el año). `fechaTarjeta` (compartir) pide el encabezado sin año para no repetirlo.
- `TarjetaAgua`: la barra deja de pintarse en acento desde el doble de la meta (`cumplida={estado === 'cumplida'}`).
- Ajustes tras CODIGO_APROBADO:
  - La tarjeta «Esta semana» de Inicio dice «4 días» (y «Esta semana: meta cumplida, 4 días») con la meta alcanzada.
  - «Ver N series» tiene el nombre accesible igual al texto visible.
  - El anillo de agua de Inicio usa `estadoAgua`.
  - Siguiente acción espera a `datosCargados`.
  - Nutrición no repite el check «Meta cumplida» cuando el texto bajo la barra ya lo dice.
  - El test de CA-4 mira también el texto JSX suelto y hay un caso de 251 kg (CA-8).
  - Gate: 3047 tests.
