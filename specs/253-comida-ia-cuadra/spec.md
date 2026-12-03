# Spec 253: la comida con IA cuadra y se puede corregir después

## Por qué
Ronda de testers del 2026-12-02 (Mariana, Lupita). El total de calorías de la IA no coincide con la suma de sus ingredientes (486 frente a 588, 630 frente a 679). La IA añade aceite a una sopa instantánea, supone leche descremada sin que nadie lo diga y da 120 kcal a una Coca de 600 ml. Al editar después una comida calculada por la IA se pierden los ingredientes y el texto de «Qué comiste», y hay que adivinar el total.

## Qué cambia
- Si la IA devuelve ingredientes, el total y los macros son la suma de esos ingredientes (la app la calcula, no la IA).
- Los dos prompts de comida (foto y texto) piden no inventar: grasa de cocción solo si la preparación descrita o vista la lleva; nunca en bebidas, productos envasados o instantáneos ni crudos; nunca suponer versiones light, descremadas, sin azúcar o zero si no se dice; refrescos normales con su azúcar.
- La comida guardada conserva sus ingredientes (con los gramos ajustados) y el texto de «Qué comiste». Al editarla, vuelven a aparecer y se pueden ajustar.

## Criterios de aceptación
- CA-1: con ingredientes válidos, `interpretarComida` devuelve calorías, proteínas, carbohidratos y grasas iguales a `sumarIngredientes` de esos ingredientes; sin ingredientes, usa los totales de la IA como hoy.
- CA-2: el prompt de texto ya no dice «suma aceites… aunque no se mencionen»; ambos prompts incluyen las reglas de no inventar (grasa solo si la preparación la lleva, nada light/descremado/zero supuesto, refresco normal con azúcar) y la regla de que el total es la suma de los ingredientes.
- CA-3: guardar una comida desde «Calcular con IA» (manual) o desde la foto guarda `ingredientes` (máx. 15, saneados) y, en la manual, `textoIA`; una comida sin ingredientes no guarda la clave.
- CA-4: al abrir la edición de una comida con `ingredientes`, la lista de ingredientes aparece con sus gramos y cambiar gramos ajusta el total como al crearla; «Qué comiste» trae el `textoIA` guardado.
- CA-5: `actualizarComida` reemplaza `ingredientes`/`textoIA` si llegan y los conserva si no; el respaldo y la restauración no fallan con comidas que traen ingredientes.
- CA-6: los tests existentes siguen en verde.
