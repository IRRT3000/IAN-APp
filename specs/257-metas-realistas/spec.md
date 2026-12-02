# Spec 257: metas de proteína y agua realistas

## Por qué
Ronda de testers del 2026-12-02 (Lupita: 33 años, 158 cm, 76 kg, quiere bajar 8 kg, hace zumba). La app le puso 152 g de proteína al día (2 g por kilo de su peso actual, casi el 40 % de sus 1600 kcal) y 3 L de agua. No cumplió ninguna de las dos ni un día, y se sintió regañada. Además, a las 22:00, con 1550 de 1590 kcal comidas, Inicio le sugirió «3 pechugas de pollo» (unas 500 kcal más).

## Qué cambia
- La proteína y el agua se calculan con un peso de referencia: el peso actual, pero como mucho el que corresponde a un IMC de 25 para su estatura. Con un peso normal no cambia nada.
- El agua usa 30 ml por kilo de ese peso (antes 35 ml por kilo del peso actual), más lo de los días de entreno y la actividad como hoy.
- La sugerencia «Te faltan X g de proteína» solo sale si las calorías que le quedan alcanzan para esa proteína y antes de las 21:00; si no, pasa a la siguiente sugerencia.

## Criterios de aceptación
- CA-1: `pesoReferencia(perfil)` devuelve el peso actual, acotado a 25 × estatura² (m) cuando hay estatura válida; sin estatura, el peso actual. Solo en adultos; en menores de 18, el peso actual.
- CA-2: `repartoMacros` (y por tanto `detalleMetaNutricional` y la revisión semanal) usa `pesoReferencia` para la proteína y el mínimo de grasa. Con el perfil de Lupita (Mujer, 158 cm, 76 kg, Definición, automático) la proteína queda en 125 g ± 1; con un perfil de IMC < 25 no cambia.
- CA-3: `calcularMetaAgua` usa 30 ml × peso de referencia; con el perfil de Lupita sedentaria y 3 días da 2000 ml.
- CA-4: `siguienteAccion` muestra la de proteína solo si la hora es < 21 y (no hay meta de kcal o quedan al menos 5 kcal por cada gramo que falta); en otro caso sigue con la siguiente regla.
- CA-5: las metas guardadas a mano por la persona no cambian.
- CA-6: los tests existentes siguen en verde (actualizando solo los valores esperados que esta spec cambia a propósito).
