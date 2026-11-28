# Tareas — Spec 046
- [x] T1 Ancho completo, cabecera con volver y estilos (RF-1, RF-2)
- [x] T2 Encabezados de sección (RF-3)
- [x] T3 Test de UI (CA-1)
- [x] T4 `npm run gate` (CA-2)
- [x] T5 Revisión de código (Opus)
- [x] T6 Emulador (CA-3)
- [x] T7 `MEMORY.md`

## Resultado (2026-11-28)
- Plan: `CAMBIOS_REQUERIDOS` sin BLOQUEANTE (Sonnet); aplicado (velo conservado, cabecera con `TouchableOpacity`, solo tokens, test con gestos simulados).
- `npm run gate`: 69 suites, 997 tests en verde. Test nuevo `configuracionV2.test.js` (encabezado, cuatro secciones y cierre con `onCerrar`). Nota: simula Gesture Handler (sus enlaces de Worklets fallan en Jest), así que el gesto de deslizar se probó en el emulador.
- Revisión de código (Opus): `CODIGO_APROBADO`. En el emulador se vio que el panel no cubría la barra de navegación de Android (asomaba la barra de pestañas): la altura pasa a la de la pantalla solo en Android; en web e iOS sigue la de la ventana (re-revisión: primero `CODIGO_RECHAZADO` por la altura en web, corregido).
- Emulador: Configuración a pantalla completa, vuelve con el botón y con Atrás; capturas en `specs/037-rediseno-ui/capturas/fase9/` (1.0 y 130 %). Web: abre y se desplaza hasta el final sin cortes. Datos del navegador de prueba borrados; ajustes sin tocar.
- Mejora futura (revisión): títulos internos que repiten la sección («Respaldo» / «Respaldo de datos»).
