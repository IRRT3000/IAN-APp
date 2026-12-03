# Spec 276: comidas que no pierden tu corrección, avisan de macros imposibles y aprenden tus platos

## Por qué
Ronda de testers del 2026-12-02, ronda 3 (`testers/ronda-20261202/hallazgos.json`). Todo cae en el formulario de comida y en «Buscar plato».
- **R3-17 (molesto, Nico):** se guarda «Torta de milanesa» con 650 kcal y 30 g de proteína. Al abrirla, corrige a 45 g y 710 kcal y toca la porción «1»: vuelve a 650 kcal y 30 g. La porción siempre escala desde lo guardado (`ModalComidaManual.jsx:92-101` y `elegirPorcion`, líneas 286-297), así que borra la corrección que está en pantalla.
- **R3-18 (molesto, Nico):** al crear una comida a mano con 100 kcal y 500 g de proteína, se guarda sin más y Nutrición marca «Proteína 500 / 159 g · Meta cumplida». El aviso «Tus macros suman unas … kcal» existe (Spec 208), pero solo informa y al crear la comida queda fuera de la vista mientras se escribe; al editar se ve porque sale ya al abrir.
- **R3-14 (menor, Diego; verificado):** tras añadir «Avena con leche» tres mañanas, «Buscar plato» sin texto sigue enseñando los mismos 8 «Platos frecuentes» fijos (`IDS_DESTACADOS`) y la avena no sale. Sin texto, `buscarPlatos` no usa el historial (`buscarPlatos.js:116-122`), aunque la hoja ya lo recibe.

## Qué cambia
1. **La porción parte de lo que ves.** Si la persona cambió algún macro a mano, al tocar una porción la app toma lo que hay en pantalla como la porción que estaba elegida y escala desde ahí. Si no tocó ningún macro, todo sigue como hoy.
2. **Pregunta ante macros imposibles.** Al guardar (al crear y al editar), si las kcal de los macros son el doble o más, o la mitad o menos, de las kcal escritas, la app pregunta antes de guardar: «Revisar», «Usar N kcal» o «Guardar igual». El aviso de la Spec 208 sigue igual para los desvíos menores.
3. **Lo que más comes, arriba.** Sin texto, «Buscar plato» enseña primero, bajo «Lo que más comes», hasta 3 platos que la persona anotó 2 veces o más en los últimos 180 días (los más repetidos primero; empate, el más reciente). Después, los platos frecuentes fijos, recortados para que el total no crezca.

## Criterios de aceptación
- CA-1 (R3-17): con una comida guardada de 650 kcal, P 30, C 60, G 20 y porción 1: abrir, cambiar proteína a 45 y calorías a 710, tocar «1» → los campos quedan en 710 / 45 / 60 / 20; tocar «2» → 1420 / 90 / 120 / 40; tocar «½» → 355 / 22,5 / 30 / 10. Guardar tras «1» guarda 710 kcal y 45 g con `porcion: 1`. Si se cambian las calorías tras una porción (por ejemplo 1420 tras «1», que escala los macros ×2), luego se edita un macro y se toca «1», los valores salen de dividir por esa escala (×2), no por la porción anterior. Si las calorías quedan vacías, se edita un macro, se toca una porción y después se escriben calorías, ningún campo muestra `NaN` ni `Infinity` (los macros quedan como estaban).
- CA-2 (R3-17): si solo se cambian las calorías (sin tocar macros), los macros escalan desde lo guardado y una porción vuelve a lo guardado × porción, como hoy (Spec 186, CA-2 y CA-3).
- CA-3 (R3-18): función pura `macrosImposibles(valores)` en `src/utils/validacionComida.js`: devuelve las kcal de los macros si `kcalNoCuadran(valores)` no es null y además son ≥ 2 × kcal o ≤ kcal / 2; si no, null. Con 100 kcal, P 500, C 30, G 12,5 devuelve 2233 ± 1; con 600 kcal y macros que suman 850, null.
- CA-4 (R3-18): al pulsar «Guardar» con `macrosImposibles` distinto de null, sale `mostrarAlerta('Las calorías no cuadran', 'Escribiste 100 kcal, pero tus macros suman unas 2233 kcal.', …)` con «Revisar» (no guarda), «Usar 2233 kcal» (guarda con esas kcal) y «Guardar igual» (guarda lo escrito). Vale al crear y al editar. Sin desvío grande, se guarda directo como hoy.
- CA-5 (R3-14): `comidasRecientes(…, { contarVeces: true })` añade a cada plato `veces` (cuántas comidas con ese nombre normalizado hay en la ventana). Sin la opción, la salida no cambia.
- CA-6 (R3-14): `buscarPlatos('', { historial })` devuelve primero Mis comidas (como hoy), luego hasta 3 platos del historial con `veces >= 2` que no estén en Mis comidas, con `origen: 'frecuente'` (orden: `veces` de mayor a menor; empate, el orden de llegada), y luego los destacados, todo recortado a `max`. Con texto, todo igual que hoy.
- CA-7 (R3-14): en la hoja, los resultados `frecuente` salen bajo el encabezado «Lo que más comes», antes de «Platos frecuentes», y su nombre accesible termina en «, de lo que más comes». `NutricionView` pasa el historial con `contarVeces: true`. Con «Avena con leche» anotada 3 días, al abrir la hoja sin texto sale la avena arriba.
- CA-8: los tests existentes siguen en verde.

## Fuera de alcance
- Bloquear el guardado con macros imposibles (sigue siendo la persona quien decide).
- Cambiar los 8 platos fijos o el orden de Mis comidas.
- Aprender platos de la búsqueda con texto (ya usa el historial, Spec 140).
