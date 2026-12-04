# Tareas de la Spec 312
- [x] CA-1 a CA-8
- [x] Test (`__tests__/spec312PulidoRonda3.test.js`) y gate
## Decisiones de implementación
- CA-2: el aviso usa `ALTO_BARRA_ACCION_FIJA` de `utils/barraPestanas.js` en todas las pestañas; en las que no tienen barra fija (Entrenos, Estudio) queda un hueco de más, aceptado para que nunca tape el botón principal. App pasa `insetsBottom={insets.bottom}`.
- CA-3: «lupa» = botón «Buscar» de la barra de Nutrición (Estudio no tiene lupa); el play de Estudio dice «Crono» en estrecho; el botón de la cabecera del modo en vivo es la calculadora y dice «Convertir». La X de `BotonInfo` tiene estilo propio `cerrar` (fondo `surfaceElevated`, como `estilosFormulario.botonCerrar`), añadido a `cajasPermitidas.json` como control.
- CA-8d: el total se toma de `flujo.length` del flujo actual (la Spec 172 lo había quitado porque cambiaba según las respuestas). Los anuncios por voz siguen diciendo «Paso N».
- CA-8e: el saludo ya tenía `numberOfLines={2}` en `EncabezadoPantalla`; el nombre del pasaporte de «Perfil listo» va en un bloque que encoge (`passportOwnerBlock`).
- CA-8g: `TOKENS.layout.graficaAlto` 140 → 160.
## Tests actualizados a propósito
- `spec307AndroidPulido.test.js`: ya no se espera `textBreakStrategy="simple"` en Android (CA-1).
- `spec308QueNadaTape.test.js` y `movimientoPremium.test.js`: el aviso va abajo (`bottom`, sin `top`) y recibe `insetsBottom` (CA-2).
- `tokensV2.test.js`: `graficaAlto` 160 (CA-8g).
- `fixtures/cajasPermitidas.json`: nueva entrada `BotonInfo.jsx:cerrar` (control) por la X con fondo (CA-8h).
- `spec293NutricionSinCajas.test.js`: «Buscar» ya no es un cuadrado de 44; se comprueba su texto y alto 44 (CA-3).
- `letraGrande.test.js`: a 280 px el cronómetro dice «Crono» en vez de ir solo con icono (CA-3).
- `spec301AnimoDesdeHoyTeFalta.test.js`, `spec158InicioCuatroBloques.test.js`, `spec116UI.test.js`, `spec277.test.js`, `spec282.test.js`: «Otra tarjeta» / «Ver otra tarjeta del día» → «Ver otro consejo» / «Ver otro consejo del día» (CA-4).
- `onboardingMetas`, `onboardingTecleable`, `onboardingV3`, `spec107Onboarding`, `spec123Onboarding`: la cabecera dice «Paso N de M»; se busca con `/^Paso N de \d+$/` (CA-8d).
- `graficaPesoUI.test.js` (media altura 80), `graficaPesoMeta.test.js` (el eje dice «76 kg»; se busca la frase «llegas a 76 kg»), `spec306FormulariosYGraficas.test.js` y `spec310GraficasClaras.test.js` (marcas con « kg») (CA-8g).
- Snapshots `caracterizacionOnboarding` y `caracterizacionCambioFisico`: `numberOfLines` 2 → 1 en encabezados (CA-1), «Paso N de M» (CA-8d) y bloque del nombre del pasaporte (CA-8e).
