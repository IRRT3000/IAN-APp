# Plan — Spec 033

## Archivos
- **Nuevo** `src/utils/rachas.js` (RF-1). Normaliza a un `Set` de fechas válidas ≤ hoy; recorre hacia atrás desde hoy (o desde ayer si hoy no está) con aritmética local `new Date(a, m - 1, d - 1)` + `obtenerFechaLocal` de `utils/dateUtilsLocal`. `mejor`: ordena las fechas únicas y cuenta tramos consecutivos comparando cada fecha con el día siguiente de la anterior.
- **Nuevo** `src/utils/estadisticasEstudio.js` (RF-2). `inicioSemana` con `getDay()` local ((día + 6) % 7 días atrás). Validez de fecha con `esFechaValida`, movida a `utils/dateUtilsLocal` (`evolucionPeso` la reexporta).
- **Nuevo** `src/components/EstadisticasEstudioCard.jsx` (RF-3), con `React.memo`. Props: `sesiones`, `obtenerMateriaPorId` y `fechaHoy` (obligatoria, de `useEstudio`).
- **Editar** `src/components/EstudioView.jsx` (556 líneas; solo el rango 300–320): `ListFooterComponent` en modo día pasa a un fragmento con `<EstadisticasEstudioCard sesiones={sesionesExternas} obtenerMateriaPorId={obtenerMateriaPorId} fechaHoy={fechaHoy} />` y después `<ResumenEstudioCard …/>`. Ningún snapshot cubre `EstudioView` (los snapshots son de CambioFisico, Onboarding y humo); se comprobará con el gate.
- **Tests**: `__tests__/rachas.test.js`, `__tests__/estadisticasEstudio.test.js` (CA-1, CA-2), `__tests__/estadisticasEstudioUI.test.js` (CA-3, RNTL 14 async con `test-utils/setupComponentes`, renderizando la tarjeta sola).

## Riesgos
- Rendimiento: las sesiones pueden ser cientos; tres pasadas lineales con `useMemo([sesiones, hoy])` bastan.
- Duración legible por lector: las etiquetas accesibles usan «horas» y «minutos» completos (`formatearDuracionLarga`).
- Emulador: las sesiones se crean desde la UI (modal de sesión) y se borran después.

## Cambios tras la revisión del plan
- BLOQUEANTE resuelto: definidos `formatearDuracionLarga`, `mediaSemanal` y «la mejor semana» con casos en CA-2.
- Incorporados: plurales, aparición con historial y día vacío, `fechaHoy` obligatoria, `React.memo`, desempate por `materiaId`, `esFechaValida` en `dateUtilsLocal`, archivo plano, CA-5 medible.

## Cierre
`npm run gate`, revisión de código (revisor-critico), emulador (CA-5), `MEMORY.md`, commit local.
