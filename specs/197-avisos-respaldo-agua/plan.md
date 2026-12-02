# Plan Spec 197
1. `src/services/respaldo.js`, `exportarRespaldo`: en la web, devolver también `nombre` (`{ fotosOmitidas, nombre }`); comprobar qué devuelve hoy.
   `src/components/SeccionRespaldo.jsx`, `exportar`: si `Platform.OS === 'web'` y hay `nombre`, llamar a `mostrarConfirmacion(\`Respaldo descargado: ${nombre}\`)`.
2. `src/utils/useSumarVaso.js`, `sumar`:
   - si `sumado > 0`, en lugar de `mostrarConfirmacion('Agua sumada')`, llamar a `ofrecerDeshacer({ texto, textoDeshecho: \`Quitaste ${formatearCantidadAgua(sumado)}\`, onDeshacer: quitar })`;
   - `quitar` hace `sumarAguaConCandado(fechaHoy, -sumado)` y `onAguaSumada?.(nuevo)`; si el candado está ocupado, reintenta una vez tras un tick o no hace nada;
   - `sumar` devuelve también `deshacer: quitar`.
3. `src/components/inicio/HojaRegistro.jsx`: guardar `deshacer` de la última suma en un estado. Junto al texto `sumado`, poner un `Tocable` «Deshacer» (rol button) que llama a `deshacer`, limpia `sumado` y anuncia «Quitaste …».
4. Tests: ajustar los que esperan `mostrarConfirmacion('Agua sumada')` y añadir `spec197AvisosRespaldoAgua.test.js` (useSumarVaso deshace, HojaRegistro con botón y exportar en la web con confirmación).

## Cambios tras la revisión del plan
- (BLOQUEANTE) Configuración es un Modal y la pastilla de App queda debajo. Por eso, en la web, «Respaldo descargado: <archivo>» sale como texto dentro de SeccionRespaldo (región viva, `textoAyuda`), bajo los botones, y desaparece al volver a exportar o restaurar.
- (BLOQUEANTE) `quitar` es de un solo uso: una bandera `hecho` en la clausura de cada suma usa el `fechaHoy` de la suma. Así la hoja y el aviso de App no restan dos veces.
- (BLOQUEANTE) Si `sumarAguaConCandado` devuelve null (candado ocupado), `quitar` lanza un error y la bandera no se marca. AvisoDeshacer muestra su alerta, y la hoja muestra `mostrarAlerta('No se pudo quitar el agua', …)`.
- Notas: el agua confirma antes de tiempo un borrado pendiente de otra cosa (diseño de un solo pendiente; se acepta). El anuncio del hook y el de AvisoDeshacer pueden ir seguidos. Si se deshace desde el aviso de App con la hoja abierta, su texto queda desfasado (improbable).
