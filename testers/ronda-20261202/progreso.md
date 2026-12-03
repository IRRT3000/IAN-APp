# Ronda de testers 20261202 (noche)
- Rama: claude/project-thread-apyu20. Commit base: f00ef44
- Hora límite: 08:00 México (14:00 UTC). Máx. 4 rondas, 5 specs por ronda, 12 subagentes de testers por ronda.
- IA: simulada (Ian no dejó clave). Llamadas reales: 0.
- Pendiente de antes: 273b modo corporal con implemento ≠ Corporal (decisión conservadora: precargar 0 kg).
## PENDIENTE-IAN
- R3-2: botones de IA sin clave se ven activos (decisión de la Spec 167). ¿Añadir una pista visible? (propuesta 7)
- R3-7: proponer subir peso a quien ya sube cada sesión (propuesta 8, cambia el CA-3 de la 271)
- R3-15: Estudio activado por defecto para usuarios de fitness (propuesta 10)
- R3-31: ¿una caminata cuenta como día de entreno para la meta semanal? (propuesta 19; la Spec 143 cuenta con ello)
- R4-13: aviso de meta de kcal muy baja para adultos, y su umbral (propuesta 14)
- Spec 283: en «Editar perfil», «Peso de hoy» pasa a ser el peso actual y el del alta queda fijo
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
- Ronda 4, pasos 5-6 (specs escritas, sin implementar; dis-ux consultado para los ux): 279 próxima sesión (R4-1, R4-2, R4-3); 280 entreno en vivo (R4-4, R4-27, R3-23, R3-26); 281 consejo y resumen con IA (R4-5, R4-7, R4-17); 282 semana y constancia (R4-8, R4-9, R4-10, R3-22); 283 metas y perfil (R4-11, R4-14, R4-15, R4-16). Verificados sin hueco, para la ronda siguiente: R3-24, R3-28, R3-31 (Ian), R3-34, R3-35, R3-36, R4-6, R4-21, R4-24. Planificados: R4-12, 13, 26, 33, 34 (propuestas 14-18). Sin verificar: R4-18 a R4-20, R4-22, R4-23, R4-25, R4-28 a R4-32. Siguiente: revisión del plan de cada spec.
## Ronda 4
- Testers: Mateo, Raul, Sofia, Valeria (informes en `informes/r4/`, con capturas y scripts). IA real con la clave de Ian.
- Notas: 35 hallazgos (R4-1 a R4-35). 15 arreglados en 5 specs, más R3-22, R3-23 y R3-26 de la ronda 3; 5 planificados (R4-12, 13, 26, 33, 34: propuestas 14-18); 3 verificados sin hueco (R4-6, 21, 24); 1 descartado (R4-35, entorno); 11 pendientes de verificar (R4-18 a 20, 22, 23, 25, 28 a 32). Ninguno atascado.
- Specs y hallazgos:
  - 279 próxima sesión: R4-1, R4-2, R4-3. Commit 78de8ff.
  - 280 entreno en vivo: R4-4, R4-27, R3-23, R3-26. Commit 3ae98b5.
  - 281 consejo y resumen con IA: R4-5, R4-7, R4-17. Commit 60b94ec.
  - 282 semana y constancia: R4-8, R4-9, R4-10, R3-22. Commit 76ebc4c.
  - 283 metas y perfil: R4-11, R4-14, R4-15, R4-16. Commit 7628445.
- Gate al cerrar (incluye la 276 revisada): verde, 341 suites y 5322 pruebas; lint y escaneo de secretos del bundle limpios. Sin arreglos extra.
