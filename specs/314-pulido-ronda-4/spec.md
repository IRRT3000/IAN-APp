# Spec 314: pulido de la ronda 4

## Por qué
Ronda 4 de testers (mañana del 4 de diciembre, build ad73095, IA real). Notas: Valeria 7,5/7, Mateo 7,5/7, Camila 7,5/7, Rosa 7/6,5. Casi todas las quejas de la ronda 3 salen arregladas. Las de esta ronda son:
- Los cuatro testers dicen que el aviso «Comida guardada», «Peso guardado» o «Cardio guardado», que ahora sale abajo, tapa justo lo que se acaba de guardar: «Otra cantidad», la fila del peso o la comida.
- Rosa: en tema claro, el anillo de foco del teclado en la web casi no se ve (claro sobre claro, cerca de 1,1:1).
- Mateo: en Estudio > Estadísticas, con una sola semana de datos, «Esta semana» y «Media semanal» muestran la misma cifra.
- Rosa y Mateo: «Meta» de Nutrición parece una etiqueta, no un botón (32 × 20 px visibles).
- Valeria y Rosa: el ejemplo «Ej. 450» de los campos de la comida a mano va en negrita y parece un valor ya escrito.
- Valeria: al tocar el anillo Ánimo en Inicio, la tarjeta «¿Cómo estás hoy?» queda bajo la cabecera compacta.
- Revisión de la Spec 313: el ejemplo de la regla 11 del análisis de sesión es una lista de series y choca con la regla 13 nueva.
- Android (verificación de la 312): con letra grande, la franja «Sumaste 250 ml · Deshacer» tapa la pista «Desliza para ver más» de la hoja Registrar.
- Revisión de la Spec 312: el nombre accesible del botón «Convertir» del modo en vivo no contiene su texto visible (WCAG 2.5.3).

## Criterios de aceptación
- **CA-1** `ConfirmacionGuardado` se pinta sobre la barra de pestañas. Usa `bottom: Math.max(insetsBottom, 8)` y la altura visible de la barra, `altoBarraPestanas(insetsBottom) - Math.max(insetsBottom, 8)`, con la cápsula centrada. Así no tapa contenido de la pantalla: durante 1,6 s solo cubre la navegación. Sigue con `pointerEvents="none"`.
- **CA-2** Anillo de foco web de dos tonos en `public/index.html`: `outline: 2px solid #1A1917` con `outline-offset: 2px` y `box-shadow: 0 0 0 2px #EDEBE6`. Se ve sobre fondo claro y oscuro. Es CSS del HTML base, fuera de los tokens de RN, como el anillo actual.
- **CA-3** `EstadisticasEstudioCard`: cuando la semana del primer registro es la semana mostrada, es decir, solo cuenta una semana (`primeraDesde === inicioSemana(ancla)`), no se pinta la cifra «Media semanal».
- **CA-4** «Meta» de Nutrición pasa a decir «Editar meta», con el icono Feather `edit-2` delante. Tiene `minHeight: TOKENS.touchTarget.minSize` y `justifyContent: 'center'`. Su etiqueta accesible no cambia.
- **CA-5** En `ModalComidaManual`, los campos de macros vacíos se pintan con `fontWeight: '400'`, así el ejemplo «Ej. 450» no parece un valor. Con valor escrito se ven como ahora.
- **CA-6** `irACheckin` en `MenuBienvenida` resta también `TOKENS.touchTarget.barHeight`, la altura de la cabecera compacta, para que el título de la tarjeta quede visible.
- **CA-7** Prompt del análisis de sesión (`utils/analisisSesion.js`):
  - la regla 9 pasa a «Si citas el peso de una serie, cítalo tal como está en los datos; …»;
  - el ejemplo de la regla 11 pasa a «por ejemplo, «llegaste a 16 repeticiones de fondos»».
- **CA-8** `LiveModeModal`: la etiqueta accesible del botón «Convertir» empieza por «Convertir», por ejemplo «Convertir: abrir la calculadora de peso».
- **CA-10** `HojaRegistro`: la pista «Desliza para ver más» no se pinta mientras está la franja «Sumaste…» (`quedaMas && !sumado`). En Android, con letra grande, la franja la tapaba por completo (verificación de la Spec 312).
- **CA-9** `__tests__/spec314PulidoRonda4.test.js` cubre CA-1, CA-3 a CA-8 y CA-10, y para CA-2 comprueba el CSS. Los tests que fijaban lo anterior se actualizan a propósito. `npm run gate` en verde.
