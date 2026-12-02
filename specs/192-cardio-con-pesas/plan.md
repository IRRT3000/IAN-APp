# Plan Spec 192
1. `src/components/EntrenamientosView.jsx` (~1052-1068): sacar `const metricaCardio = minutosCardio(entrenamientosFecha) > 0 ? [{ etiqueta: 'Cardio', … }] : []` antes del JSX y usarla en las dos ramas (resuelve también la nota de la 184 de calcularlo dos veces). La constante va justo antes del `return`, junto a otros derivados, o en línea con un IIFE; se prefiere la constante.
2. Test en `spec192CardioConPesas.test.js`, con el mismo montaje que `spec142SinPesas`: un día con press de banca y 20 min de cardio muestra «Cardio» y «20 min»; sin cardio no sale.
