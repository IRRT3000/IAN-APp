- [x] 1. `base/DestelloIA.jsx`: estrella de 4 puntas (react-native-svg), props `tamano` y `color`, oculta al lector.
- [x] 2. `base/BotonIA.jsx`: sin clave, `BotonSinClave` con fondo/borde/alto/padding de la variante secundaria, `DestelloIA` en `accent`, marca «IA» (`caption`, `accent`, oculta al lector) y sin nota. Con `nota` (caso `motivoNoDisponible`, Spec 117) conserva aspecto apagado, candado y nota. Con clave, `Boton` con `iconoNodo={<DestelloIA />}`. Se quitó `ICONO_IA` (quedó sin uso).
- [x] 2b. `base/Boton.jsx`: prop `iconoNodo` (si el elemento no fija `tamano`/`color`, toma los del botón).
- [x] 3. Los 12 usos de `<BotonIA`: TarjetaPlanRepaso, TarjetaAnalisisSesion (2), ExplicacionProgreso, TarjetaSemanaPasada, TarjetaConsejoDelDia, HojaResumenDia, ResumenEstudioCard, renderModalBascula, renderizarTarjetaCambio, HojaBuscarPlato, NutricionView. Ninguno dependía de la altura de la nota.
- [x] 4. `spec115Apartados.test.js` actualizado (sin nota visible, con destello y marca); nuevo `__tests__/spec167IA.test.js`. El resto (`spec117UI`, `spec114`, `spec152`, `componentesBase`, `cardioUI`, snapshots) pasó sin cambios.
- [ ] 5. Revisión visual a 320 y 390 px: no hecha en esta sesión. La cabida de Foto y Galería a 320 px se comprueba por estimación (`anchoTextoEstimado`): «Galería» ≈ 133 de 136 px, justo.

Anotado: el comentario de `NOTA_SIN_CLAVE_IA` en `utils/textosIA.js` aún dice «Nota visible bajo un botón de IA sin clave»; ya no se muestra (se mantiene la constante por el plan).
