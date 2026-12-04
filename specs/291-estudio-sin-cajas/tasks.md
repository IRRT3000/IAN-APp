# Tareas de la Spec 291
## Parte A
- [x] `minutosDelDia` (CA-1) y `fechaCortaDiaMes` en `utils/etiquetasFecha.js` («26 nov», para la unidad y «Sesiones del …»)
- [x] Cifra del día con meta, «Cambiar» y barra (CA-1); la barra lleva la etiqueta «Meta diaria de estudio»
- [x] Pestañas de materia en texto (CA-2)
- [x] Sesiones en filas (CA-3)
- [x] Tests Parte A:
  - Nuevo `__tests__/spec291EstudioSinCajas.test.js` (`minutosDelDia`, fecha corta, CA-1, CA-2, CA-3 y CA-7 de lo tocado: el test estático de números sueltos se limita a los estilos de pestañas y filtros de `EstudioView` y a todo `TarjetaSesionEstudio`; el resto de números de `EstudioView` queda para la Parte B o fuera de alcance).
  - `spec114PequenosPedidos` (CA-1): «Meta diaria: 45 min» → «de 45 min» y el botón por su etiqueta nueva «Cambiar meta diaria de estudio» (CA-1 fija la etiqueta sin la meta actual).
  - `spec114PequenosPedidos` (CA-2): la sesión se busca con `/Ondas/` porque la fila titula «Física · Ondas» (CA-3).
  - Sin cambios: `spec180PantallasApretadas`, `estudioV2`, `spec168Encabezado`, `letraGrande`, `cronometroEstudioUI`, `tokensV2`, `estudioLigero` siguen en verde.
- [x] gate
## Parte B
- [x] `BotonIA forma="fila"` (CA-4): `FilaIA` interna (destello, título, detalle, chevron, 48 de alto, raya fina abajo). Detalle sin clave `DETALLE_FILA_SIN_CLAVE` («Conecta la IA en Configuración»). La reserva `esperando` usa `touchTarget.minHeight` con `forma="fila"` para no saltar de altura. Sin `forma`, nada cambia.
- [x] Resumen y plan en «Con IA» (CA-5). Decisiones:
  - Cambio a propósito: en el resumen, la falta de clave manda ahora sobre «sin sesiones» / «sin apuntes» (antes el motivo salía aunque no hubiera clave), como en todo `BotonIA`.
  - Etiqueta accesible nueva «Resumen de hoy: analizar mi día de estudio con inteligencia artificial» (empieza por el texto visible, Spec 108).
  - `textoOcupado` = `textoProgresoGemini(progreso, 'Analizando…')`: se conservan los avisos de reintento («Sin conexión, reintentando…»), pero ya no «Analizando con {modelo} (1/3)…» (Spec 262, CA-2: sin nombre del modelo).
  - Se quita el subtítulo «Tienes 1 análisis al día…» (ningún test lo exigía).
  - Plan de repaso: se conservan `testID="tarjeta-plan-repaso"` y `plan-repaso-items`; la fila va arriba y los puntos debajo.
  - Pie de la lista: «Con IA» (`Seccion`) y después Estadísticas, que lleva `marginTop: layout.sectionGap` en lugar de su caja.
- [x] Estadísticas sin cajas (CA-6): «Estadísticas» y «Últimos 30 días» con `EncabezadoSeccion`/`Seccion`; filas nombre + tiempo con línea fina, sin barras. Para CA-7 se tokenizaron `gap: 6` → `spacing.xs` (4), `width: 48` → `spacing.xxl` y `marginTop: 2` → `spacing.xs` (`ALTURA_MAXIMA` es una constante fuera de los estilos).
- [x] Tests Parte B:
  - Ampliado `spec291EstudioSinCajas`: CA-4 (sin clave, motivo, ocupado, lista con doble toque, reserva de 48 y árbol sin `forma` igual a `forma="boton"`), CA-5, CA-6 y CA-7 estático (Estadísticas y Plan de repaso enteros, parte «sin resultado» del resumen y estilos de la fila de `BotonIA`). Los números sueltos que quedan en `EstudioView` (fuera de pestañas y filtros) y en la parte «con resultado» del resumen quedan fuera del test, como en la Parte A.
  - `spec115Apartados` (:95 y :279): nombre nuevo del resumen; en la fila de Estudio sin clave se comprueba «Conecta la IA en Configuración» en lugar de la marca «IA» (la fila no la lleva).
  - `estudioLigero` (:220-235): con la clave simulada, la fila dice el motivo «Añade apuntes…» y su nombre lo lleva (sin clave ahora manda «sin clave»); nombre nuevo con apuntes.
  - `estudioV2` (:55 y :60): «Resumen de estudio de hoy» → «Resumen de hoy».
  - Sin cambios (siguen en verde): `spec117UI`, `spec269`, `estadisticasEstudioUI`, `spec262`, `numerosFiables`, `spec168Encabezado`, `spec114PequenosPedidos`, `spec180PantallasApretadas`, `cronometroEstudioUI`, `tokensV2`, `spec288TextoSinRelleno` y los tests de `BotonIA`.
- [x] gate
