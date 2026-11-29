# Tareas de la Spec 106: números fiables y en el mismo formato

Estado: plan escrito y APROBADO el 2026-11-29 (re-revisión: PLAN_APROBADO). La revisión pidió CAMBIOS_REQUERIDOS (1 bloqueante), que ya están en «Ajustes tras la revisión» de plan.md y mandan sobre el resto. Las decisiones D1–D4 son de ian, del grill-me de las 15:08 UTC.

- [ ] 1. Utilidades puras con sus tests:
  - `formatoNumero.js` (`formatearDecimal` y `formatearPesoSerie`);
  - `formatoHora.js` (`formatearHora24`, `formatearHora24DeValores` y `horaParaMostrar`);
  - `pesoActual.js` (`pesoActualConocido` y `hayPesoRegistrado`);
  - `textoCreadoRespaldo`.
- [ ] 2. Un solo rango de peso de 20 a 300 kg en `evolucionPeso`, `validacionAlta`, el onboarding y `sanitizarPesoKg`, y cardio con un tope de 720 minutos y mensajes armados desde las constantes.
- [ ] 3. Campos: «Anotar peso» sin quitar el signo y con el error de formato, «Otro» de Estudio con `maxLength` 5 y la serie con 2 decimales y coma.
- [ ] 4. Un solo peso actual en Físico, en «Anotar peso» y en Configuración, con la prop `cambiosFisicos` desde `App.js`.
- [ ] 5. Horas en formato de 24 h: la báscula sin AM/PM, los registros nuevos, la conversión de los viejos al mostrarlos y el resumen de Estudio.
- [ ] 6. Coma decimal en todos los textos de la sección 3 del plan. Peso de la serie, récord y volumen con 2 decimales.
- [ ] 7. Fecha del respaldo legible.
- [ ] 8. Ajustar los tests y los snapshots, y pasar `npm run gate`.
- [ ] 9. Verificar en la web con Playwright y grabar el video.
