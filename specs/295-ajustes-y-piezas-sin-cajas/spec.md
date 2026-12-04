# Spec 295: Ajustes y piezas comunes sin cajas

## Por qué
Plan «IXN sin cajas» (2026-12-03). Las 5 pestañas y el modo en vivo ya no tienen cajas. Quedan Ajustes (16 cajas decorativas, 3 anidadas) y piezas comunes que se ven en varias pestañas: el estado vacío con borde punteado, el aviso de días pasados en caja, la franja del descanso en caja dentro de la barra del modo en vivo, el resumen de rutina en `Tarjeta`, el botón «Borrar» relleno de rojo y la cifra grande sin rol en web. Los modales y el alta van en specs propias (299 y 300).

## Qué cambia
1. **Ajustes en filas.** Cada sección: su título y debajo filas a todo lo ancho con línea fina entre ellas (como «Vibraciones» hoy). Sin fondo, borde ni radio en los grupos (`tarjeta` de cada sección, `tarjetaSonidos`).
   - Perfil: las 3 cifras en columnas sin caja (como Físico) y «Recalibrar» igual.
   - Clave de Gemini y Ayuda: su cabecera plegable pasa a fila (título, resumen, chevron) sin caja. Dentro de Gemini, el estado, la máscara de la clave y la etiqueta «Keystore» pasan a texto; el aviso de seguridad lleva raya izquierda; el campo de la clave lleva raya inferior como en el modo en vivo; los mensajes de éxito, error e info pasan a texto con su icono, sin panel.
   - Los controles (interruptores, chips, botones, casillas, el botón rojo de borrar datos) no cambian.
2. **Estado vacío** (`EstadoVacio`): sin borde punteado ni radio; icono, frase, botón y filas fantasma igual.
3. **Aviso de días pasados** (`BannerHistorial`): sin fondo, borde ni radio; raya izquierda de 2 px `borderStrong`; reloj, texto y «Volver a hoy» igual.
4. **Franja de descanso** (`FranjaDescanso`) dentro del pie del modo en vivo (`incrustada`): sin borde ni radio (queda la franja fija con su línea superior); «+15 s» y «Saltar» como botones de texto de 44.
5. **Resumen de rutina** (`TarjetaResumenRutina`): sin `Tarjeta`; título y contenido igual, raya izquierda.
6. **Borrar**: `BotonBorrar` relleno pasa a botón de texto rojo sin fondo (icono papelera + «Borrar», `danger`, 44 de alto). `soloIcono` y `ancho` igual de comportamiento. Etiquetas y deshacer igual.
7. **`CifraHeroe` en web**: la rama no pulsable lleva `role="text"` (o `accessibilityRole` equivalente) para que el lector lea su etiqueta.
8. **Franja de meta cumplida** (`FranjaMetaCumplida`): sin fondo de píldora; texto salvia con su icono y la animación igual.

## Criterios de aceptación
- CA-1: en `PanelConfiguracionLateral.jsx` y `configuracion/*.jsx` + `SeccionRespaldo.jsx`, los estilos de grupo (`tarjeta`, `tarjetaSonidos`, `tarjetaPasaporte`, `gridMetricasPasaporte`, `cabeceraGemini`, `tarjetaEstado`, `capsulaMascaraClave`, `microBadgeKeystore`, `tarjetaAiStudio`, `capsulaSeguridad`, `mensajeExito/Error/Info`) no tienen `backgroundColor`, borde completo ni radio. Las filas se separan con `borderBottomWidth: StyleSheet.hairlineWidth`. Roles, nombres y acciones de todos los controles no cambian.
- CA-2: el campo de la clave de Gemini (`cajaInputClave`) lleva raya inferior de 2 px `borderControl` sin fondo ni radio; `capsulaSeguridad` lleva `borderLeftWidth: borders.widthFocus`.
- CA-3: `EstadoVacio.contenedor` sin `borderWidth`, `borderStyle` ni `borderRadius`; props y textos igual.
- CA-4: `BannerHistorial.banner` sin `backgroundColor`, borde completo ni radio, con `borderLeftWidth: borders.widthFocus`; textos y «Volver a hoy» igual.
- CA-5: `FranjaDescanso` incrustada sin borde ni radio; sus botones sin fondo ni borde, 44 de alto, mismos nombres.
- CA-6: `TarjetaResumenRutina` no usa `Tarjeta`; `testID` y textos igual.
- CA-7: `BotonBorrar` (variante normal) sin `backgroundColor` ni borde; texto e icono en `danger`; `minHeight` 44; nombres, `soloIcono` y deshacer igual.
- CA-8: `CifraHeroe` no pulsable expone su etiqueta en web con un rol de texto (test con `Platform.OS = 'web'` o el prop resultante).
- CA-9: `FranjaMetaCumplida` sin fondo ni radio de píldora; textos y animación igual.
- CA-10: sin hex ni números sueltos nuevos; tests actualizados a propósito anotados en `tasks.md`; `npm run gate` en verde.

## Fuera de alcance
- Modales y hojas (Spec 299) y alta/onboarding (Spec 300).
- Test que bloquee cajas nuevas (Spec 296).
