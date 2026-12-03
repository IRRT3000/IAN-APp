# Tareas de la Spec 292
## Parte A
- [x] Cifra de la semana con `CifraHeroe` (CA-1)
- [x] Cifras sin `Tarjeta` (CA-2)
- [x] Atajos de texto Rutinas, Cardio y Catálogo (CA-3)
- [x] Filas de ejercicio, menú «⋯», series en texto y cardio en fila (CA-4)
- [x] Tests Parte A y gate

### Tests actualizados a propósito (Parte A, CA-8)
- `__tests__/entrenosV2.test.js` (CA-1 de la lista de hoy): buscaba «N de N días esta semana»; ahora la unidad de la cifra, «de N entrenos esta semana».
- `__tests__/spec267.test.js` (CA-7): «0 de 3 días esta semana» pasa a la etiqueta «Esta semana: 0 de 3 días» y a la unidad «de 3 entrenos esta semana»; la comprobación negativa con otra cuenta busca la unidad nueva.
- `__tests__/motivacionUI.test.js` (línea de Entrenos): el texto visible de la semana es la unidad de la cifra; «Meta cumplida · 1 día» ya no se ve (queda en la etiqueta, que el test sigue comprobando).
- Nuevo: `__tests__/spec292EntrenosSinCajas.test.js` (CA-1 a CA-4 y CA-7 de la Parte A).
- Sin cambios de snapshots. Las series abiertas siguen siendo dos `Text` hermanos («S1» y el texto) en una fila sin fondo, así que `numerosFiables` y `spec126Arreglos` no cambian.

### Notas
- Con meta 1 la unidad dice «de 1 entrenos esta semana» (texto literal de CA-1).
- `TarjetaCardio` conserva `width`/`height: 40` en el icono (mismo tamaño que la miniatura de fuerza; no hay token de 40).

## Parte B
- [ ] «Analizar mi sesión» en fila y resultado sin caja (CA-5)
- [ ] Plan activo sin caja (CA-6)
- [ ] Tests Parte B y gate
