# Tareas — Spec 034
- [x] T1 Puentes en `rachas.js` + tests (CA-1)
- [x] T2 `preferenciaMetaSemanal.js` + tests (CA-2)
- [x] T3 `motivacionEntrenos.js` + tests (CA-3)
- [x] T4 Hook, tarjeta en Inicio y línea en Entrenos (RF-4..6)
- [x] T5 Tests de UI (CA-4)
- [x] T6 `npm run gate` (CA-5)
- [x] T7 Revisión de código
- [x] T8 Emulador (CA-6)
- [x] T9 `MEMORY.md`

## Resultado (2026-11-28)
- `npm run gate`: 55 suites, 833 tests en verde; ningún snapshot cambió.
- Revisión del plan (sonnet): `CAMBIOS_REQUERIDOS` con un BLOQUEANTE (bucle de recargas con `diasConActividad = []`). Resuelto con una clave de texto y re-revisado: `PLAN_APROBADO`.
- Revisión de código: `CODIGO_RECHAZADO` porque marcar un descanso en un día con comida no recargaba la racha (la unión de días no cambia). Arreglado con `versionDescansos` en `App.js`, que sube al alternar un descanso y al sincronizar (también tras restaurar un respaldo). Añadidos el test del fallo de escritura de la meta, `flexShrink` en la línea de Entrenos, el singular «de 1 día» y el orden del import. Re-revisión: `CODIGO_APROBADO`.
- Emulador (Expo Go, Metro 8082): tarjeta en Inicio con 0/3; tras registrar un entreno de prueba, 1/3, racha de 1 día, el punto del sábado lleno, y la línea «Semana 1/3 · Racha 1 día» en Entrenos. Cambiar la meta a 1 en Inicio cambió la etiqueta de Entrenos a «1 de 1 día» sin recargar y la meta siguió tras reiniciar la app. Con letra al 130 % los radios pasan a dos líneas y no se corta nada. Restaurado todo: entreno borrado, meta 3, descanso 90 s (en la prueba se había tocado «Sin descanso»), letra 1.0.
- Visto en el emulador: al cambiar el tamaño de letra del sistema, Expo Go a veces muestra «Something went wrong» y hay que cerrarlo y abrirlo. No es un error de la app (Metro no registró ningún error de JS).
- Límite aceptado: pasada la medianoche con la pantalla quieta, la semana y la racha no cambian hasta el siguiente render (como el resto de la app).
