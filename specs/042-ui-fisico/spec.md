# Spec 042: Rediseño, fase 5 — Físico

> Redactada por Claude Code el 2026-11-28. Quinta fase del rediseño (Spec 037). Contrato visual: `specs/037-rediseno-ui/diseno.md` §5 «Físico».

## 1. Problema
Físico se titula «Cambio Físico Editorial» con «Fecha: 2026-11-28», muestra un «Pasaporte biométrico» con cajas dentro de la tarjeta, repite el contador («Chequeos Físicos de Hoy (0)» y «0 registro(s)») y su estado vacío es un párrafo con jerga («báscula circular», «veredicto 0/10»).

## 2. Requerimientos Funcionales
- **RF-1 (Encabezado).** `EncabezadoPantalla` «Físico», subtítulo con la fecha legible y acción `user` con etiqueta «Editar perfil biométrico» (abre la edición de perfil). Si no hay `onAbrirEdicionPerfil`, sin acción.
- **RF-2 (Historial).** Tira semanal y `BannerHistorial` con «Volver a hoy».
- **RF-3 (Perfil).** `Tarjeta` «Tu perfil» con `EncabezadoSeccion` y `FilaMetricas` de tres datos: Edad (con «Nac: …» debajo), Entrenando (con «Desde …») y Cuerpo («182 cm · 74,0 kg» con sexo y metros debajo). Debajo, los chips de objetivo con `Chip` (rol radio, etiqueta «Objetivo X», `radiogroup` «Objetivo»). Desaparecen «PASAPORTE BIOMÉTRICO» y el botón «Editar Perfil» de la tarjeta (pasa al encabezado).
- **RF-4 (Peso).** La gráfica de evolución del peso (`GraficaPeso`, sin cambios de lógica) sube antes de la captura de fotos.
- **RF-5 (Nuevo chequeo).** Solo hoy, `Tarjeta` con título «Nuevo chequeo» (`headline`), texto «Elige de 1 a 10 fotos» y el contador «N/10 fotos»; botones `Boton` primario «Cámara» y secundario «Galería (1–10)» con las mismas etiquetas accesibles y la misma regla de deshabilitado. La previa de fotos, «Continuar a Báscula y Hora», «Limpiar», la carga y el error no cambian de lógica; solo estilos con tokens.
- **RF-6 (Lista).** `EncabezadoSeccion` «Hoy · N chequeos» (o «{día} · N chequeos»), sin contador duplicado. Las tarjetas de chequeo conservan su lógica y pasan a radios y colores de tokens.
- **RF-7 (Vacío).** `EstadoVacio` icono `camera`: «Sin chequeos hoy.» o «Sin chequeos este día.».

## 3. Fuera de alcance
Registrar el peso sin fotos (idea 1 de `investigacion.md`), cambiar el modal de báscula o el análisis con Gemini.

## 4. Criterios de Aceptación
- **CA-1:** Test de UI: encabezado «Físico» con acción «Editar perfil biométrico»; aparecen «Tu perfil», los chips «Objetivo …» como radios con `aria-checked`, «Nuevo chequeo» y «Hoy · 0 chequeos»; no aparecen «Cambio Físico Editorial», «PASAPORTE BIOMÉTRICO», «registro(s)» ni la fecha ISO.
- **CA-2:** El flujo de caracterización (`caracterizacionCambioFisico.test.js`) sigue funcionando con sus mismas consultas; sus snapshots se regeneran revisando que el diff sea de estilo, textos de RF-1 a RF-7 y orden de bloques (gráfica antes de la captura).
- **CA-3:** `contextoRender.test.js` sigue en verde (todo lo que desestructura un render llega por `ctx`).
- **CA-4:** `npm run gate` en verde.
- **CA-5:** Emulador: Físico a 1.0 y 130 % en `specs/037-rediseno-ui/capturas/fase5/`, sin datos de prueba.
