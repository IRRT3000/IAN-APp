# Spec 294: Inicio sin cajas («Anillos y frase»)

## Por qué
Plan «IXN sin cajas» (2026-12-03). Ian eligió para Inicio la maqueta A «Anillos y frase» (`/mnt/project-files/ixn-sin-cajas/inicio-ab.png`, grill-me 22). Grill-me: anillos 2×3, la frase y luego «Hoy te falta», se quedan constancia y calendario. Hoy Inicio es una pila de tarjetas: constancia, siguiente acción, tarjeta del día (consejo, ánimo y sueño, etc.) y el calendario en caja.

## Qué cambia (de arriba abajo)
1. **Anillos** sin cambios.
2. **La frase sin caja.** La siguiente acción (`siguiente-accion`) pasa a texto (`headline`, `textPrimary`) con su acción como botón de texto («Ir a Entrenos», «+ 250 ml», etc.) y «Resumen del día» igual. No lleva marca de IA: esa frase la calcula la app con reglas (la maqueta decía «✦ IXN»; se quita para no engañar).
3. **«Hoy te falta».** Sección nueva con una fila (`FilaLista`) por cada cosa pendiente hoy, solo de áreas activas: «Entreno» (sin entreno hoy) → Entrenos; «Comida» (sin comidas hoy) → Nutrición; «Ánimo» y «Sueño» (sin anotar hoy) → abre el editor de ánimo y sueño de hoy (lo mismo que tocar su anillo). Sin pendientes, la sección no se pinta.
4. **Constancia sin caja.** Título «Constancia», la cifra «14 de 14 días activos» y la rejilla de 8 semanas igual, sin tarjeta; la meta de la semana debajo sin la raya de arriba. El selector de meta (1–7) pasa a números de texto como las pestañas de descanso (elegido con raya salvia).
   - Decisión: la maqueta pintaba 14 cuadritos en una fila; se queda la rejilla de 8 semanas porque ya la fijan sus pruebas (Spec 150) y no cambia de sitio.
5. **Tarjeta del día sin caja.** Sigue la rotación y «Otra tarjeta», pero sin `Tarjeta`: el consejo de IA va como texto con «✦ Consejo del día» (este sí es IA); ánimo y sueño (`TarjetaCheckin`) sin caja y con los números 1–5 como opciones de texto (elegida con raya salvia), «Dormiste» igual. Las demás tarjetas (regreso, semana pasada, descubrimientos) solo pierden la caja exterior.
6. **Calendario sin caja.** En Inicio el mes (`MonthBlock` a ancho completo) sin fondo ni borde exterior; las celdas igual. Leyenda y «¿Qué significa?» igual.
7. «Registrar» fijo, la hoja de registro y los modales no cambian.

## Orden nuevo
Anillos → frase → «Hoy te falta» → constancia → tarjeta del día → mes.

## Criterios de aceptación
- CA-1: `TarjetaSiguienteAccion` no usa `Tarjeta` ni fondo; `testID="siguiente-accion"`, el texto, la acción (ahora `Boton variante="fantasma"`) y «Resumen del día» conservan nombres y acciones. Sin «✦» ni «IA» en esta frase.
- CA-2: función pura `pendientesDeHoy({areas, cargado, entrenoHecho, descansoPlanHoy, comidasHoy, faltaAnimo, faltaSueno})` en `src/utils/pendientesHoy.js` que devuelve las claves en orden `entreno, comida, animo, sueno`, solo de áreas activas. Inicio pinta `Seccion titulo="Hoy te falta"` (`testID="hoy-te-falta"`) con un `FilaLista` por clave («Entreno», «Comida», «Ánimo», «Sueño»; etiquetas «Falta entreno: ir a Entrenos», «Falta comida: ir a Nutrición», «Falta ánimo: anotar ánimo y sueño», «Falta sueño: anotar ánimo y sueño») con los mismos manejadores que sus anillos. Sin pendientes no se pinta. Mientras cargan los datos no se pinta (ver plan): nunca aparece una fila que luego desaparece al cargar.
- CA-3: `TarjetaConstancia` y `MetaSemanalConstancia` no usan `Tarjeta` (la zona pulsable pasa a `Pulsable` con el mismo rol, etiqueta y `testID`) ni fondo ni borde superior; `tarjeta-constancia`, `dias-activos-constancia`, `mapa-constancia` (56 celdas), el toque al mapa de calor y «Cambiar meta semanal» siguen. Las opciones 1–7 no tienen fondo ni borde; la elegida lleva indicador de 2 px `accent`; siguen siendo `radio` con su nombre.
- CA-4: las tarjetas del día (`TarjetaConsejoDelDia`, `TarjetaConsejoSinClave`, `TarjetaCheckin`, `TarjetaRegreso`, `TarjetaSemanaPasada`, `TarjetaDescubrimientos`) no usan `Tarjeta` (si una parte era pulsable, pasa a `Pulsable` con el mismo rol, etiqueta y `testID`) ni fondo de caja. Los esqueletos conservan su alto. El consejo de IA lleva la línea «✦ Consejo del día». En `TarjetaCheckin`, las opciones de ánimo no tienen fondo ni borde y la elegida lleva indicador de 2 px `accent`; `animos`, sus nombres («Ánimo: 4 de 5, Bien»), «Dormiste», «Listo» y «Cambiar» siguen.
- CA-5: `MonthBlock` con `anchoCompleto` no tiene fondo ni borde exterior; sin `anchoCompleto` no cambia.
- CA-6: el orden en Inicio es anillos → `siguiente-accion` → `hoy-te-falta` → `tarjeta-constancia` → tarjeta del día → mes. Sigue habiendo un solo `Boton` primario.
- CA-7: sin hex ni números sueltos en lo tocado; los tests que fijaban lo viejo (orden de `spec158InicioCuatroBloques`, estilos) se actualizan a propósito, anotados en `tasks.md`. `npm run gate` en verde.

## Fuera de alcance
- Cambiar las reglas de la frase, la rotación de tarjetas, el consejo de IA o la hoja «Registrar».
- La rejilla de 14 cuadritos de la maqueta.
