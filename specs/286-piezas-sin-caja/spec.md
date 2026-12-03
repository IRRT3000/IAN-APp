# Spec 286: piezas base para una app sin cajas

## Por qué
Ian (2026-12-03): IXN se ve «hecha con IA» porque casi todo vive en tarjetas y paneles con borde. Plan aprobado y grill-me en el doc «IXN sin cajas» (https://claude.ai/artifact/YUG1pAznj4V8DVfH9kAN8M) y en `/mnt/project-files/ixn-sin-cajas/grill-me.md`.
Esta spec solo crea las piezas que usarán las pestañas (Specs 290 a 297) y quita el borde a los botones secundarios y a los chips. No reacomoda ninguna pantalla.

## Qué cambia
1. **`Seccion`** (nuevo, `base/Seccion.jsx`): bloque sin fondo ni borde. Encabezado opcional con `EncabezadoSeccion` (título y acción) y su contenido debajo. Separa de lo anterior con `layout.sectionGap` (32), salvo `primera`.
2. **`FilaLista`** (nuevo, `base/FilaLista.jsx`): fila de lista a todo el ancho, sin caja. Icono Feather opcional a la izquierda, título y detalle (segunda línea gris) en el centro, valor a la derecha y flecha si se puede tocar. Línea fina debajo salvo en la última. Alto mínimo 48. Al presionar se pinta `surfaceInteractive`. Con letra grande (escala efectiva > 1,2) el valor baja debajo del detalle para no pisarse a 320 px.
3. **`Separador`** (nuevo, `base/Separador.jsx`): línea fina (`StyleSheet.hairlineWidth`, color `borderDefault`) con sangría opcional.
4. **`CifraHeroe`** (nuevo, `base/CifraHeroe.jsx`): la cifra principal de una pantalla en `metricXL`, su unidad al lado y una línea de contexto debajo. Un solo nodo accesible. Con `cumplida`, la cifra va en salvia con un check. Con `onPress`, es un botón (para el cambio «quedan / comidas» de Nutrición).
5. **Botón secundario y chips sin borde visible.** `Boton variante="secundario"`, `BotonIA` sin IA disponible y `Chip` sin seleccionar pasan a fondo tenue `surfaceInteractive` con el borde del mismo color (se conserva el ancho del borde para que nada salte de tamaño). Al presionar, `borderDefault`. El primario, el fantasma, el peligro y el chip seleccionado no cambian. Así siguen viéndose tocables (pedido de los testers) sin ser cajas.

## Criterios de aceptación
- CA-1: `Seccion` con `titulo` pinta un encabezado con rol `header` y sus hijos; su estilo no tiene `backgroundColor`, `borderWidth` ni `borderRadius`. Sin `primera` lleva `marginTop: layout.sectionGap`; con `primera`, 0. Con `accion` muestra el enlace de `EncabezadoSeccion` y llama a su `onPress`.
- CA-2: `FilaLista` con `onPress` es un único botón cuyo nombre accesible junta título, detalle y valor (o `etiqueta` si se pasa); tocarlo llama a `onPress` una vez; muestra `chevron-right`. Sin `onPress` no es botón ni muestra flecha. Su alto mínimo es `touchTarget.minHeight`; no tiene `backgroundColor` en reposo ni `borderRadius`. Lleva línea inferior de `StyleSheet.hairlineWidth` en `borderDefault`, salvo con `ultima`.
- CA-3: con escala efectiva de texto > 1,2, `FilaLista` pinta el valor debajo del título y no a su derecha.
- CA-4: `Separador` mide `StyleSheet.hairlineWidth` de alto, color `borderDefault`, y con `sangria` aplica ese `marginLeft`.
- CA-5: `CifraHeroe` es un solo nodo accesible con nombre «valor unidad, contexto» (o `etiquetaAccesible`); la cifra usa `typography.metricXL`. Con `cumplida` la cifra es `colors.accent`, hay un icono `check` y el nombre termina en «, meta cumplida». Con `onPress` tiene rol botón y lo llama al tocar.
- CA-6: `Boton variante="secundario"` y `Chip` sin seleccionar tienen `backgroundColor` y `borderColor` = `colors.surfaceInteractive`; `BotonIA` sin IA disponible y el botón secundario de `DialogoApp` igual que el secundario. Al presionar el secundario, fondo y borde = `borderDefault`. El primario y el chip seleccionado conservan sus colores.
- CA-7: las cuatro piezas se exportan desde `base/index.js` y solo usan tokens (sin hex ni tamaños sueltos). Tests en `__tests__/spec286PiezasSinCaja.test.js`.
- CA-8: los tests que fijaban el borde viejo del secundario (p. ej. `spec167IA`) se actualizan a propósito y se anotan en `tasks.md`. `npm run gate` en verde.

## Fuera de alcance
- Usar las piezas en las pestañas (Specs 290 a 297), la cabecera (287), los textos (288) y los colores de las barras (289).
- Cambiar `Tarjeta`, `EncabezadoSeccion` o `Metrica`.
