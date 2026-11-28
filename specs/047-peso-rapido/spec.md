# Spec 047: Anotar el peso sin fotos ni IA

> Redactada por Claude Code el 2026-11-28. Idea 1 de `specs/037-rediseno-ui/investigacion.md` (la de más valor y menor costo): hoy el peso corporal solo se registra dentro de un chequeo con 1 a 10 fotos y análisis de Gemini. Sin clave, sin fotos o si Gemini falla, el peso no se guarda y la gráfica de evolución (Spec 032) no crece.

## 1. Problema
Pesarse cada mañana es el hábito más común en una app de físico, pero aquí exige fotos y una llamada a la IA. La gráfica de peso se queda vacía («Registra tu peso otro día para ver la evolución») para quien no usa la IA.

## 2. Requerimientos Funcionales
- **RF-1 (Acción).** En Físico, solo hoy, la tarjeta «Nuevo chequeo» suma un `Boton` secundario «Anotar peso» (icono `edit-3`, etiqueta «Anotar peso sin fotos») debajo de Cámara y Galería.
- **RF-2 (Hoja).** Abre un modal (`ModalAccesible`) con título «Anotar peso», un campo numérico grande (`metricL`, etiqueta accesible «Peso en kilogramos»), precargado con el último peso conocido, que acepta coma o punto y un decimal; el momento del día con chips (los mismos de los chequeos con fotos: En ayunas, Mediodía, Post-entreno, Noche; por defecto según la hora); «Cancelar» y «Guardar» (primario).
  - Validación: 20 a 300 kg; fuera de rango, mensaje «El peso debe estar entre 20 y 300 kg.» junto al campo y no se guarda.
  - Con teclado abierto en Android el modal no queda tapado (mismo patrón que los modales de la Spec 029/035).
- **RF-3 (Guardar).** Se guarda con `guardarCambioFisico` como un registro de hoy con `soloPeso: true`, la hora actual (`hora12h`), el momento elegido, el peso, sin fotos (`urisFotos: []`, `cantidadFotos: 0`) y sin análisis. `guardarCambioFisico` ya actualiza `pesoKgActual` del perfil. Tras guardar: anuncio «Peso guardado: 74,5 kg», háptico de éxito, el modal se cierra y la gráfica y la lista se actualizan.
- **RF-4 (Almacenamiento).** `clonarCambioFisico` conserva `soloPeso` (booleano). Los registros antiguos no lo tienen (`false`). El respaldo (Spec 025) ya viaja la lista completa.
- **RF-5 (Lista).** Un registro `soloPeso` se pinta como tarjeta simple: hora, momento y peso en `metricM` (con coma), sin fotos, veredicto, resumen ni botón de comparar; mantiene el borrado como los demás. La comparación de un chequeo con fotos busca el anterior que **no** sea `soloPeso`.
- **RF-6 (Gráfica).** `GraficaPeso` ya usa todos los registros: los `soloPeso` cuentan sin cambios.

## 3. Fuera de alcance
Editar un peso ya guardado, registrar pesos en días pasados, importar pesos de otras apps.

## 4. Criterios de Aceptación
- **CA-1:** Test de storage: `guardarCambioFisico({ soloPeso: true, pesoKg: 74.5, urisFotos: [] })` guarda `soloPeso: true`, `cantidadFotos: 0` y actualiza `pesoKgActual`; un registro sin `soloPeso` queda en `false`.
- **CA-2:** Test de UI: «Anotar peso sin fotos» abre el modal con el último peso; «74,5» se guarda como 74.5 con el momento elegido; «400» muestra el error y no guarda; «Cancelar» no guarda.
- **CA-3:** Test de UI: la lista pinta un registro `soloPeso` con su peso y sin «Comparar»; un chequeo con fotos cuyo anterior inmediato es `soloPeso` compara contra el anterior con fotos.
- **CA-4:** `npm run gate` en verde; snapshots de caracterización regenerados solo por el botón nuevo (diff revisado).
- **CA-5:** Emulador: anotar un peso de prueba, verlo en la lista y en la gráfica, a 1.0 y 130 %; capturas en `specs/037-rediseno-ui/capturas/fase10/`. El registro de prueba se borra y el `pesoKgActual` del perfil vuelve a su valor original.
