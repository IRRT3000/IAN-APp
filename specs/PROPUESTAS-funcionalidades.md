# Propuestas de funcionalidades (después de las Specs 020–024)

> **Estado: PROPUESTA.** Ninguna está aprobada ni implementada. Cada una que el dueño elija se convierte en su propia Spec (plan → revisión → implementación → revisión de código).

Salen del análisis de la app durante las Specs 020–024. Todas respetan la esencia: local-first, sencilla, Dark Luxury, sin cuentas ni servidores propios.

## 1. Respaldo y restauración de datos (prioridad alta)
- **Problema:** todo vive en el teléfono. Si el usuario desinstala la app, cambia de teléfono o borra los datos, pierde entrenamientos, comidas, estudio y fotos. Hoy no existe ninguna forma de exportarlos.
- **Propuesta:** en Configuración, «Exportar respaldo» genera un archivo `.json` con todos los datos (sin la API key), y lo comparte con el menú del sistema. «Restaurar respaldo» lo importa tras validarlo y confirmar.
- **Riesgo:** con fotos el archivo crece. La primera versión puede excluirlas y avisarlo.

## 2. Récords personales por ejercicio
- **Problema:** se registran series, reps y peso, pero la app no destaca cuándo el usuario supera su mejor marca.
- **Propuesta:** calcular el récord (peso máximo y 1RM estimado) de cada ejercicio desde el historial. Al superarlo, mostrar una insignia discreta, con háptico de éxito y anuncio accesible.
- **Costo:** bajo; solo usa datos que ya existen.

## 3. Meta diaria de calorías y macros
- **Problema:** Nutrición suma lo comido pero no lo compara con una meta.
- **Propuesta:** calcular una meta orientativa a partir del perfil (edad, sexo, peso, altura y objetivo) con la fórmula de Mifflin-St Jeor, editable por el usuario. Mostrar una barra de progreso por día.
- **Cuidado:** texto claro de que es una estimación, no consejo médico.

## 4. Editar una comida ya analizada
- **Problema:** si Gemini se equivoca en una porción, hoy solo se puede borrar y volver a analizar (otra llamada a la API).
- **Propuesta:** permitir corregir nombre, calorías y macros a mano. Ahorra llamadas y mejora la exactitud.

## 5. Racha de constancia
- **Propuesta:** mostrar la racha actual de días con actividad, contando los días de descanso marcados como válidos. Usa `obtenerDiasConActividad` y `cargarDiasDescanso`, que ya existen.

## 6. Recordatorio opcional
- **Propuesta:** una notificación local diaria y opcional («¿Ya registraste tu entrenamiento?»). Requiere `expo-notifications` (módulo nativo nuevo, nuevo `versionCode`), así que va al final.

## Ronda de testers 2026-12-02, ronda 3 (pendientes de Ian)

### 7. Botones de IA sin clave con una pista visible (R3-2)
- **Problema:** cuatro testers tocaron «Analizar mi sesión», «Consejo del día con IA», «Explicar con IA», «Calcular con IA» y «Plan de repaso» sin clave y dicen que «se ven activos y no pasa nada». El aspecto activo es la decisión de la Spec 167 («visibles con estilo IA, bloqueo al tocar»). En el código, al tocarlos sí se abre el aviso con «Ir a Configuración» (`avisarSinClaveIA` → `DialogoApp`), así que el «no pasa nada» puede venir de cómo probaron. Sin clave, la tarjeta «Consejo del día» no tiene consejo local (Spec 115, a propósito).
- **Propuesta:** decidir si se añade una línea pequeña bajo el botón («Necesita tu clave de IA · Configurar»), como ya hace Nutrición, o si se mantiene la Spec 167. Verificar en la próxima ronda, con un tester que mire la pantalla, si el aviso al tocar aparece.
- **Coste:** S (un solo componente, `BotonIA`).

### 8. Proponer subir peso a quien ya sube en cada sesión (R3-7)
- **Problema:** la regla de «Mi próxima sesión» (Spec 271) solo propone subir peso tras 2 sesiones completas con el mismo peso. Quien ya sube por su cuenta en cada sesión nunca ve «sube peso», solo «+1 repetición».
- **Propuesta:** si la última sesión subió de peso y se completó, proponer repetir ese peso una vez y luego subir; o aceptar como «completadas» dos sesiones seguidas aunque la segunda tenga más peso.
- **Coste:** S en la regla (`progresionSugerida.js`) más sus tests; cambia el criterio CA-3 de la Spec 271.

### 9. Meta de calorías con la tendencia del peso (R3-5)
- **Problema:** la meta automática se calcula con el último pesaje, así que oscila unos 10 kcal con el ruido diario. La Spec 274 solo deja de avisar por cambios menores de 50 kcal.
- **Propuesta:** calcular la meta con el peso de tendencia (`tendenciaPeso.js`, ya usado en Físico) en vez del último pesaje.
- **Coste:** M (toca `metaNutricional`, la revisión semanal y los textos de la IA que citan el peso).

### 10. Estudio como área opcional desde el alta (R3-15)
- **Problema:** un usuario de solo fitness ve «0 / 60 min Estudio» en Inicio y el día nunca sale «Completo» hasta que desactiva Estudio en Configuración. El alta no pregunta qué áreas usa.
- **Propuesta:** en el alta, una pregunta «¿Qué quieres registrar?» con Estudio desmarcable (o Estudio apagado por defecto para quien elige un objetivo físico).
- **Coste:** M (paso nuevo del alta y `preferenciaAreas`).

