# Spec 290: Físico sin cajas (línea de tiempo con fotos)

## Por qué
Plan «IXN sin cajas» (2026-12-03). Ian eligió para Físico la mezcla recomendada de las dos maquetas en grises (`/mnt/project-files/ixn-sin-cajas/fisico-ab.png`): la B («línea de tiempo con fotos») con Cambio, Mínimo y Máximo en columnas como la A. Decisiones del grill-me que aplican: 8 (cifra principal = peso de tendencia, báscula debajo), 9 (perfil abajo como lista; Objetivo deja de ser 4 chips), y de los testers: recuperar «−X kg en N días» con una línea que explique la tendencia y mínimo/máximo.

Hoy Físico apila tres cajas: «Tu perfil» (rejilla 2×2 y 4 chips de objetivo), «Evolución del peso» (chips de rango en caja y 4 casillas) y «Nuevas fotos de progreso», y luego un historial de tarjetas grandes.

## Qué cambia (de arriba abajo)
1. **Cifra principal.** Bajo el encabezado de la pestaña, `CifraHeroe` con el peso de tendencia actual («79,7» + «kg de tendencia»). Debajo, en una línea, la báscula: «Hoy pesaste 79,6 kg» (o «El 16 nov pesaste…» si el último no es de hoy).
2. **Gráfica de línea.** La gráfica de barras pasa a una línea, como la maqueta y como `GraficaEjercicio`: pesos reales en línea fina `borderStrong`, tendencia en línea gruesa `textPrimary` con un punto final. Sin caja ni título «Evolución del peso».
3. **Rangos bajo la gráfica.** A la izquierda el periodo («06/09 — 28/11»); a la derecha 30 d / 90 d / 1 año / Todo como texto, el elegido en `textPrimary` con raya salvia de 2 px. Sin chips en caja.
4. **Tres columnas.** Cambio, Mínimo y Máximo del periodo, en cifras Barlow sin fondo. «Actual» sale (ya está en la cifra y la línea de báscula).
5. **Frase de ritmo.** Una frase con raya fina a la izquierda: el ritmo semanal y la meta («Bajas 0,4 kg por semana. A este ritmo llegas a 76 kg hacia el 12 de enero.»). Debajo, en pequeño, la explicación de la tendencia («Tu peso sin los altibajos de cada día…»). No es una llamada nueva a la IA: son los textos que ya calcula `GraficaPeso`.
6. **Fotos.** Sección «Fotos» con «Comparar» a la derecha (compara el último chequeo con fotos con el anterior; solo si hay 2 o más). Tira horizontal: primero una casilla «Nuevas» con «+» (en el teléfono pregunta Cámara o Galería; en la web abre la galería), después la primera foto de cada chequeo, del más nuevo al más viejo, con su fecha. Si hay fotos elegidas, debajo aparecen igual que hoy (miniaturas, «Continuar a báscula y hora», «Limpiar», análisis, errores) pero sin caja.
7. **Historial.** Sección «Historial». Cada registro es una fila con la fecha a la izquierda (día grande y mes abreviado, solo en la primera fila de cada fecha), sin tarjetas ni encabezados de fecha aparte.
   - Solo peso: «79,6 kg» y debajo «Peso · 7:40 · Mañana»; a la derecha el botón borrar de siempre.
   - Chequeo con fotos: «80,1 kg · 3 fotos», debajo el resumen en 2 líneas como máximo y a la derecha la nota grande «7/10». Al tocar la fila se abre debajo el detalle de hoy (fotos, resumen, balance, puntos clave, comparativa, Comparar y Borrar) sin caja; al volver a tocar se cierra.
8. **Perfil abajo.** Sección «Perfil» al final como lista (`FilaLista`): Objetivo (abre una hoja con las 4 opciones), Meta de peso (abre el modal de meta de hoy), Estatura y Edad y experiencia (abren la edición del perfil). Sin perfil completo, Estatura y Edad se cambian por una fila «Completar perfil».
9. **«Anotar peso» fijo abajo.** Pasa a una barra fija sobre las pestañas, como «Registrar» en Inicio. El estado vacío ya no lleva su propio botón.

