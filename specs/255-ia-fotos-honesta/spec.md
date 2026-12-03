# Spec 255: la IA de fotos dice cuando la foto no sirve y mira la semana

## Por qué
Ronda de testers del 2026-12-02 (Andrés, Lupita). A un dibujo de un torso la IA del físico le puso 7,2/10 y habló de «densidad muscular»; a un dibujo de tacos lo llamó «arepa» con total seguridad. Además, el análisis del físico (y la comparación, que reutiliza su «balance del día») dijo «Comienza a registrar tus comidas» a quien las anotó 6 de 7 días, porque solo ve el día de hoy y la foto suele hacerse por la mañana.

## Qué cambia
- Análisis del físico: si la imagen no es una foto real de un cuerpo (dibujo, ilustración, captura, objeto) o no se distingue el cuerpo, la IA lo dice y la app muestra «Esta foto no sirve para analizar tu físico» con el motivo, sin veredicto y sin guardar el chequeo. No se reintenta con otro modelo.
- Comida por foto: un dibujo, una ilustración o una imagen generada se tratan como «No se ve comida en la foto» (el aviso que ya existe).
- El análisis del físico y la comparación reciben un resumen de los últimos 7 días (días con comidas, kcal medias de esos días, días con entreno) y no regañan por lo que aún no se registró hoy.

## Criterios de aceptación
- CA-1: el prompt del físico pide `fotoValida` (booleano) y `motivoFoto`; `interpretarCambioFisico` con `fotoValida: false` lanza un `GeminiError` de clase propia que no se reintenta con otros modelos y cuyo mensaje para el usuario es «Esta foto no sirve para analizar tu físico: <motivo>. Usa una foto real, de cuerpo entero y con buena luz.» (motivo recortado a 160 caracteres; sin motivo, sin los dos puntos).
- CA-2: tras ese error no se guarda el chequeo ni se copian fotos (comportamiento de un análisis fallido).
- CA-3: el prompt de comida por foto dice que un dibujo, ilustración o imagen generada cuenta como «No se ve comida en la foto».
- CA-4: existe `resumenSemanaParaIA({ comidas, entrenamientos, fechaHoy })` (pura): de los 7 días previos a hoy, días con comida, kcal media de esos días y días con entreno de fuerza o cardio.
- CA-5: el prompt del físico incluye ese bloque y su regla 4 dice que valore la semana y que lo no registrado hoy no es una falta (puede ser temprano). El prompt de comparación incluye el mismo bloque.
- CA-6: los tests existentes siguen en verde.
