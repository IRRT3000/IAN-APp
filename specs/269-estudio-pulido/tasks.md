# Tareas Spec 269
- [x] Cronómetro con materia, lógica (CA-3): `iniciarCronometro(ahora, materiaId)`, `leerEstadoCronometro` conserva `materiaId`, `ultimaMateriaUsada`; `useCronometroEstudio` pasa y devuelve `materiaId`.
- [x] Hoja «¿Qué vas a estudiar?» (CA-1, CA-2): `estudio/HojaMateriaCronometro.jsx` nueva; `EstudioView` la abre si hay materias activas y arranca directo si no.
- [x] Materia en «Nueva sesión» al terminar (CA-3): prop `materiaInicial` en `SesionEstudioModal`.
- [x] Plan que se queda (CA-4, CA-5): `leerUltimoPlanRepaso(hasta)` en `services/planRepaso.js`; la tarjeta lo usa, muestra «Plan del …» y oculta la nota de desactualizado en planes de otro día.
- [x] Prompt y esquema (CA-6, CA-7, CA-8): «estudiado hoy/ayer/hace N días», regla de partes del mismo tema, `minutos` en esquema, validador y validez guardada; «Hoy · 20 min» en la tarjeta.
- [x] Horizontal en la web (CA-9, CA-10): `esVentanaBaja`, `useVentanaBaja`, `altoBarraPestanas(…, baja)`, `paddingBarraAccion`; pestañas compactas sin etiqueta; barras de Estudio e Inicio compactas; cabecera de Estudio dentro de la lista con alto bajo.
- [x] Tests: `__tests__/spec269.test.js` (19 tests); actualizado `cronometroEstudioUI.test.js` (ayudante `iniciar` toca «Empezar el cronómetro» y la clave esperada lleva `materiaId: 'm1'`); `spec117Logica` y `spec117UI` no necesitaron cambios (ninguna aserción dependía del texto viejo ni del esquema exacto).
- [x] Medida con Playwright a 844×390 y 390×844 (CA-9, CA-10), anotada aquí.
  - Antes (build de la Spec 262, 844×390, cronómetro en marcha): pestañas 65 px; barra de Estudio 85 px (y 241–326); lista desde y = 262, tapada por la barra: 0 px de sesiones visibles. Captura en `/tmp/claude-0/pw269/antes-844x390.png`.
  - Después, 844×390: pestañas 53 px (y 337–390); barra de Estudio 61 px (y 277–338); la cabecera (semana y filtros) va dentro de la lista, que empieza en y = 0: lista visible 277 px (≥ 195). Inicio: «Registrar» 61 px, su borde de abajo (338) toca el de arriba de las pestañas (337), sin hueco. Captura en `/tmp/claude-0/pw269/despues-844x390.png`.
  - Después, 390×844: pestañas 77 px y barra de Estudio 85 px, iguales a la build vieja medida con el mismo guion (pestañas 77, barra 85, lista desde y = 282 en las dos). Nota: el «65 px» de CA-10 era el alto de las pestañas en horizontal en la build vieja; en vertical medían 77 ya antes. La comparación antes/después es la que vale: sin cambios.
  - Foco en la web (Spec 108): tras «Empezar» el foco cae en «Pausar cronómetro» (también con `reducedMotion: 'reduce'`); la hoja salió con la materia marcada y la clave guardó `materiaId`. Guion en `/tmp/claude-0/pw269/medir-despues.js`.
- [x] `npm run gate` una vez al final: 324 suites, 5002 tests en verde; lint 0 errores (4 avisos ajenos en `spec153NumerosCifras.test.js`); `bundle:check` bien.
- [x] Actualizar `MEMORY.md` y `TROUBLESHOOTING.md` (INC-052, foco al arrancar desde la hoja).

## Desviaciones
- Riesgo 1 del plan confirmado: en la web, arrancando en el toque de «Empezar», el foco acababa en el título de la pantalla (H1) porque el modal devuelve el foco al fundirse, después del `setTimeout(0)` de la barra. Se aplicó la salida que el plan preveía: en la web, «Empezar» guarda la materia en una ref y cierra la hoja; el cronómetro arranca en `onDismiss` de la hoja (prop nueva `onCerrada` de `HojaMateriaCronometro`, pasada como `onDismiss` a `ModalAccesible`). En nativo arranca al momento, como en el plan.
- `materiaInicial` de la hoja se calcula solo mientras la hoja está visible (`hojaMateriaVisible ? ultimaMateriaUsada(...) : null`) para no ordenar las sesiones en cada render de Estudio (el cronómetro re-renderiza cada segundo). La hoja reinicia su elección al abrirse, así que el valor que cuenta es el de ese momento.
- `ultimaMateriaUsada` compara `creadaEn` como número (es `Date.now()` en `estudioStorage`).
- En `BarraNavegacionInferior` el `paddingBottom` se calcula como `altoBarraPestanas(insets.bottom, baja) - (baja ? minSize : barHeight)`, que deja el mismo inset que antes; el alto total con `baja` es 44 + 8 + 1 = 53 px.
- En el test, el `radiogroup` «Materia» se comprueba con `getByLabelText('Materia').props.accessibilityRole` (como otros tests del repo): `getByRole('radiogroup')` no encuentra una `View` no accesible.
- Riesgo 2 (cabecera dentro de la lista se vuelve a montar al cambiar de día): no se revisó a mano más allá de la medida; queda anotado.