### 11. Aviso de kcal semanales muy bajas y consejo de proteína práctico (R3-12)
- **Problema:** con 1.230–1.550 kcal al día y 5 entrenos, Inicio solo da «Media de esta semana…» sin interpretar. A las 18:05 sugiere «Te faltan 137 g… 5 pechugas», que no es práctico.
- **Propuesta:** aviso suave cuando la media semanal queda por debajo del 75 % de la meta; el consejo de proteína nocturno propone como mucho 40–50 g y reparte el resto al día siguiente.
- **Coste:** S–M.

### 12. Progreso de cardio (R3-13)
- **Problema:** correr o bici no tienen «Ver progreso», ni ritmo min/km, ni km por semana.
- **Propuesta:** tarjeta de progreso de cardio con ritmo medio, km por semana y comparación con la sesión anterior.
- **Coste:** M.

### 13. Meta de sueño según la edad (R3-33)
- **Problema:** un menor ve «5,5 / 7 h» sin comentario, aunque a su edad se recomiendan 8–10 h, y con ánimo 2 no hay ningún mensaje.
- **Propuesta:** meta de sueño por edad (8–10 h para menores de 18) y un mensaje suave cuando hay poco sueño y ánimo bajo.
- **Coste:** S–M.

## Ronda de testers 2026-12-02, ronda 4 (pendientes de Ian)

### 14. Aviso de meta muy baja para adultos (R4-13)
- **Problema:** un adulto puede guardar una meta propia de 1100 kcal con un gasto de unas 2140, o bajarla a 960 con «Bajar 50 kcal» en «Tus metas», sin ningún aviso. La protección del 90 % del gasto solo existe para menores (Spec 274).
- **Propuesta:** una línea en el mismo sitio, sin bloquear, cuando la meta quede por debajo del 85 % del gasto o del piso de la Spec 089: «Es mucho menos de lo que gastas. ¿Seguro?». Se puede guardar igual. Va en «Editar meta diaria» y en el paso 6 de «Tus metas».
- **Coste:** M (dos pantallas y sus tests; el umbral lo decide Ian).

### 15. Aviso suave con un peso objetivo bajo en menores (R4-12)
- **Problema:** una menor de 52 kg y 159 cm puede fijar 47 kg de meta (IMC 18,6 con la meta) sin ningún comentario.
- **Propuesta:** si el peso objetivo de un menor da un IMC bajo para su edad, o es más de un 5 % por debajo del actual, mostrar una línea «Habla de esta meta con un profesional de la salud» en el alta y en Físico. No se bloquea.
- **Coste:** S–M (tablas de IMC por edad o un umbral fijo).

### 16. Objetivo de hoy para ejercicios por tiempo (R4-26)
- **Problema:** la plancha (45 · 40 · 35 s) nunca recibe «Objetivo de hoy». Solo ve «La última vez» y «Repetir». Las Specs 083 y 125 lo excluyen a propósito.
- **Propuesta:** en segundos, el objetivo suma 5 s a la serie más corta (con un tope de 120 s por serie) y explica «5 segundos más en tu serie más corta».
- **Coste:** S–M (`objetivoDeHoy`, Live Mode y la regla de la Spec 271 en modo tiempo).

### 17. Calistenia: sin «Kilos movidos 0 kg» y un plan de 2 días con dominadas (R4-33)
- **Problema:** quien solo entrena con su peso ve «Kilos movidos 0 kg» en el resumen del día, y no hay plan de 2 días ni de calistenia con dominadas.
- **Propuesta:** ocultar «Kilos movidos» cuando es 0 y mostrar «Repeticiones» en su lugar. Añadir un plan «Calistenia, 2 días» a los planes de la Spec 125.
- **Coste:** S para la métrica; M para el plan (contenido y tests del plan).

### 18. IA incluida sin clave propia (R4-34)
- **Problema:** una tester dice que pagaría por no tener que sacar una clave de Google AI Studio.
- **Propuesta:** decidir el modelo de negocio: IA incluida con suscripción (necesita un servidor que guarde la clave y controle el gasto) o mantener la clave propia.
- **Coste:** L (servidor, cuentas y pagos). Decisión de Ian.

### 19. ¿Una caminata cuenta como día de entreno? (R3-31)
- **Problema:** con un plan de lunes y miércoles, anotar «Caminé 20 min» el jueves da «Entrenaste 3 días · Meta de la semana cumplida» (confirmado por Sofía y Valeria). Toda la app cuenta cualquier registro de entreno, cardio suave incluido (`fechasEntreno`), y la Spec 143 y los planes con caminata se apoyan en eso («Una caminata también cuenta»).
- **Propuesta:** elegir una opción. (a) Para la meta semanal de entreno, la caminata cuenta solo si es del plan en curso o dura 30 min o más. (b) Cuenta igual, pero la fila de la semana dice «3 días con movimiento». (c) Dejarlo como está.
- **Coste:** S para (a) o (b) (`resumenSemanaEntrenos` y sus tests).

## Guardar fotos de Físico sin IA (noche 2026-12-04, emulador Android)
Hoy las fotos de Físico solo se guardan si el análisis de Gemini sale bien; sin clave no hay forma de guardarlas. Propuesta: un botón «Guardar sin analizar» que crea el registro con fotos, peso y hora, y la opción de analizarlo después. Toca la lista, la comparación y la cuota de IA. Pendiente de que Ian lo apruebe.
