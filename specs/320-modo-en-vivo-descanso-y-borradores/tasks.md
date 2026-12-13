# Tareas 320

- [x] T0. Revisión del plan con `revisor-critico` (Sonnet) y comprobación de los bloqueantes corregidos. Dictamen `PLAN_APROBADO`.
- [x] T1. Leer `MEMORY.md` y `TROUBLESHOOTING.md` y confirmar que la rama parte de `fb77c79`.
- [x] T2. Reproducir el problema en las pruebas de CA-1 a CA-6 y corregirlo en `LiveModeModal.jsx`.
- [x] T3. Actualizar `editarEjercicioUI`, `spec120SeriesRapidas` y `spec121Superserie`.
- [x] T4. `utils/borradorSesion.js` con su tabla (CA-10).
- [x] T5. Reapertura y acción «Seguir con» en `EntrenamientosView.jsx` con pruebas de CA-7 a CA-15.
- [x] T6. Proteger los dos puntos de inicio. Comprobar lectura tardía, doble toque y fallo de borrado.
- [x] T7. Actualizar `diasPasados` y `entrenosSemanasAnteriores`.
- [x] T8. Ejecutar la suite completa y repetir la prueba que agotó tiempo. Verificar las regresiones de la revisión y el paquete Android final (CA-16).
- [x] T9. Verificar descanso y borrador de ayer en web y Expo Go. Probar la confirmación desde Rutinas y catálogo en web.
- [x] T10. Revisión de código con dictamen `CODIGO_APROBADO` después de corregir los hallazgos.
- [x] T11. Actualizar `MEMORY.md` y `TROUBLESHOOTING.md` y registrar la spec en el commit local. Próxima spec 321.

Las pruebas dirigidas incluyen `spec320DescansoYBorradores.test.js` y la entrada «Registrar → Entreno» con cambio de pestaña en `registrarYSaltar.test.js`. `avisoRecord.test.js` retoma manualmente el borrador fuera del rango de 52 semanas. `spec296SinCajasNuevas.test.js` pasó sin actualizar su lista de estilos permitidos.

### Correcciones de la revisión

- CA-18. Una relectura conserva el borrador pendiente si se abre edición o cardio durante la espera. Un borrado o una escritura en curso se asienta antes de la lectura del siguiente montaje. Si otro formulario ocupa la vista tras escribir una rutina, esta queda disponible en «Seguir con».
- CA-19. Entrenos recibe el fallo de `getItem`, muestra un aviso y bloquea los inicios de fuerza hasta una lectura correcta al volver. Los consumidores que usan la llamada original siguen recibiendo `null` ante el fallo.
- La rutina nueva toma su hora de inicio después de confirmar, cuando empieza.
- Verificación dirigida en esta rama. Pasaron 266 pruebas en 17 suites, incluidas 36 de la spec 320. Los dos archivos de producción transpilados con Babel de Expo para Android y web. ESLint dirigido y `git diff --check` pasaron.
- CA-12 y CA-17. Los botones «Empezar ejercicio», «Catálogo» y «Rutinas» respetan el candado del borrado. La apertura confirmada se completa y pasan los casos de edición y cardio durante la relectura.
- CA-15. Un borrado fallido al confirmar «Descartar» o «Salir» muestra un aviso y conserva el modo en vivo, las series y el descanso. Una edición de campo pendiente se escribe de inmediato. El reintento exitoso cierra el modo en vivo y borra el borrador.

### Verificación final

- La suite completa ejecutó 6.017 pruebas. Pasaron 6.016 en la primera ejecución y `spec128Redibujos` pasó en su reejecución aislada tras agotar tiempo. Después de las correcciones de revisión pasaron 339 pruebas en 25 suites dirigidas. La suite de Spec 320 pasó sus 42 pruebas con el último ajuste de autoguardado. ESLint y la exportación Android final pasaron.
- En web y en el emulador Android se retomó un borrador de ayer con su fecha y peso. Agregar serie dejó el temporizador apagado y marcar la serie inició el descanso. En web, el diálogo quedó encima de Rutinas, el foco llegó a «Cancelar», Escape conservó el borrador y confirmar el reemplazo abrió la rutina elegida.
