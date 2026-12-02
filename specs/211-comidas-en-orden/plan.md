# Plan Spec 211
1. `src/utils/momentoComida.js`: `ordenarComidasDelDia(lista)` pura: copia con índice, orden por `ORDEN_MOMENTO = ['Desayuno', 'Comida', 'Snack', 'Cena']` (desconocido = 4) y, empatado, índice descendente (más antigua primero). No muta.
2. `NutricionView.jsx` ~266: `comidasDelDia = useMemo(() => ordenarComidasDelDia(listaComidas.filter(...)), ...)`. Revisar usos de `comidasDelDia` (totales, copiar, recuento): ninguno depende del orden salvo la lista.
3. Tests unitarios del orden y ajustar los tests de UI que esperen el orden viejo (los que fallen al correr los de Nutrición), justificándolo.
