# Plan — Spec 140

1. **`utils/buscarPlatos.js`.** `buscarPlatos` acepta `historial = []` (lista de `{ nombre, calorias, proteinas,
   carbohidratos, grasas }`). Con texto: filtra con `coincide`, quita los nombres que ya están en `misComidas`
   (comparando con `normalizarBusqueda` en los dos lados), conserva el orden por recencia y solo sube los que
   empiezan por el texto (orden estable), toma 5 y los convierte con `aResultado` y `origen: 'historial'`
   (`id: 'hist-' + normalizarBusqueda(nombre)`, `kcal` desde `calorias`, `porcion: ''`). Orden final: mías, historial,
   comunes, con el tope de 20 (con 20 o más de Mis comidas que coinciden, el historial no cabe: aceptado).
   Sin texto no se usa. Docstring: `origen: 'mias'|'historial'|'comun'`.
2. **`NutricionView.jsx`.** `const historialPlatos = useMemo(() => (buscar.visible ? comidasRecientes(listaComidas,
   fechaHoy, { dias: 180, max: 500, macrosExactas: true }) : []), …)` (solo con la hoja abierta). En
   `utils/comidasRecientes.js`, la opción nueva `macrosExactas` usa `macroExacta` (1 decimal) en vez del redondeo
   a entero; por defecto no cambia nada. y se pasa a `HojaBuscarPlato` como `historial`. Añadir la línea de pista bajo el
   `EncabezadoSeccion` de la lista cuando `comidasDelDia.length > 0` (`Text` de `components/base/Texto`, color `TOKENS.colors.textSecondary` y la tipografía de texto pequeño que ya usan las notas de Nutrición; no táctil).
3. **`HojaBuscarPlato.jsx`.** Recibe `historial` y lo pasa a `buscarPlatos`. Sección «De tu historial» con el mismo
   `FilaResultado` (detalle «N kcal», sin «aproximado»). `etiquetaResultado` con rama propia para `'historial'`:
   «Nombre, N kilocalorías, de tu historial». Key de fila `h-${id}`.
4. **`LiveModeModal.jsx`** (después de la Spec 139, sobre su código). `puedeEliminar={series.length > 1 || !esEdicion}`:
   en edición con una sola serie sigue sin «Eliminar» (no se guarda un registro en blanco).
   `eliminarDesdeOpciones`: la guarda pasa a `if (idx === null) return`. Con una sola serie (fuera de edición) llama a
   `vaciarUnicaSerie()`: fila `{ serie: 1, peso: '', repeticiones: '' }` sin `hecha`, `tipo`, `rpe`, `asistida` ni
   `copiaAuto` (solo conserva `segundos: true`); cancela `esperaFilaRef`, `filasCompletadasRef.current = new Set()`,
   `setCampoActivo(null)`, quita los errores de la fila, y `seriesRef.current` + `setSeries` +
   `persistirDraftInmediato` (patrón de `subirPesoPlan`). Anuncia «Serie 1 vaciada». Con varias, igual que hoy.
   Comentario de `HojaOpcionesSerie.jsx:4` al día.
5. **Pruebas** `__tests__/spec140ComidasSeries.test.js`: `buscarPlatos` con historial (CA-2 a CA-5), render de la
   pista (CA-1) y de la hoja de opciones con una serie (CA-6), incluido: fila hecha → vaciar → escribir y
   marcar otra vez funciona (arranca el descanso), y en edición con una serie no hay «Eliminar».
   Reescribir `__tests__/spec121HojaOpciones.test.js:68-76`: con una serie fuera de edición SÍ hay «Eliminar serie 1».
