# Tareas Spec 270
- [x] Botón repetido del consejo (CA-1, CA-2): prop `accionVecina` en `TarjetaConsejoDelDia.jsx` (firma y condición del botón; con la Spec 263 ya en la rama, la condición quedó en `:86` en vez de `:67`) y una línea en la cabecera.
- [x] Inicio pasa la acción vecina (CA-1, CA-2): `MenuBienvenida.jsx`, llamada a `TarjetaConsejoDelDia` (ahora `:739-753`, junto a `sinConexion` de la 263) con `accionVecina={motivacion.cargado && datosCargados ? sugerencia.accion.texto : null}`.
- [x] Frase del respaldo (CA-3): `TEXTO_SIN_FOTOS` exportado en `SeccionRespaldo.jsx` y `Text` con `styles.descripcion` tras la casilla, solo con la casilla apagada. La casilla sigue apagada por defecto.
- [x] Tests: nuevo `__tests__/spec270.test.js` (tarjeta sola: 2 tests; Inicio: 2 tests) y ampliado `__tests__/seccionRespaldo.test.js:26-37`.
  - Desviación prevista en el plan: con `datosCargados={false}` Inicio no pinta la tarjeta del día (`dia.visible` depende de los datos), así que el caso «sin siguiente acción, el consejo conserva su botón» se cubre solo en el test de la tarjeta sola (sin `accionVecina`).
- [x] Tests corridos: `spec270`, `seccionRespaldo`, `consejoInicio` y los 47 archivos que montan `SeccionRespaldo`, `MenuBienvenida` o `TarjetaConsejoDelDia` (511 en verde). ESLint limpio en los 5 archivos tocados. Ningún snapshot cubre estos componentes: no se regeneró ninguno.
- [ ] `npm run gate` una vez al final (CA-4): pendiente para la sesión principal al cerrar la ronda.
- [x] Sin cambio: interruptores (hallazgo 1). Ya anuncian su estado; la explicación está en `spec.md`.
- [ ] Actualizar `MEMORY.md` y valorar una entrada en `TROUBLESHOOTING.md`: «el `checked` de un input se escribe como propiedad y no como atributo; no es un fallo de accesibilidad». (Lo hace la sesión principal.)
