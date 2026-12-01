# Plan — Spec 159

1. `utils/entradaNumerica.js`: `interpretarPeso(texto)`, `interpretarReps(texto)`, `interpretarSegundos(texto)` puros; el filtro al teclear sigue, pero al pegar o al confirmar se usa la interpretación (cuidar que el filtro de la 138 no junte «72.5kg» en «725»: tratar el separador antes de quitar letras).
2. Fechas: `interpretarFechaTecleada` en `dateUtilsLocal.js` (sin `new Date('YYYY-MM-DD')`).
3. Comida: `separarCantidadYPlato(texto)` en `utils/` y uso en la búsqueda y el alta manual con `escalarPlato`.
4. Tests `__tests__/spec159CamposPostel.test.js`.
5. `npm run gate`, `MEMORY.md` y valorar `TROUBLESHOOTING.md`.

## Ajustes tras la revisión (CAMBIOS_REQUERIDOS)
- **Regla al escribir:** en `onChangeText`, si el texto nuevo contiene letras o una unidad (kg, reps, s, seg, x), se interpreta entero (`interpretarPeso/Reps/Segundos`) y se sustituye por el número limpio; si solo trae dígitos y separador, sigue el filtro actual de la Spec 138 tecla a tecla («7», «72», «72.» igual que hoy). El separador se resuelve ANTES de quitar letras, así «72.5kg» → «72,5», nunca «725».
- **maxLength:** en los campos afectados se amplía a 10 para que el pegado llegue entero y se recorta tras interpretar.
- **CA-3 (fechas) se quita:** no hay campos de fecha tecleada (el onboarding usa pasos y tres campos día/mes/año).
- **Campos concretos:** peso y reps de serie en `LiveModeModal` (`actualizarCampoSerie`) y `EditorRutina`; peso corporal en `ModalAnotarPeso`; peso/estatura del alta en `CampoNumeroAlta`. No se tocan cardio, estudio ni comida manual.
- **Avisos de la Spec 092/105a/138 intactos:** «12,5» en reps y «-80» siguen avisando; «10 reps» y «x10»/«10x» → 10; «12,5 reps» sigue avisando (no se redondea). Decimales con el `decimales` de la 092 (1 para peso).
- **Comida (CA-4 acotado):** solo en `HojaBuscarPlato.jsx` (búsqueda). `separarCantidadYPlato` extrae «2», «x2», «½» como factor para platos por pieza/porción vía `escalarPlato` (`utils/buscarPlatos.js:92`) y «200 g» como factor = 200 / gramos de la porción si el plato los tiene; si no, solo busca por nombre. `ModalComidaManual` fuera de alcance. Tests de spec122BuscarPlato y spec108Nombres deben seguir en verde.
