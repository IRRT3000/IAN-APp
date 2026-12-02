# Spec 208: aviso suave si las kcal y los macros no cuadran
Origen: ronda 7 (Tomás escribió 100 kcal con 50/50/50 g y no pasó nada).
## Criterios
- CA-1: en «Registrar comida»/«Editar comida» a mano, con kcal escritas (> 0) y algún macro escrito, si |kcal − (4·P + 4·C + 9·G)| > 25 % de las kcal escritas y > 100 kcal, se lee «Tus macros suman unas N kcal.» (N redondeado) con el estilo `textoAyuda`.
- CA-2: no bloquea el guardado, no es un error ni cambia colores. Sin kcal escritas sigue el texto de la Spec 171.
