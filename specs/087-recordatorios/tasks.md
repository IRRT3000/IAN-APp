# Tareas — Spec 087
- [x] T1. `expo-notifications` ~58.1.9 (`EXPO_OFFLINE=1 npx expo install`) y plugin en `app.json` (solo aplica a un APK nuevo).
- [x] T2. `utils/recordatorios.js` (hora habitual, plan) + tests (CA-1).
- [x] T3. `services/recordatorios.js` con cola única, canal antes del permiso y preferencia saneada + tests (CA-2).
- [x] T4. `utils/useRecordatorios.js` en `App.js` (solo dispara; datos frescos) + test.
- [x] T5. `configuracion/SeccionRecordatorios.jsx` en Configuración (no en web) + tests (CA-3).
- [x] T6. `npm run gate`: 1653 tests, sin snapshots cambiados (la sección se pinta tras leer la preferencia) (CA-4).
