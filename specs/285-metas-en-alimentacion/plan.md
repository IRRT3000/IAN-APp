# Plan de la Spec 285

## Impacto
- `App.js` no cambia: ya pasa `onRecalcularMetas={abrirRecalculoMetas}` a `NutricionView` (línea ~672) y `abrirRecalculoMetas` cierra Configuración si estuviera abierta, así que funciona igual desde Nutrición.
- `PanelConfiguracionLateral` sigue aceptando la prop `onRecalcularMetas` (App la pasa); solo deja de pintar el botón. Se quita el estilo `botonRecalcularMetas`, que queda sin uso.
- `MenuBienvenida` («Terminar mis metas») no se toca.

## Pasos
1. **`src/components/PanelConfiguracionLateral.jsx`:** borrar el bloque `{typeof onRecalcularMetas === 'function' && !completarPerfilDisponible ? (...) : null}` (~719–732) y el estilo `botonRecalcularMetas`. Dejar la prop en la firma con un comentario «Spec 285: ya no se usa aquí; las metas viven en Nutrición» para no romper a quien la pase (si el lint marca variable sin uso, quitarla de la desestructuración).
2. **`src/components/NutricionView.jsx`:**
   - Importar `Feather` de `@expo/vector-icons` y `formatearCantidadAgua` de `../utils/formatoAgua`.
   - Calcular `aguaMetaMl = metaAgua.guardada ?? metaAguaAutomaticaParaMostrar(perfilUsuario)` y `metaPropia = metaActiva.modo === 'manual' || metaAgua.guardada !== null`.
   - Texto de la fila: `sinMeta ? 'Aún sin meta' : \`${kcal} kcal · P ${p} g · C ${c} g · G ${g} g\`` (gramos con `formatearDecimal`), y debajo `Agua ${formatearCantidadAgua(aguaMetaMl)} · ${metaPropia ? 'Propia' : 'Automática según tu perfil'}` (sin perfil real y sin propia: `Agua … · Sin perfil completo`).
   - `pieLista`: `EncabezadoSeccion etiqueta="Tus metas"`, fila `Tocable` (rol botón, nombre `Calorías y macros: <texto>. <subtexto>`, `onPress={() => setModalMetaVisible(true)}`) con título «Calorías y macros», el texto, el subtexto y `chevron-right`; y, si `perfilReal && typeof onRecalcularMetas === 'function'`, otra fila «Recalcular mis metas» con `onPress={onRecalcularMetas}` y chevron.
   - Pasarlo como `ListFooterComponent={pieLista}` del `FlatList`.
   - Estilos nuevos solo con tokens: `filaMeta` (fila, `minHeight: TOKENS.touchTarget.minSize`, `paddingVertical: spacing.sm`, `gap: spacing.sm`, `alignItems: 'center'`), `tituloFilaMeta` (`T.callout`, 600, `textPrimary`), `textoFilaMeta` (`T.callout`, `textSecondary`, `tabular-nums`), `subtextoFilaMeta` (`T.caption`, `textSecondary`), `pieMetas` (`marginTop: spacing.lg`). Sin borde ni fondo: filas de lista, no tarjeta.
3. **Tests:** `__tests__/spec285MetasEnAlimentacion.test.js` con CA-1 a CA-5 (render de `NutricionView` como en `NutricionView.test.js`, y `PanelConfiguracionLateral` como en `configuracionV2.test.js`). Cambiar `configuracionV2.test.js` (describe «Spec 069») a «no muestra Recalcular mis metas» (CA-4).
4. `npm run gate`. Video ≤30 s en la web: Configuración sin el botón → Nutrición → «Tus metas» → editor y asistente.

## Riesgos
- Un `ListFooterComponent` con hooks o componentes inline: se pasa como elemento (no función) para que no se remonte.
- Tests que cuentan botones en Nutrición por nombre («Editar meta diaria» sigue siendo único; los nuevos tienen otro nombre).
