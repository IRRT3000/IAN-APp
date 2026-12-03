# Spec 298: Físico, historial corto y borrar sin caja

## Por qué
Revisión visual de la Spec 290 con los datos de 6 meses (captura en `/mnt/project-files/ixn-sin-cajas/fisico-real-290.png`): el historial pinta los 26 pesos seguidos, cada uno con un botón «Borrar» relleno en rojo oscuro. Son 26 cajas rojas una debajo de otra y el «Perfil» queda al fondo de todo. La maqueta que eligió Ian mostraba 3 filas y «Ver los 14», con la acción de borrar discreta.

## Qué cambia
1. **Historial corto.** Se ven las 5 filas más recientes. Si hay más, debajo va una fila «Ver todo el historial (26)» que despliega el resto; ya desplegado, dice «Ver menos». El estado no se guarda (cada visita empieza corto).
2. **Borrar sin caja en las filas.** `BotonBorrar` gana la prop `soloIcono`: solo el icono `trash-2` en `textSecondary`, sin fondo, 44 × 44, al presionar `surfaceInteractive`; el nombre accesible no cambia («Borrar peso de 79,6 kg»). Físico lo usa en las filas de solo peso. El botón «Borrar» dentro del detalle desplegado de un chequeo se queda como está.

## Criterios de aceptación
- CA-1: con más de 5 registros, la lista de Físico pinta 5 filas de historial y una fila con rol button «Ver todo el historial (N)» (N = total). Al tocarla se ven todas y la fila pasa a «Ver menos»; al tocarla otra vez vuelven a ser 5. Con 5 o menos no hay fila.
- CA-2: `BotonBorrar` con `soloIcono` no pinta texto visible, no tiene `backgroundColor` en reposo, mide al menos `touchTarget.minSize` en alto y ancho, y conserva `accessibilityLabel` y el comportamiento de doble toque. Sin `soloIcono` no cambia nada.
- CA-3: las filas de solo peso de Físico usan `soloIcono`; el resto de usos de `BotonBorrar` en la app no cambian.
- CA-4: los tests que cuentan filas de Físico o buscan el texto «Borrar» en ellas se actualizan a propósito (lista en `tasks.md`). `npm run gate` en verde.

## Fuera de alcance
- Los otros 12 usos de `BotonBorrar` (Spec 295 decidirá).
