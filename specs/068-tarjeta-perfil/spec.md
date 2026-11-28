# Spec 068: Tarjeta «Tu perfil» más limpia (Físico)

> Redactada por Claude Code el 2026-11-28, después de que el dueño probó la app en su celular (capturas a 1080 px). Diseño: `subagente-ui`.

## 1. Problema
En Físico, la tarjeta «Tu perfil» tiene tres columnas: EDAD («16 años», «Nac: 26/11/2010»), ENTRENANDO («1 año y 27 días», «Desde 01/11/2025») y CUERPO («182 cm · 74,0 kg», «Hombre (1,82 m)»). En un teléfono de unos 360 dp los valores grandes se parten en dos líneas y todo se ve amontonado. Además, la estatura sale dos veces (182 cm y 1,82 m) y el peso lleva un «,0» que no aporta nada.

El dueño vio también un botón redondo con un engranaje que tapa la columna CUERPO. Ese botón no es de IXN: es el botón de herramientas que Expo Go pinta encima de cualquier app en desarrollo (no existe en el código ni en el APK). Se oculta desde el menú de desarrollo de Expo Go (agitar el teléfono, opción del botón de herramientas). Con la nueva rejilla, la tarjeta deja de depender de la esquina derecha de todos modos.

## 2. Cómo lo resuelven las apps de referencia
Apple Salud («Detalles de salud»), Fitbod, Strong y MacroFactor muestran el perfil como pocas cifras cortas: etiqueta pequeña arriba, número grande, unidad en letra ligera al lado y, si hace falta, una línea gris debajo con el detalle (por ejemplo, la fecha). Nunca muestran el mismo dato en dos formatos y el espacio hace de separador, sin cajas ni divisores.

## 3. Requerimientos Funcionales
- **RF-1. Rejilla 2×2.** Cuatro celdas, en este orden: Edad, Entrenando, Estatura y Peso. Desaparece la columna «Cuerpo».
  - Edad: valor «16», unidad «años» (singular «1 año»), pie «Nac. 26/11/2010».
  - Entrenando: valor corto, pie «Desde 01/11/2025». Regla: con 1 año o más, «N año(s)»; si no, con 1 mes o más, «N mes(es)»; si no, con 1 día o más, «N día(s)»; con 0 días, «Hoy» sin unidad.
  - Estatura: valor «182», unidad «cm», pie con el sexo («Hombre»). Se quita «1,82 m».
  - Peso: valor con un decimal solo si no es entero («74» o «74,5»), unidad «kg», pie «Último registro».
- **RF-2. Letra grande.** La rejilla sigue en 2×2 hasta la escala máxima de la app (1,4). Solo pasa a una columna si la escala es mayor que 1,3 **y** la ventana mide menos de 340 dp. El pie admite hasta 2 líneas.
- **RF-3. Estilo.** Sin divisores, sin fondos por celda. El pie usa `caption` en `textSecondary`. Hueco entre columnas `layout.cardGap` (12) y entre filas `spacing.md` (16). Escala de 4 pt.
- **RF-4. Accesibilidad.** Cada celda es un solo nodo que incluye el pie: «Edad: 16 años, fecha de nacimiento 26/11/2010» (sin «nacido», que asume el género), «Entrenando: 1 año, desde el 01/11/2025», «Estatura: 182 centímetros, Hombre», «Peso: 74,5 kilogramos, último registro». El pie no se lee dos veces.
- **RF-5. Otras pantallas.** `FilaMetricas` gana un modo `columnas={2}`; sin esa prop, las demás pantallas (Inicio, Entrenos, Nutrición, Tu año) no cambian.

## 4. Fuera de alcance
- El botón de Expo Go (no es de la app).
- Los chips de Objetivo y el resto de Físico.

## 5. Criterios de Aceptación
- **CA-1:** Tests puros de los textos cortos: edad 1 y 16; entrenando 0 días («Hoy»), 1 día, 27 días, 1 mes, 13 meses (→ «1 año»), 2 años; peso 74 → «74» y 74,5 → «74,5».
- **CA-2:** Test de la tarjeta: aparecen «Estatura», «Peso», «Nac. 26/11/2010», «Desde …» y «Hombre»; no aparecen «Cuerpo» ni «1,82 m»; las 4 etiquetas accesibles de RF-4.
- **CA-3:** Test de `FilaMetricas` con `columnas={2}`: celdas al 47 % a escala 1 y 1,3; una columna a escala 1,4 con ancho 320; sin la prop, el comportamiento actual no cambia (los snapshots de las otras pantallas siguen iguales).
- **CA-4:** En el emulador a 1080 px, al 100 % y al 130 % de letra, ningún valor se parte en dos líneas y la tarjeta se ve en 2×2 (capturas en `specs/068-tarjeta-perfil/capturas/`).
- **CA-5:** `npm run gate` en verde; solo cambia el snapshot de Físico y se justifica.
