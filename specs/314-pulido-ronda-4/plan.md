# Plan de la Spec 314

1. **CA-1** `src/components/base/ConfirmacionGuardado.jsx`:
   - en el estilo inline de la capa, `bottom: Math.max(insetsBottom, 8)` y `height: altoBarraPestanas(insetsBottom) - Math.max(insetsBottom, 8)`;
   - `capa` recibe `justifyContent: 'center'`;
   - quitar el import de `ALTO_BARRA_ACCION_FIJA` si queda sin uso;
   - reescribir el comentario de cabecera (líneas 2-3);
   - actualizar a propósito `__tests__/spec312PulidoRonda3.test.js:52` y `__tests__/spec308QueNadaTape.test.js:50`, que esperan `altoBarraPestanas + ALTO_BARRA_ACCION_FIJA + spacing.sm`, quitar de sus imports lo que quede sin uso y añadir un caso con insets 0.
2. **CA-2** `public/index.html`, en la regla de `:focus-visible`: cambiar `outline` y añadir `box-shadow`, más un comentario «Spec 314». Si existe `dist/index.html`, no tocarlo: es salida de build. Actualizar a propósito el regex de `__tests__/spec163Tocable.test.js:71` y el comentario de `public/index.html:37`.
3. **CA-3** `src/components/EstadisticasEstudioCard.jsx`:
   - `const unaSemana = primeraDesde === lunes;`
   - con `unaSemana`, no se pinta la segunda `<Cifra>`.
   - Actualizar a propósito `__tests__/spec288TextoSinRelleno.test.js:115-126`, que tiene una sola semana: ese caso ya no lleva «Media semanal»; añadir otro con datos de 2 semanas que sí la lleve.
4. **CA-4** `src/components/NutricionView.jsx`, en `enlaceMeta` (~línea 912):
   - el contenido pasa a ser una fila con `<Feather name="edit-2" size={14} color={C.textPrimary} />` y el texto «Editar meta»;
   - el estilo `enlaceMeta` añade `minHeight: TOKENS.touchTarget.minSize`, `flexDirection: 'row'`, `alignItems: 'center'` y `gap: TOKENS.spacing.xs` y `justifyContent: 'center'`; actualizar el comentario de la línea 911.
   - Actualizar a propósito `__tests__/spec168Encabezado.test.js:76` (`getByText('Meta')` → `'Editar meta'`).
   - Comprobar que Feather ya está importado.
5. **CA-5** `src/components/ModalComidaManual.jsx`, en el `inputMacro` (~línea 536): `style={[styles.inputMacro, valor === '' && styles.inputMacroVacio]}`, con `valores[campo.clave] === ''`, y añadir `inputMacroVacio: { fontWeight: '400' }` en los estilos `propios` del mismo archivo (el `inputMacro` viene de estilos compartidos).
6. **CA-6** `src/components/MenuBienvenida.jsx:170` (`irACheckin`): restar `TOKENS.touchTarget.barHeight + TOKENS.spacing.md`.
7. **CA-7** `src/utils/analisisSesion.js`: cambiar el texto de las reglas 9 y 11. Actualizar a propósito `__tests__/spec256.test.js:180` y `__tests__/spec313IaCoherente.test.js:170`, que esperan el texto viejo de la regla 9.
8. **CA-8** `src/components/LiveModeModal.jsx` (~línea 1535): `accessibilityLabel="Convertir: abrir la calculadora de peso"`. Ningún test busca la etiqueta vieja.
9. **CA-10** `src/components/inicio/HojaRegistro.jsx:308`: cambiar `{quedaMas ? (` por `{quedaMas && !sumado ? (`.
10. **CA-9** Crear el test nuevo, anotar en `tasks.md` los tests actualizados (spec288, spec168, spec256, spec313, spec163, spec312 y spec308) y correr `npm run gate`.
