# Plan — Spec 172
1. `heatmap/MonthBlock.jsx`: `cuadriculaMesGrande.justifyContent` de `center` a `flex-start` (el ancho ya es 7 × columna). (CA-1)
2. `onboarding/renderCabeceraWizard.js`: texto y etiqueta «Paso N»; `useAccionesOnboarding.js`: los dos anuncios sin «de M». (CA-2)
3. `onboarding/renderEscenaCelebracion.js`: con `sinEntreno`, «Empiezas ahora». (CA-3)
4. `utils/textosObjetivo.js`: `Definición: 'Bajar de peso'`. (CA-4)
5. `EstudioView.jsx`: `ANCHO_MIN_BARRA_EN_FILA` 312 → 340. `EntrenamientosView.jsx`: `texto="Cardio"`. (CA-5)
6. Tests con «PASO N / M» y «Perder grasa» a los textos nuevos; snapshots de caracterización regenerados. (CA-6)
