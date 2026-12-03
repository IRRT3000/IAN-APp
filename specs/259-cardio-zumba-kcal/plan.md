# Plan Spec 259

1. `src/utils/cardio.js` (CA-1, CA-2): nueva entrada `baile` y etiqueta nueva de `clase`; `PALABRAS_CARDIO`: `['baile', ['baile', 'bailar', 'zumba', 'danza']]` antes de `clase` y quitar `zumba` de `clase`; `MET_CARDIO` y `kcalCardio`. Comprobar con grep si algún test o pantalla compara la etiqueta «Clase dirigida» y si `validarCardio` acepta la nueva actividad (usa `actividadValida`).
2. `src/components/entrenamientos/TarjetaCardio.jsx` (CA-3): prop `pesoKg`; texto con `formatearDecimal` o entero; estilos con tokens existentes.
3. `src/components/EntrenamientosView.jsx` (CA-3): pasar `pesoKg` del perfil que ya tenga la vista (buscar con grep `perfil`); si no lo tiene, cargarlo con el hook o servicio ya usado en otras vistas.
4. Si el selector de actividades es una rejilla con ancho fijo, comprobar en la web a 320 px que «Baile o zumba» y la etiqueta nueva caben (sin recortes).
5. Tests `__tests__/spec259.test.js`: CA-1, CA-2 y render de la tarjeta (CA-3).

## Notas de la revisión del plan (PLAN_APROBADO)
- `spec222a224.test.js:16-25` fija «Clase dirigida»: actualizarlo a la etiqueta nueva.
- Peso: `perfilUsuario.pesoKgActual ?? perfilUsuario.pesoKgBase` (EntrenamientosView ya recibe `perfilUsuario`), dentro de 30–300 kg.
- Regenerar snapshots que rendericen `TarjetaCardio` (p. ej. `humoComponentes`) con justificación en tasks.md.
