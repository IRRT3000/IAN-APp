# Spec 140 — Comidas y series más fáciles de encontrar

Origen: ideas 1, 2 y 3 de Carla (testers del 30/11/2026). Mucho ya existía y Carla no lo encontró.

## Problema
- Tocar una comida ya abre «Editar comida» (Spec 051) y desde ahí se puede «Guardar en Mis comidas», pero nada lo dice.
- «Buscar plato» busca en Mis comidas y en la lista común, pero no en lo que ya comiste otros días.
- En Live Mode, «⋯ → Eliminar serie» solo aparece si hay más de una serie; con una sola no hay forma de borrarla.

## Qué cambia
1. **Pista en Nutrición.** Bajo el encabezado de la lista de comidas del día, si hay al menos una comida, una línea
   pequeña: «Toca una comida para editarla o guardarla en Mis comidas.»
2. **Historial en «Buscar plato».** Con texto escrito, después de Mis comidas y antes de la lista común, sale la
   sección «De tu historial» con las comidas de los últimos 180 días que coinciden (sin repetir nombres, la más
   reciente manda, sin las que ya están en Mis comidas, como mucho 5). Salen primero las que empiezan por el texto y, dentro, la más reciente primero. Elegir una abre la misma hoja de porción que
   un plato común. Sin texto no cambia nada (ya están «Recientes»).
3. **Borrar la única serie.** «⋯» muestra «Eliminar serie» también con una sola serie; en ese caso la fila se vacía
   (peso, reps y opciones) y queda la serie 1 en blanco. El anuncio dice «Serie 1 vaciada».

## Fuera de alcance
- No cambia cómo se edita una comida ni cómo se guardan Mis comidas.

## Criterios de aceptación
- **CA-1.** Con una comida hoy se ve la pista; sin comidas, no.
- **CA-2.** Con «Arroz con pollo» comido hace 10 días y no en Mis comidas, buscar «arroz» lo muestra en
  «De tu historial» con sus kcal; tocarlo abre la hoja de porción con esos valores.
- **CA-3.** Un plato que está en Mis comidas y en el historial sale solo en Mis comidas.
- **CA-4.** Comidas de hace más de 180 días, de hoy, sin nombre o con 0 kcal no salen en el historial.
- **CA-5.** El lector lee «Arroz con pollo, 520 kilocalorías, de tu historial».
- **CA-6.** Con una sola serie con datos, «⋯ → Eliminar serie» la deja vacía; con varias, sigue borrándola como hoy.
- **CA-8.** Editando un registro guardado con una sola serie, «⋯» no ofrece «Eliminar serie».
- **CA-7.** Las pruebas existentes siguen pasando.
