# Spec 247: la proteína que falta, en comida real

Idea de la ronda 13 (Gaby), aprobada por Ian: «Te faltan 92 g de proteína hoy» no dice qué comer.

## Criterios
- CA-1: `ejemploProteina(g)` da un ejemplo en comida común:
  - hasta 8 g: «un huevo (6 g)»;
  - hasta 12 g: «un yogur griego (10 g)»;
  - hasta 30 g: «una lata de atún (25 g)»;
  - más de 30 g: «N pechugas de pollo (30 g cada una)», con N = redondeo de g / 30.
- CA-2: la Siguiente acción de proteína dice «Te faltan X g de proteína hoy. Por ejemplo: <ejemplo>.»
