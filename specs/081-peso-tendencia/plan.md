# Plan — Spec 081

## Archivos
- **`src/utils/tendenciaPeso.js`** (nuevo, puro; importa fechas de `dateUtilsLocal`):
  - `ALFA_TENDENCIA = 0.1`, `serieTendencia(puntos)`, `ritmoSemanal(serie)`, `estimarFechaMeta({...})`, `diasEntre(a, b)` con `new Date(anio, mes - 1, dia)` (nunca `new Date('YYYY-MM-DD')`).
  - La fecha estimada: `hoy` + `Math.ceil(semanas * 7)` días, con `obtenerFechaLocal`.
  - `UMBRAL_META_KG = 0.3`, `RITMO_MINIMO = 0.05`, `SEMANAS_MAXIMAS = 104`.
- **`src/services/preferenciaPesoObjetivo.js`** (nuevo): como `preferenciaMetaAgua.js` (`leerPreferencias`, `CLAVE_PREFERENCIAS`, desestructuración al borrar). Validación: número finito entre 20 y 400, redondeado a 1 decimal.
- **`src/components/cambioFisico/GraficaPeso.jsx`**:
  - calcula `serieTendencia(seriePeso(registros, { dias: 0, hoy }))` una vez (todo el historial) y de ahí el ritmo, y la tendencia de cada barra visible se busca por fecha;
  - `alturaBarra` recibe el mínimo y el máximo combinados de pesos y tendencias;
  - marca de tendencia: `View` absoluta dentro de `zonaBarra` con `bottom = altura − 1`;
  - estado `pesoObjetivo` cargado con `cargarPesoObjetivo()` en un efecto con la defensa `activo`;
  - nuevo componente `cambioFisico/ModalPesoObjetivo.jsx` sobre `ModalAccesible` con `TextInput` (`keyboardType="decimal-pad"`, acepta coma), «Guardar» (deshabilitado si no es válido) y «Quitar meta»; usa `mostrarAlerta` si falla el guardado.
  - textos en una función pura `textoFechaMeta(estimacion, metaKg)` exportada para los tests; fecha corta con mes abreviado en español («14 mar 2027»).
- **Tests:** `__tests__/tendenciaPeso.test.js` (CA-1 a CA-3), `__tests__/preferenciaPesoObjetivo.test.js` (CA-4), y casos nuevos en `__tests__/graficaPesoUI.test.js` (CA-5). Si cambian alturas de los tests existentes, se ajustan con la escala combinada (CA-6).

## Riesgos
- El snapshot de caracterización de CambioFisico incluye la tarjeta: se actualiza y se justifica (solo suma líneas).
- `escala4pt.test.js` vigila `cambioFisico/estilosParte2`; los estilos nuevos van en `GraficaPeso` y usan tokens.
- El modal con teclado en Android sigue la Spec 029 (`ModalAccesible` ya lo resuelve).

## Cambios tras la revisión del plan (CAMBIOS_REQUERIDOS, Sonnet; 4 BLOQUEANTES)
- **Precisión (B1).** La media móvil corre en precisión completa. Cada punto devuelve `tendenciaExacta` (sin redondear) y `tendenciaKg` (1 decimal, solo para mostrar). `ritmoSemanal` y `estimarFechaMeta` usan `tendenciaExacta`.
- **Regla del ritmo (B2).** Sea `u` el último punto. Candidatos: puntos con `diasEntre(p, u) ≥ 7`. Se elige el de `|diasEntre − 14|` mínimo; en empate, el más antiguo. Ritmo = (u.tendenciaExacta − p.tendenciaExacta) / (diasEntre / 7), redondeado a 2 decimales solo al devolver. Sin candidatos o con menos de 3 puntos → `null`. Tests: primero a 8 días del último; hueco grande (dos puntos con 40 días entre medias).
- **Orden de `estimarFechaMeta` (B3).** 1) sin tendencia, meta o `hoy` válidos → `null`; 2) |tendencia − meta| ≤ 0,3 → `alcanzada`; 3) ritmo `null` → `null`; 4) |ritmo| < 0,05 → `estable`; 5) el ritmo se aleja → `sentidoContrario`; 6) semanas = |distancia| / |ritmo|; ≤ 104 → `fecha`, > 104 → `lejos`.
- **Datos viejos (B4).** Se proyecta desde la fecha del último punto, no desde `hoy`: `estimarFechaMeta` recibe `desde` (fecha del último punto). Si el último punto tiene más de 21 días respecto de `hoy`, la tarjeta oculta el ritmo y la fecha y muestra «Tu último peso es de hace N días. Anota uno nuevo para ver tu ritmo.» Solo la línea de tendencia se mantiene. Test de UI.
- **Flotantes (M5).** Días = `Math.ceil(Math.round(semanas * 7 * 1e6) / 1e6)`. Test con 1,2 kg a 0,4 kg/sem → 21 días.
- **Botón de meta siempre visible (M6).** «Fijar meta de peso» / «Meta: 75 kg» va fuera de la rama de «menos de 2 puntos», con 0 o 1 punto también.
- **Escala aparte (M7).** `resumen.minimo/maximo` siguen siendo solo pesos (cifras MÍN y MÁX). La escala usa `escalaMin/escalaMax` = mínimo y máximo de pesos y tendencias de las barras visibles. Las fechas de las barras existen siempre en la serie completa (mismo `hoy`, `dias: 0`).
- **Modal (M8).** Se reutiliza `parsearPeso` de `ModalAnotarPeso` (regex sin notación científica; acepta coma). `guardarPesoObjetivo` redondea a 1 decimal y luego valida 20–400. «Quitar meta» solo con meta guardada. El estado deshabilitado va por `Boton deshabilitado` (usa `aria-disabled`; `accessibilityState` está prohibido, INC-015). Error con `accessibilityRole="alert"`. Tras guardar o quitar: cierra y actualiza el estado local con el valor devuelto.
- **Textos (M9).** Formateador propio `formatearRitmo` a 2 decimales con coma, sin «−0,00» (un ritmo que redondea a 0 se muestra «0 kg por semana»). Etiqueta accesible: «bajando 0,4 kilos por semana» / «subiendo…».
- **Respaldo (M10).** Test: preferencias con `pesoObjetivoKg: 'abc'` → la tarjeta muestra «Fijar meta de peso». Aceptado: tras restaurar un respaldo la tarjeta muestra la meta nueva al volver a entrar a Físico.
