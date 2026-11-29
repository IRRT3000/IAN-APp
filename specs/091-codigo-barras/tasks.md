# Tareas — Spec 091
- [x] `expo-camera` ~58.0.14 (`EXPO_OFFLINE=1 npx expo install`), plugin en `app.json` sin micrófono, mock en `setupComponentes`.
- [x] `utils/codigoBarras.js`: GTIN, normalización (0 kcal válido, kJ, tope 900, ml, macros que faltan), escalado y textos.
- [x] `services/openFoodFacts.js`: búsqueda con caché local (50, validada, fuera del respaldo), tiempo límite y cancelación.
- [x] `nutricion/EscanerCodigo.jsx` dentro de `ModalComidaManual` (solo al crear); limpia los datos de la IA al usar un producto.
- [x] CSP de `vercel.json` con `https://world.openfoodfacts.org`.
- [x] Tests: `codigoBarras`, `openFoodFacts`, `codigoBarrasUI` (CA-1 a CA-3). `npm run gate` en verde.
- [x] Revisión de código: CODIGO_APROBADO; menores aplicados (sin `User-Agent` en web, signal cancelado antes del fetch, caché validada, test de deduplicación).
- Pendiente: probar CORS en la preview de Vercel y el escaneo en un celular; tras conceder el permiso en Ajustes hay que reabrir el escáner; 0 kcal se ve como campo vacío (se guarda 0).
