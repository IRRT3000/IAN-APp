# Plan 223
1. `src/components/SesionEstudioModal.jsx` (~470-480): dentro del `Tocable`, tras el `Feather`, `<Text style={styles.textoConfirmarNuevaMateria}>Añadir</Text>`.
2. Estilo `botonConfirmarNuevaMateria`: `width: 44` → `minWidth: 44`, `flexDirection: 'row'`, `gap: TOKENS.spacing.xs`, `paddingHorizontal: TOKENS.spacing.md`. Nuevo `textoConfirmarNuevaMateria` (`...TOKENS.typography.callout`, `fontWeight: '600'`, `color: TOKENS.colors.textInverse`).
3. Test en `spec222a224`.
