# Rosa (22, UX, deuteranopia, teclado) - Ronda 3, commit a2843c2

Nota general: 7/10. Nota de diseño: 7/10.
Vivido: 9, 10 y 11 dic 2026 (mañana y noche), 412x915 modo claro. 5 llamadas a la IA de 8 (comida, resumen estudio, resumen del día, plan de repaso, análisis de sesión). Sin quejas anteriores mías (primera ronda de Rosa).

## Lo que he comprobado en accesibilidad
- Contraste medido en pantalla: texto secundario 6:1, verde de marca 5,4:1, blanco sobre botón verde 6:1. No encuentro texto por debajo de 4,5:1 en Inicio, Nutrición, Entrenos, Físico y Estudio. Bien.
- Nada depende solo del color: anillos "Hecho" llevan check, interruptores se distinguen por posición del botón y por el texto "Apagado", el mapa de constancia usa escala de grises con leyenda, el ánimo es 1-5 en gris.
- Teclado: foco atrapado dentro de hojas, Esc cierra y devuelve el foco al botón que la abrió, los chips de momento/porción son radiogroups con flechas. Muy bien resuelto.

## Hallazgos (importantes primero)
1. [bug, molesto, media] Teclear en campos numéricos pierde o rompe dígitos. Alta paso 3 (fecha de nacimiento): escribir "2000" en Año deja "000"; escribir "27" en Día deja "7". Alta paso 4: con 100 ms entre teclas "168" queda "68" y "62" queda "2". Con 250 ms entre teclas "168" sale bien. Además "+" en Año desde vacío salta a 1986: una persona de 22 años necesita 18 toques. Se repite en "Terminar mis metas" (¿Desde cuándo entrenas?). Capturas: 12-fill, 13-medidas, 93-metas.
2. [ux, molesto, alta] La sesión en vivo se vuelve a abrir sola. Con un ejercicio del plan a medias, cada vez que abro la app o pulso la pestaña Entrenos me tapa la pantalla con el modo en vivo; no puedo ver Entrenos ni la IA hasta pulsar X y confirmar "Salir" (el aviso dice "Este ejercicio no se guardará"). Capturas: 85-entrenos-d3, 86-tras-x.
3. [visual, molesto, alta] Entrenos, fila de cifras: al guardar un cardio aparece una cuarta columna, "Kilos movidos" se parte en dos líneas y su "0 kg" queda más bajo que las demás cifras. Con un plan activo la fila se reduce a solo "Ejercicios". Capturas: 64-cardio-guardado, 79-plan-activo.
4. [bug, molesto, alta] Copy de "Consejo del día" incoherente: "Aprovecha que hoy te sentiste bien y entrena para sumar 250 ml de agua con el botón" (entrenar no suma agua). El 10 dic por la mañana dice "Empieza tu primer entreno... tu primera sesión" cuando ya hice uno el día 9 y consta "1 día activo". Capturas: 49-consejo, 60-d2-inicio (texto en salida).
5. [visual, molesto, alta] Gráfica de peso en Físico: línea continua y línea discontinua sin leyenda, eje con 65/62/59 sin unidad, solo dos puntos casi superpuestos, "Tendencia: 62 kg" al lado de 61,7. No sé qué es cada línea. Captura: 62-fisico-2pesos.
6. [visual, molesto, alta] Anillo de foco cortado: al tabular sobre "Cambiar meta" (Inicio) el recuadro de foco queda recortado por el borde derecho. Captura: 70-foco.
7. [ux, menor, alta] Zonas de pulsación pequeñas: "Meta" en Nutrición mide 32x20 px (parece una etiqueta, no un botón), "Cambiar" meta de estudio 79x36, el icono (i) suelto de Nutrición no dice a qué se refiere, etiquetas de pestañas a 12 px. Capturas: 21-Nutrición-0, 69-nutri-d10.
8. [visual, menor, alta] Chips "Recientes" de Nutrición: el texto se parte en dos líneas centrado con el "+", y con texto "Más grande" queda recortado en el borde derecho sin pista de que hay scroll. Capturas: 67-agua-otra, 90-Nutrición-grande.
9. [visual, menor, alta] Lista de ejercicios del plan (Rutinas): "Cómo se hace" va a la derecha si el nombre es corto y baja de línea si es largo; filas irregulares. Captura: 78-plan-casa-ejercicios.
10. [ux, menor, media] Modo en vivo: la fila -1/+1 rep queda entre la serie 1 y la 2 (no se sabe de cuál es), al marcar una serie su número desaparece y queda solo un check, la línea "Casa · Sesión A · Semana 1 · Ejercicio 1 de 4 · Después..." pesa igual que el título, "Sin descanso" queda sola en una segunda fila. Capturas: 80-sesion-plan, 32-serie1-hecha.
11. [visual, menor, alta] Inconsistencias de formulario/contenedor: en "Registrar comida" el nombre va en caja y las macros subrayadas; contador "0/60" bajo el campo en "Crear materia rápida" pero arriba en "Tema exacto"; "Tu año" y Rutinas usan tarjetas blancas con borde, el resto de pantallas es plano; Meta diaria usa enlaces subrayados en lugar de botones; el orden de comidas es Desayuno, Comida, Snack, Cena y los chips Desayuno, Comida, Cena, Snack. Capturas: 41-manual, 51-nueva-materia, 71-ver-ano, 69-meta, 44-nutri-1.
12. [visual, menor, alta] Resumen del día con IA: dos botones "Leer en voz alta" repetidos y "Resumen con IA" en letra diminuta frente a la frase de arriba. Captura: 66-ia-resumen.
Sin confirmar: Físico > Nuevas (fotos) no muestra nada en web, no sé si es la cámara/archivo bloqueado en este entorno.

## Lo mejor
- Hojas inferiores y modales limpios, con confirmaciones y "Deshacer" al borrar un peso.
- Teclado y lectores: nombres accesibles completos ("Añadir como Cena", "Serie 2 hecha").
- Anillos del Inicio: legibles y con estado "Hecho" claro; en texto "Más grande" pasan a 2 columnas sin romperse.
- IA útil y rápida: la comida (542-545 kcal con desglose de ingredientes ajustable), el plan de repaso y el análisis de sesión se leen bien y son accionables.
- Cronómetro de estudio que sobrevive a cerrar la app.

## Frustraciones
- Teclear fechas y medidas en el alta (hallazgo 1).
- No poder entrar a Entrenos sin pelear con la sesión en vivo (2).
- Consejos que se contradicen con lo que hice (4).
- Cada IA da números algo distintos si repites (542 y 545 kcal) y un typo ("Aotaste") en el resumen de estudio.
