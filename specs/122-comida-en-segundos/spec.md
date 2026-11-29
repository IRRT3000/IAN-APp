# Spec 122: comida en segundos (platos comunes, Mis comidas y plato escrito con IA)

Esta spec cubre la idea 5 de `ideas-nuevas.md`.
- **Quién la pidió:** el perfil «bajar peso», que dijo que era la razón principal para pagar, y el principiante. El adulto mayor pidió «platos comunes con calorías» entre lo que debe ser gratis.
- **Aprobación:** ian la aprobó en el grill-me del 2026-11-29 a las 18:43 UTC, con estas condiciones: una lista de unos 150 platos hecha a mano, valores redondeados con la etiqueta «aproximado», y la IA para lo que no esté en la lista.

## Lo que ya existe
- **«Recientes» y «Copiar comidas de ayer»:** specs 041 y 052.
- **Hoja para añadir con momento:** `HojaAnadirReciente`, de la spec 071.
- **«Calcular con IA» a partir de un texto:** spec 084, con `analizarComidaPorTexto` en `ModalComidaManual`. La 115 lo convierte en un `BotonIA`.

## Requisitos
- **RF-1. Buscar plato.** En Nutrición, debajo de los botones de añadir, hay una fila de ancho completo «Buscar plato» (también en días pasados y sin clave) que abre una hoja (`ModalAccesible`) con un buscador. La hoja tiene, en este orden:
  - **Mis comidas** (si hay alguna).
  - **Resultados** de la lista de platos comunes. Sin texto escrito, sale una selección de 8 platos frecuentes.
  - **«Calcular "<texto>" con IA»**, como último resultado, si hay texto escrito.

  La búsqueda ignora mayúsculas y acentos, busca en el nombre y en los sinónimos (por ejemplo, «pollo arroz» encuentra «Arroz con pollo» y «tortilla» encuentra «Tortilla de patatas» y «Tortilla de maíz») y muestra como mucho 20 resultados. Funciona también en días pasados, porque no necesita foto.
- **RF-2. Platos comunes.** `src/data/platosComunes.js` trae unos 150 platos habituales en España y Latinoamérica: desayunos, platos fuertes, sopas, guarniciones, bocadillos y comida rápida, frutas, lácteos, bebidas, snacks y postres. Cada plato tiene:
  - nombre
  - porción en palabras («1 plato mediano, unos 350 g»)
  - kcal redondeadas a 10
  - proteína, carbohidratos y grasa redondeados a 1 g
  - sinónimos

  En la lista, cada resultado se ve así: «Arroz con pollo · 1 plato mediano · ≈ 600 kcal», con la etiqueta «aproximado».
- **RF-3. Añadir.** Al tocar un plato se abre `HojaAnadirReciente`, con el momento sugerido y un selector de porción nuevo: ½, 1, 1½ y 2. Las kcal y los macros se multiplican y se redondean. La comida se guarda con `detalles: 'Valor aproximado (lista de IXN)'` y aparece en la lista del día como cualquier otra, con la nota «aproximado».
- **RF-4. Mis comidas.**
  - **Guardar.** En el detalle o menú de una comida del día hay «Guardar en Mis comidas», que guarda el nombre, las kcal y los macros, sin foto. Se guardan como mucho 50; al llegar al tope, la app avisa «Ya tienes 50. Quita alguna para guardar otra».
  - **Usar.** En la hoja de buscar, Mis comidas sale arriba y se añade igual que un plato común (RF-3, con porción).
  - **Quitar.** «Editar Mis comidas» muestra «Quitar» en cada fila, con «Deshacer» durante unos segundos, como en las comidas (`deshacer.js`).
  - **Respaldo.** Viajan en el respaldo y «Borrar todo» las borra.
- **RF-5. Plato escrito con IA.** «Calcular "<texto>" con IA» es un `BotonIA` (de la 115), que sin clave aparece desactivado. Al tocarlo se cierra la hoja y se abre «Añadir comida a mano» con el nombre ya escrito. Si hay clave, el cálculo arranca solo, el mismo de la 084. El usuario revisa las cifras y guarda.

## Criterios de aceptación
- **CA-1. La lista de platos.**
  - Tiene entre 140 y 160 platos, sin nombres repetidos (comparados en forma normalizada) y cada uno con todos sus campos.
  - Las kcal están entre 0 y 2000 y son múltiplos de 10. Los macros son enteros mayores o iguales a 0.
  - En cada plato con más de 50 kcal, 4·P + 4·C + 9·G está dentro de un ±20 % de las kcal.
  - Hay al menos 10 platos de cada uno de estos grupos: desayunos, platos fuertes, bebidas, frutas y snacks.
- **CA-2. Búsqueda.**
  - `buscarPlatos('pollo arroz')` incluye «Arroz con pollo», y `buscarPlatos('ARROZ')` da lo mismo que `'arroz'`.
  - `buscarPlatos('cafe')` encuentra «Café con leche».
  - Nunca da más de 20 resultados, y Mis comidas va antes que los platos comunes.
  - Con un texto que no aparece en ningún plato, solo queda la fila de la IA.
- **CA-3. Añadir un plato.** Elegir «Arroz con pollo» con porción 1½ y el momento «Comida» guarda una comida con kcal = 900, macros escalados con 1 decimal y `detalles: 'Valor aproximado (lista de IXN)'`, en la fecha elegida. La lista del día muestra «aproximado».
- **CA-4. Mis comidas.**
  - «Guardar en Mis comidas» crea la entrada.
  - Al intentar guardar la número 51, sale el aviso y no se guarda.
  - «Quitar» muestra «Quitada · Deshacer» dentro de la hoja durante 5 s, y «Deshacer» la recupera.
  - El respaldo la exporta y la restaura. Una entrada que no es válida se descarta sin invalidar el respaldo.
  - «Borrar todo» la elimina.
- **CA-5. Plato escrito con IA.**
  - Sin clave, el `BotonIA` se ve con `aria-disabled` y no hace ninguna llamada.
  - Con clave (Gemini simulado), al tocarlo se abre el modal manual con el nombre escrito y se llama una vez a `analizarComidaPorTexto` con ese texto.
- **CA-6. Pruebas generales.**
  - Gate en verde.
  - En Chromium a 390 px: abrir «Buscar plato», escribir «arroz», añadir un plato y verlo en el día. La hoja recibe el foco y se cierra con Escape.
  - Video de 30 s o menos.
