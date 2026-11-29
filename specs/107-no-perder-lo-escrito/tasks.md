# Tareas de la Spec 107: no perder lo escrito

Estado: plan APROBADO el 2026-11-29 (re-revisión: PLAN_APROBADO). Revisión: CAMBIOS_REQUERIDOS (3 bloqueantes), incorporados en «Ajustes tras la revisión» de plan.md, que manda sobre el resto. Tests obligatorios extra: instantánea con cargas asíncronas (B1), ida y vuelta de objetivoElegido en el respaldo (B2) y reconciliación del historial (B3). Las decisiones D1–D4 son de ian.

- [ ] 1. RF-1: confirmar al salir de «Editar perfil» o de las metas (instantánea, `pedirCierre` en la X, en el primer paso y en `onRequestClose`, y el BackHandler de App).
- [ ] 2. RF-2: `trampaHistorial.js` con tests, conectado en `ModalAccesibleWeb`.
- [ ] 3. RF-3: 400 ms sin toques en la barra de pestañas tras cerrar un modal.
- [ ] 4. RF-4: reproducir y arreglar la bienvenida tras «Borrar todo».
- [ ] 5. RF-5: `objetivoElegido` y el chip marcado sin perfil.
- [ ] 6. RF-6: «Cámara» oculta en la web.
- [ ] 7. RF-7: contador «n/60» en los nombres de materia.
- [ ] 8. RF-8: orden de la sesión en los ejercicios del día.
- [ ] 9. RF-9: media de Estudio desde la primera semana con datos.
- [ ] 10. Tests y `npm run gate`.
