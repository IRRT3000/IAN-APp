# Plan Spec 252

Los 117 archivos crean sus estilos con `StyleSheet.create` al cargarse, con los valores de `TOKENS.colors`. Por eso el tema se aplica una sola vez, antes de cargar `App`, y cambiarlo reabre la app (`reloadAppAsync` de `expo`, que en la web recarga la página). Así no se toca ninguna pantalla.

1. `src/theme/tokens.js` (CA-1, CA-4):
   - `PALETA_CLARA` con las mismas claves que `colors` (valores medidos en spec: textPrimary #1A1917, textSecondary #4F4C47, textMuted #5F5C56, canvas #F4F3EF, surface #FFFFFF, surfaceElevated #FAF9F6, surfaceInteractive #E9E7E2, accent #4C6B49 con onAccent #FFFFFF, etc.; dato, grupoMuscular, escalaComprension y heatmap con tonos más oscuros o invertidos).
   - `aplicarTema(tema)`: si es `'claro'`, copia cada clave de `PALETA_CLARA` en `TOKENS.colors` (mismo objeto, nuevos objetos anidados) y recalcula los alias de `typography` (hero, title, subtitle, labelCategory, metricValue, metricLabel). Guarda el tema activo; `temaActivo()` lo devuelve.
2. `src/services/preferenciaTema.js` (CA-2, CA-3, CA-5): `TEMAS`, `resolverTema(preferencia, esquemaSistema)`, `leerPreferenciaTema()` (clave `tema` del objeto de preferencias de `sonidos`; nunca lanza; desconocido = `'sistema'`), `guardarTema(valor)` (escribe y lanza si falla).
3. `index.js` (CA-4, CA-6): componente raíz `Arranque` que lee la preferencia, llama a `aplicarTema(resolverTema(pref, Appearance.getColorScheme()))`, pone el fondo del `body` en la web y solo entonces hace `require('./App')`. Mientras tanto devuelve `null`.
4. `App.js` (CA-6): `<StatusBar style={temaActivo() === 'claro' ? 'dark' : 'light'} />`.
5. `SeccionPantalla.jsx` (CA-5): bloque «Tema» arriba, grupo de radio con `Chip` (como «Tamaño de texto»), nota «La app se vuelve a abrir para aplicar el tema.». Al elegir: `guardarTema` y `reloadAppAsync()`; si falla, `mostrarAlerta`.
6. `app.json` (CA-7): `userInterfaceStyle: "automatic"`.
7. Test `__tests__/spec252.test.js`: claves iguales y contrastes (CA-1), resolverTema (CA-2, CA-3), aplicarTema cambia colors y alias (CA-4), la sección guarda y recarga (CA-5).
8. Revisión visual: build web, forzar `tema: 'claro'` y capturar Inicio, Entrenos, Nutrición, Configuración y el alta.
