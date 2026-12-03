# Ronda de testers 20261202 (noche)
- Rama: claude/project-thread-apyu20. Commit base: f00ef44
- Hora límite: 08:00 México (14:00 UTC). Máx. 4 rondas, 5 specs por ronda, 12 subagentes de testers por ronda.
- IA: simulada (Ian no dejó clave). Llamadas reales: 0.
- Pendiente de antes: 273b modo corporal con implemento ≠ Corporal (decisión conservadora: precargar 0 kg).
## PENDIENTE-IAN
- R3-2: botones de IA sin clave se ven activos (decisión de la Spec 167). ¿Añadir una pista visible? (propuesta 7)
- R3-7: proponer subir peso a quien ya sube cada sesión (propuesta 8, cambia el CA-3 de la 271)
- R3-15: Estudio activado por defecto para usuarios de fitness (propuesta 10)
- No se pudo consultar a dis-ux (sin herramienta Agent en esta sesión); los ux se decidieron con sus criterios (esfuerzo S/M sobre algo que ya existe).
## Rondas
- IA: clave recibida 04:11 UTC (en ~/.ixn/gk, fuera del repo); se usa desde la ronda 4. Borrar al cerrar.
- Ronda 3, pasos 5-6 (specs escritas, sin implementar): 274 metas de menores y pesajes (R3-29, R3-30, R3-5); 275 una sola sugerencia (R3-1, R3-3, R3-4, R3-8, R3-10, R3-20; etapas a/b); 276 comidas (R3-17, R3-18, R3-14); 277 constancia y alta (R3-6, R3-21, R3-19); 278 plan y textos (R3-32, R3-9). Sin verificar y para la ronda siguiente: R3-22, 23, 24, 26, 28, 31, 34, 35, 36. Siguiente: revisión del plan de cada spec.
## Ronda 3
- Testers: Andres, Diego, Nico, Sofia (informes en `informes/r3/`, con capturas y scripts).
- Notas: 38 hallazgos (R3-1 a R3-38). 17 arreglados en 5 specs; 4 planificados (R3-2, 12, 13, 15, 33: ideas o decisión de Ian); 4 descartados (R3-7, 16, 25, 27); 3 no concluyentes (R3-11, 37, 38); 9 pendientes de verificar para la ronda siguiente (R3-22, 23, 24, 26, 28, 31, 34, 35, 36). Ninguno atascado.
- Specs y hallazgos:
  - 274 metas de menores y pesajes: R3-29 (bloqueante), R3-30, R3-5. Commit 3654637.
  - 275 una sola sugerencia: R3-1, R3-3, R3-4, R3-8, R3-10, R3-20. Commit a5c67d1 (falta la revisión visual a 320 px anotada en su tasks.md).
  - 276 comidas: R3-17, R3-18, R3-14. Entró en el commit 84f040b (junto a la 277).
  - 277 constancia y alta: R3-6, R3-21, R3-19. Commit 84f040b.
  - 278 plan y textos de entreno: R3-32, R3-9. Commit 27959b5.
- Gate al cerrar: 1 test roto por la 276 (`nutricionManualUI`, CA-1: 350 kcal con solo proteína pedía confirmación). Arreglo mínimo, opción (b) de su tasks.md: `macrosImposibles` solo cuenta «la mitad o menos» con los tres macros escritos. Sin tocar tests. Va en el commit «Ronda 3 de testers: informes y progreso».