## Criterios de aceptación
- CA-1: (decide el historial total, no el rango) con 2 o más pesos, Físico muestra `CifraHeroe` (`testID="hero-fisico"`) con el último `tendenciaKg` de `serieTendencia` (todo el historial) con coma decimal y unidad «kg de tendencia», y la línea «Hoy pesaste X kg» / «El {fecha corta} pesaste X kg». Con 1 peso, la cifra es ese peso con unidad «kg» y la línea dice «Anota otro día para ver tu tendencia». Sin pesos no hay cifra. Si el rango elegido tiene menos de 2 puntos pero el historial sí, la cifra y la línea siguen y en lugar de gráfica y columnas se lee «Pocos pesos en este periodo. Elige un periodo más largo.».
- CA-2: la gráfica es SVG (`react-native-svg`) con dos `Polyline` (real y tendencia) y un `Circle` final, sin barras (`tendencia-peso-i` desaparece). Sigue teniendo un solo nombre accesible con `textoResumenPeso`.
- CA-3: los rangos siguen siendo `radiogroup` con `radio` y `aria-checked`; el elegido no tiene `backgroundColor` y lleva un indicador de 2 px en `accent`. Se ve el periodo «dd/mm — dd/mm».
- CA-4: hay 3 columnas «Cambio», «Mínimo», «Máximo» sin fondo ni borde y no hay «Actual». Se leen agrupadas como hoy.
- CA-5: la frase de ritmo sale de una función pura nueva `fraseRitmo(ritmo, textoMeta)` y se pinta en un solo `Text` con borde izquierdo de 2 px (`borders.widthFocus`) en `borderStrong`. Casos exactos (ritmo con `formatearRitmo`):
  - ritmo < 0: «Bajas 0,4 kg por semana.»
  - ritmo > 0: «Subes 0,4 kg por semana.»
  - ritmo 0 (o redondea a 0): «Te mantienes estable.»
  - ritmo null: sin frase de ritmo.
  - Si hay `textoMeta` (de `textoFechaMeta`) se añade detrás con punto: «Bajas 0,4 kg por semana. A este ritmo llegas a 76 kg hacia el 12 ene 2027.» Con `estado: 'estable'` no se repite «Tu peso está estable».
  - Peso viejo (> 21 días): solo el aviso de hoy «Tu último peso es de hace N días. Anota uno nuevo para ver tu ritmo.», sin ritmo.
  La ayuda de tendencia sigue debajo.
- CA-6: la sección «Fotos» tiene la casilla «Nuevas» (rol button, etiqueta «Nuevas fotos de progreso») y una miniatura por chequeo con fotos (como máximo 8, etiqueta «Fotos del {fecha}»). «Comparar» solo aparece con 2 o más chequeos con fotos y llama a la misma acción que el «Comparar» de la fila. En nativo, «Nuevas» ofrece Cámara y Galería con `mostrarAlerta`; en web abre la galería.
- CA-7: en el historial no hay `Tarjeta` ni ítems `tipo: 'fecha'`; la fecha se ve en la columna izquierda solo en la primera fila de cada día. Las filas de chequeo tienen rol button y `aria-expanded`, y al tocarlas muestran el detalle. Los botones borrar conservan sus etiquetas («Borrar peso de X kg»).
- CA-8: «Tu perfil» y los chips de objetivo desaparecen; al final de la lista hay «Perfil» con las filas descritas. La fila Objetivo y el check de la hoja usan `objetivoActivo` (regla de las Specs 105 y 107: sin perfil real ni objetivo elegido no hay ninguno marcado y la fila dice «Sin elegir»). La hoja de objetivo usa `cambiarObjetivo` (con su aviso a menores y su «Deshacer») y se cierra al elegir. La meta de peso se lee en un solo sitio (hook `usePesoObjetivo`) que comparten la fila y la gráfica.
- CA-9: hay una barra fija «Anotar peso» (`testID="barra-anotar-peso"`, etiqueta accesible «Anotar peso sin fotos», la de hoy) con el único botón `primario` de Físico; la lista deja abajo un hueco de su alto. El estado vacío no tiene botón. `spec164UnaAccion` sigue en verde.
- CA-10: `renderCabeceraLista.js`, `renderizarTarjetaCambio.js` y `GraficaPeso.jsx` no importan ni pintan `Tarjeta` (el test busca `import … Tarjeta` y `<Tarjeta`) y sus estilos no tienen hex ni números sueltos (márgenes, altos y anchos con tokens; los `size` de iconos Feather se aceptan).
- CA-11: los tests y snapshots que fijaban la estructura vieja se actualizan a propósito (lista en `tasks.md`). `npm run gate` en verde.

## Fuera de alcance
- Llamadas nuevas a la IA (una frase de IA sobre el progreso del peso sería una idea nueva: se propone aparte).
- Los modales de báscula, anotar peso y meta (Spec 295).
- Cambiar cómo se guardan las fotos o los registros.
