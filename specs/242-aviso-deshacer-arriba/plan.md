# Plan 242
1. `src/components/base/AvisoDeshacer.jsx`: la prop `insetsBottom` pasa a `insetsTop`. El estilo de la capa usa `{ top: insetsTop + TOKENS.spacing.ms + TOKENS.touchTarget.iconButtonSize + TOKENS.spacing.md }`. Se quita el import de `altoBarraPestanas` si queda sin uso. Se actualiza el comentario de cabecera: «encima de la barra» pasa a «bajo la cabecera».
2. `App.js:775`: `<AvisoDeshacer insetsTop={insets.top} />`.
3. Test en `__tests__/spec242a245.test.js` (CA-1). Ajustar los tests que lean `bottom`.
