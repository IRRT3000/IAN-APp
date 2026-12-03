# Tareas de la Spec 285
- [x] Configuración: quitar el botón «Recalcular mis metas» y el estilo `botonRecalcularMetas` (CA-4). La prop `onRecalcularMetas` se queda en la firma porque App.js la sigue pasando.
- [x] Nutrición: importar `Feather` y `formatearCantidadAgua`; textos de la fila (`textoFilaMetas`, `subtextoFilaMetas`); `pieLista` con «Tus metas», «Calorías y macros» y «Recalcular mis metas»; `ListFooterComponent`; estilos con tokens (CA-1, CA-2, CA-3, CA-5).
- [x] Sin meta, la fila dice «Aún sin meta» y no «Sin meta de calorías», para no repetir el texto de la tarjeta (lo buscan `registrarYSaltar` y `spec160EstadosCero`).
- [x] `__tests__/spec285MetasEnAlimentacion.test.js` (CA-1 a CA-5).
- [x] Cambio a propósito (CA-6): `configuracionV2.test.js`, describe «Spec 069», ahora comprueba que Configuración ya NO muestra «Recalcular mis metas».
- [x] `npm run gate` y video.

## Notas
- «Propia» sale si las kcal o el agua son propias (como el texto de «Sobre tu meta»). Mientras se lee la meta de agua puede verse «Automática» un instante.
