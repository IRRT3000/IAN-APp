# Spec 085: Compartir el entreno del día como imagen

> Redactada por Claude Code el 2026-11-28. Idea S del documento de ideas («imagen para compartir al acabar»). Sin servidor ni cuentas: se comparte una imagen con el menú del sistema.

## 1. Problema
IXN no da al usuario nada que enseñar. Las apps de referencia (Hevy, Strava) crecen porque la gente comparte su sesión. Sin feed social, la alternativa que encaja con una app local es una imagen.

## 2. Requerimientos
- **RF-1. Resumen puro.** `utils/tarjetaCompartir.js` → `resumenParaCompartir({ registros, idsRecord, racha })` devuelve: el número de ejercicios, de series y el volumen (peso × reps, como el resumen del día); hasta 6 filas con el nombre y la mejor serie («100 kg × 8», «× 15» sin peso, y «3 series» si no hay ninguna serie válida) marcando las que son récord; cuántos ejercicios quedan fuera («+2 ejercicios más»); y la racha si es de 2 días o más.
- **RF-2. Tarjeta.** `entrenamientos/TarjetaCompartirEntreno.jsx`: vista fija de 320 × 400 (proporción 4:5) con fondo `canvas`, nombre de la app, fecha del día («Jueves 28 de noviembre»), las tres cifras, las filas, el «+N más» y la racha. Récord con icono `award` y el acento salvia. Sin datos personales del perfil (ni peso corporal ni nombre). La tarjeta usa el texto de `base/Texto` con `maxFontSizeMultiplier` 1 para que la imagen no se desborde con letra grande.
- **RF-3. Modal.** `entrenamientos/ModalCompartirEntreno.jsx` muestra la tarjeta y dos botones: «Compartir imagen» (primario) y «Cerrar». Al pulsar, `captureRef` de `react-native-view-shot` (PNG, archivo temporal) y `Sharing.shareAsync` (`image/png`). Mientras tanto el botón dice «Preparando…» y no se puede pulsar dos veces. Si falla: aviso en el modal y `anunciarError`; cancelar el menú del sistema no es un error.
- **RF-4. Entrada.** En Entrenos, el encabezado de la lista del día lleva la acción «Compartir» solo si el día tiene ejercicios, `Platform.OS !== 'web'` (view-shot no funciona en la web) y `Sharing.isAvailableAsync()` dio `true`.
- **RF-5. Dependencia.** `react-native-view-shot` con `npx expo install` (6.1.1, la del SDK 58; viene en Expo Go). `expo-sharing` ya está.

## 3. Fuera de alcance
Tarjetas de Nutrición, de «Tu año» o semanales; plantillas o colores a elegir; compartir desde la web.

## 4. Criterios de Aceptación
- **CA-1:** Tests de `resumenParaCompartir`: totales, mejor serie por 1RM, peso corporal, tope de 6 con «+N», récords y racha (se oculta con menos de 2).
- **CA-2:** Test de UI: con ejercicios en un día y en nativo aparece «Compartir»; sin ejercicios o en web, no. Pulsar «Compartir imagen» llama a `captureRef` y a `shareAsync` con la URI; un fallo de `captureRef` muestra el aviso.
- **CA-3:** La tarjeta no contiene el peso corporal ni el nombre del perfil (test de texto).
- **CA-4:** `npm run gate` en verde; snapshots sin cambios o justificados.
