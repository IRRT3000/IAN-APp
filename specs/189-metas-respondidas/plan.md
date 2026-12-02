# Plan Spec 189

1. `src/services/storage.js`:
   - Constante `METAS_RESPONDIBLES = ['nivelActividad', 'diasEntrenoSemana']` y un helper local `sanearMetasRespondidas(v)` que devuelve un array filtrado y sin duplicados, o `[]`.
   - `PERFIL_USUARIO_BASE`: `metasRespondidas: []`.
   - `cargarPerfilUsuario`: `metasRespondidas: sanearMetasRespondidas(parsed.metasRespondidas)`.
   - `guardarPerfilCompletoUsuario`: `metasRespondidas: sanearMetasRespondidas(datosPerfil.metasRespondidas !== undefined ? datosPerfil.metasRespondidas : perfilActual.metasRespondidas)`.
2. `src/components/onboarding/useAccionesOnboarding.js`, en `handleAvanzarPaso`, antes del `irAlSiguiente()` final: si `altaNueva && modo !== 'metas'` y la escena es `PASO_ACTIVIDAD` o `PASO_DIAS`, hacer `await guardarPerfilCompletoUsuario({ ...campo, metasRespondidas, actualizarPesoActual: false })`.
   - En actividad: `{ nivelActividad }` con `['nivelActividad']`.
   - En días: `{ diasEntrenoSemana }` con `['nivelActividad', 'diasEntrenoSemana']`, porque días siempre va después de actividad.
   - Va dentro de un `try/catch` silencioso: si falla, el alta sigue y el guardado final repite todo.
   - `guardarPerfilCompletoUsuario` ya se importa allí (comprobar).
3. `src/components/onboarding/useAccionesMetas.js`, en `guardarMetas`: añadir `metasRespondidas: []`.
4. `src/components/onboarding/useEstadoOnboarding.js`, en el reinicio (líneas 356-389): con `perfilCompleto && base.metasPendientes === true`, cada campo usa lo guardado solo si su clave está en `base.metasRespondidas`; si no, `null`. Se aplica igual a los `set*` y a la foto `inicial`. Sin la marca, todo queda como antes.
5. Tests en `__tests__/spec189MetasRespondidas.test.js`:
   - storage: sanea, conserva y vacía.
   - Recorrido del alta (con `test-utils/altaOnboarding`): paso 7 «Sedentaria» + Continuar deja el perfil con `sedentaria` y la lista `['nivelActividad']`.
   - Modo metas con un perfil `metasPendientes` + `['nivelActividad']`: «Sedentaria» marcada; en días, ninguna opción marcada.
   - Snapshot de caracterización: actualizar si cambia por el campo nuevo.

## Cambios tras la revisión del plan
- (BLOQUEANTE) El guardado intermedio va dentro de `conCandado(async () => { …; irAlSiguiente(); return false; })`, igual que en el paso Objetivo, para que un doble toque no salte pasos.
- En el paso de días se mandan `nivelActividad` y `diasEntrenoSemana` juntos.
- Paso 4: la condición queda `perfilCompleto && modo === 'metas' && base.metasPendientes === true` (`modo` ya llega al hook). Se aplica igual a la foto `inicial`.
- Test del doble toque en Continuar del paso 7: avanza una sola vez.
