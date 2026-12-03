# Tareas Spec 270
- [ ] Botón repetido del consejo (CA-1, CA-2): prop `accionVecina` en `TarjetaConsejoDelDia.jsx` (firma `:18`, condición `:67`) y una línea en la cabecera.
- [ ] Inicio pasa la acción vecina (CA-1, CA-2): `MenuBienvenida.jsx:704-715` con `accionVecina={motivacion.cargado && datosCargados ? sugerencia.accion.texto : null}`.
- [ ] Frase del respaldo (CA-3): `TEXTO_SIN_FOTOS` exportado en `SeccionRespaldo.jsx` y `Text` con `styles.descripcion` tras la casilla, solo con la casilla apagada. La casilla sigue apagada por defecto.
- [ ] Tests: nuevo `__tests__/spec270.test.js` (tarjeta sola e Inicio) y ampliar `__tests__/seccionRespaldo.test.js:26-34`.
- [ ] `npm run gate` una vez al final (CA-4). Regenerar los snapshots afectados, si los hay, con su justificación aquí.
- [ ] Sin cambio: interruptores (hallazgo 1). Ya anuncian su estado; la explicación está en `spec.md`.
- [ ] Actualizar `MEMORY.md` y valorar una entrada en `TROUBLESHOOTING.md`: «el `checked` de un input se escribe como propiedad y no como atributo; no es un fallo de accesibilidad».
