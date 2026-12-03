# Spec 270: detalles de accesibilidad y de la tarjeta del día

## Por qué
Ronda 2 de testers (Mariana y Andrés, versión con las Specs 253–262). Quedan tres detalles menores:
- Mariana (web a 390×844): «Los interruptores de Ajustes no anuncian si están encendidos o apagados».
- Mariana: «En la tarjeta del día hay dos botones "+250 ml" iguales, uno encima del otro».
- Andrés: «"Incluir fotos" sigue apagado por defecto» en el respaldo.

## Lo que se encontró al investigar

### 1. Interruptores de Ajustes: ya anuncian su estado (queda fuera)
Todos los interruptores de la app pasan por un único componente, `InterruptorFila` (`src/components/base/InterruptorFila.jsx`). Es el único archivo de `src/` que usa `Switch` (`:15` y `:88`). Lo usan Ajustes (`PanelConfiguracionLateral.jsx:1119`, `:1126` y `:1139`), `SeccionPantalla.jsx:125` y `:141`, `SeccionRecordatorios.jsx:168` y `:208`, `SeccionRecordatoriosHabito.jsx:356`, `HojaOpcionesSerie.jsx:98` y `EditorRutina.jsx:353`.
- **En el teléfono** la fila lleva `accessibilityRole: 'switch'` y `'aria-checked': activo` (`InterruptorFila.jsx:53-54`). El `Pressable` de React Native 0.88 convierte `aria-checked` en `accessibilityState.checked` (`node_modules/react-native/Libraries/Components/Pressable/Pressable.js:211` y `:253`). Es el patrón que ya usa la app. Los tests lo fijan: `spec237.test.js:12` busca el rol `switch` con `checked: true`, y `tecladoYFoco.test.js:145` en adelante prueba el control.
- **En la web**, que es donde probó Mariana, el control es el `input type="checkbox" role="switch"` que crea el `Switch` de react-native-web. Ese input recibe `checked: value` y el nombre (`node_modules/react-native-web/dist/exports/Switch/index.js:127-138`). Un lector de pantalla lee el estado de la casilla nativa («activado/desactivado»).
- **Por qué parecía un fallo:** React escribe `checked` como propiedad del elemento y no como atributo, así que en el HTML inspeccionado no aparece ni `checked` ni `aria-checked`. El estado sí llega al árbol de accesibilidad. Añadir `aria-checked` al input sería incorrecto: las normas de ARIA en HTML piden no ponerlo en un `input type="checkbox"`, que ya expone su estado.
- La única fila con rol `switch` que no es `InterruptorFila` es `FilaWeb` (`SeccionRecordatoriosHabito.jsx:207-209`), y ya lleva `aria-checked={false}` y `aria-disabled`.

Conclusión: no es un fallo y no se cambia código. Si Ian quiere más certeza, se puede comprobar a mano con un lector de pantalla real (NVDA o VoiceOver en la web), pero eso no forma parte de esta spec.

### 2. Dos botones «+ 250 ml» seguidos en Inicio (fallo real)
Inicio pinta dos tarjetas seguidas:
- La tarjeta «Siguiente acción» (`MenuBienvenida.jsx:628-653`, componente `TarjetaSiguienteAccion.jsx:33-44`). Cuando falta agua, `siguienteAccion` propone `{ id: 'agua', texto: '+ 250 ml' }` (`src/utils/siguienteAccion.js:130` y `:203`).
- Justo debajo, la tarjeta del día. Cuando es el consejo (`MenuBienvenida.jsx:704-715`, `TarjetaConsejoDelDia.jsx:67-78`) y el consejo trae `accion: 'agua'`, pinta otro botón «+ 250 ml» (`ACCIONES_CONSEJO.agua`, `src/utils/consejoDiario.js:21`).

Los dos botones tienen el mismo texto y el mismo nombre accesible («+ 250 ml: sumar un vaso de agua») y hacen lo mismo: suman un vaso con `useSumarVaso`. Como el consejo casi siempre habla de agua, Mariana lo vio a menudo. Pasa lo mismo, aunque menos, con «Registrar comida», «Empezar ejercicio» y «Ver tu año», que existen en las dos tarjetas con el mismo texto.

### 3. «Incluir fotos» apagado por defecto (decisión: se mantiene apagado)
La casilla vive en `SeccionRespaldo.jsx:171-185` y empieza apagada (`useState(false)`, `:56`). Hoy solo dice «Incluir fotos (archivo más grande)», y la pista accesible dice «El archivo será más grande». En ningún sitio se avisa de que, sin marcarla, las fotos no viajan. Las fotos que guarda la app son las de Físico (`useAccionesCambioFisico.js:375`, carpeta `fisico`) y las de comidas (`NutricionView.jsx:438`, carpeta `comidas`). Se mantiene apagada porque en la web las fotos van en base64 y hacen el archivo enorme. Se añade una frase visible que diga lo que se pierde. Se descarta mostrar el tamaño aproximado, porque obligaría a leer todas las fotos antes de exportar.

## Criterios de aceptación
- **CA-1 (un solo botón igual):** si el botón de la tarjeta del consejo tendría el mismo texto que el botón de la tarjeta «Siguiente acción» que se ve encima, la tarjeta del consejo no pinta su botón. El título y el texto del consejo se siguen viendo. Test de render: con la siguiente acción «+ 250 ml» y un consejo con `accion: 'agua'`, Inicio tiene exactamente 1 botón «+ 250 ml: sumar un vaso de agua», y el texto del consejo sigue en pantalla.
- **CA-2 (botones distintos no se tocan):** si los textos son distintos (por ejemplo, la siguiente acción es «+ 250 ml» y el consejo es «Registrar comida»), se ven los dos botones como hoy. Lo mismo pasa si la tarjeta «Siguiente acción» aún no se pinta (sin `motivacion.cargado` o sin `datosCargados`). Test de render de la tarjeta y de Inicio.
- **CA-3 (frase del respaldo):** con la casilla «Incluir fotos» apagada, debajo de ella se lee «Sin fotos: tus fotos de físico y comida no se guardan en el respaldo.». Al marcar la casilla, la frase desaparece. La casilla sigue apagada al abrir la sección. Test de render en `seccionRespaldo.test.js`.
- **CA-4:** los tests que ya existen siguen en verde (`npm run gate`).

## Fuera de alcance
- Los interruptores (hallazgo 1): ya anuncian su estado en el teléfono y en la web. Ver la explicación de arriba.
- Encender «Incluir fotos» por defecto: Ian decidió mantenerlo apagado.
- El tamaño aproximado del respaldo.
- Cambiar los textos de los botones, el orden de las tarjetas de Inicio o la lógica de `siguienteAccion` y del consejo (eso es de la Spec 263).
- El resto de hallazgos de los mismos informes, que van en otras specs.
