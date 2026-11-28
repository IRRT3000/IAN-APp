# Spec 050: Onboarding v3 — una pregunta por pantalla, progreso y «Saltar»

> Redactada por Claude Code el 2026-11-28 (ronda 3). Sigue a la Spec 048 (textos) y a la 049 (perfil real). Contrato visual: `specs/037-rediseno-ui/diseno.md` §5 («una pregunta por pantalla con title1, Boton primario Continuar fijo abajo e indicador de pasos en barras»).

## 1. Problema
El paso 1 del onboarding pide a la vez nombre, sexo y fecha de nacimiento, con tres controles distintos en una pantalla larga. No hay forma de entrar a la app sin completar los cuatro pasos.

## 2. Requerimientos Funcionales
- **RF-1 (Seis pantallas).** El asistente pasa de 4 a 6 pasos, cada uno con una sola pregunta:
  1. «¿Cómo te llamas?» — nombre o alias (opcional).
  2. «¿Cuál es tu sexo?» — Hombre / Mujer (obligatorio; misma validación).
  3. «¿Cuándo naciste?» — selector de fecha actual (misma validación de edad).
  4. «Tu estatura y peso» — la pantalla actual de estatura, peso e IMC (es una sola pregunta: tus medidas).
  5. «¿Desde cuándo entrenas?» — la pantalla actual de experiencia.
  6. «¿Cuál es tu objetivo?» — la pantalla actual de objetivo.
  Después viene la celebración, como ahora. El contenido, los controles, las animaciones y la lógica de guardado de cada pregunta no cambian: solo se reparten.
- **RF-2 (Progreso).** La cabecera muestra «PASO N / 6» y 6 segmentos de progreso (lleno hasta el paso actual). El botón «Atrás» y la tecla Atrás de Android retroceden un paso; en el paso 1 vuelven a la bienvenida (alta) o cierran (edición), como ahora. El modo edición arranca en el paso 1.
- **RF-3 (Saltar).** Solo en el alta (no en edición): un enlace «Saltar por ahora» en la bienvenida (debajo de «Empezar») y en la cabecera del asistente (a la derecha, donde la edición tiene la X). Saltar cierra el onboarding sin guardar nada. El perfil queda sin completar (`onboardingCompletado` sigue en false), así que Inicio muestra «Completa tu perfil» (Spec 049) y la app vuelve a ofrecer el onboarding en el próximo arranque.
- **RF-4 (Accesibilidad).** «Saltar por ahora» con rol button y nombre propio; la cabecera anuncia el paso («Paso 3 de 6»).

## 3. Fuera de alcance
Cambiar las preguntas, los rangos o los textos de cada control, o el guardado del perfil.

## 4. Criterios de Aceptación
- **CA-1:** El test de caracterización recorre las 6 preguntas («Empezar», «Continuar» ×5, «Guardar perfil») y guarda exactamente el mismo perfil que antes (snapshot `perfil enviado a guardarPerfilCompletoUsuario` sin cambios); los snapshots de escena se regeneran (cambia la estructura: una pregunta por pantalla).
- **CA-2:** Test: en el paso 2 sin sexo válido sale el error y no avanza; en el paso 3 con una edad fuera de rango, igual; la cabecera muestra «PASO 3 / 6».
- **CA-3:** Test: «Saltar por ahora» en la bienvenida y en la cabecera llama a `onCerrar` y no guarda; en modo edición no aparece.
- **CA-4:** `npm run gate` en verde (incluido `contextoRender` y los tests de `hooksExtraidos`).
- **CA-5:** Emulador: el modo edición recorre los 6 pasos y se sale sin guardar; capturas a 1.0 y 130 % en `specs/037-rediseno-ui/capturas/fase12/`. El alta (bienvenida y «Saltar») se prueba en la web con datos del navegador, que se borran al final.
