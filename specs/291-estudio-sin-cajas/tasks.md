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
- [ ] `BotonIA forma="fila"` (CA-4)
- [ ] Resumen y plan en «Con IA» (CA-5)
- [ ] Estadísticas sin cajas (CA-6)
- [ ] Tests Parte B (anotar aquí)
- [ ] gate
