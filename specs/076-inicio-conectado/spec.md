# Spec 076: Inicio nuevo y conectado

> Redactada por Claude Code el 2026-11-28. Decisión del dueño en el grill-me (Q4 A): Inicio con anillos tocables por área, después la tarjeta «Siguiente acción», luego la semana y la racha, y el mes al final. Paleta: Spec 074; movimiento: Spec 075. El consejo diario con IA es la Spec 078; el botón «+», la 077.

## 1. Problema
Inicio muestra un bloque «Hoy» con 4 cifras, un botón y la semana. No dice qué hacer a continuación, y tocar una cifra no lleva a ningún sitio: las áreas no se sienten conectadas.

## 2. Requerimientos Funcionales
- **RF-1. Anillos del día.** Debajo del saludo, una fila de 4 anillos tocables, cada uno con su icono, su cifra y su etiqueta:
  - **Entreno:** ejercicios de hoy; el anillo se cierra con 1 o más.
  - **Calorías:** kcal frente a la meta activa.
  - **Agua:** ml frente a la meta resuelta (Spec 073).
  - **Estudio:** minutos frente a 60 min (meta por defecto, que se muestra como «de 60 min»).
  - **Comportamiento:**
    - en curso, cada anillo usa su tono: blanco cálido, salvo el agua, que usa `dato.agua`;
    - al cerrarse, pasa a salvia y muestra un check;
    - el anillo se llena con la animación de la Spec 075 (o salta, con «reducir movimiento»);
    - al tocarlo, se va a su pestaña: Entreno → Entrenos, Calorías y Agua → Nutrición, Estudio → Estudio.
  - **Accesibilidad:** cada anillo es un botón con su etiqueta: «Calorías: 800 de 2610 kilocalorías. Abrir Nutrición».
  - **Sin meta** (perfil sin completar): el anillo muestra solo la cifra.
- **RF-2. «Siguiente acción».** Una tarjeta con una sola sugerencia, calculada por reglas simples (sin IA), y un botón que la resuelve. Se aplica la primera regla que se cumpla:
  1. Perfil sin completar → «Completa tu perfil para calcular tus metas» → «Completar perfil».
  2. Sin entreno hoy y por debajo de la meta semanal → «Aún no entrenas hoy. Te faltan N días esta semana» → «Empezar entreno».
  3. A partir de las 12:00, con menos del 50 % de la proteína → «Te faltan N g de proteína» → «Registrar comida».
  4. A partir de las 15:00, con menos del 50 % del agua → «Te falta N L de agua» → «+ 250 ml» (suma en el momento y muestra la confirmación de la Spec 075).
  5. Si no, «Vas al día. Sigue así» → «Ver tu año» (lleva a «Tu año»).
- **RF-3. Orden de Inicio.**
  1. Saludo y engranaje;
  2. anillos;
  3. «Siguiente acción»;
  4. semana y racha (la tarjeta de siempre);
  5. el mes al final.

  Desaparecen el bloque «Hoy» en 2×2 y el botón grande «Empezar entreno» (ahora es una acción de la tarjeta).
- **RF-4. Datos.** App pasa a Inicio la proteína de hoy (`proteinasHoy`), calculada igual que `caloriasHoy`. El agua sale de `useAguaHoy` (Spec 073).
- **RF-5. Anillo.** Componente base nuevo `AnilloProgreso` con `react-native-svg`, instalado con `npx expo install` (lo incluye Expo Go):
  - 64 dp de diámetro y trazo de 6, con los extremos redondeados;
  - pista `trackProgress`;
  - progreso animado con `useAnimatedProps` (en el hilo de UI).

## 3. Fuera de alcance
- Consejo diario con IA (078).
- Botón «+» (077).
- Pasada por pestaña (079+).

## 4. Criterios de Aceptación
- **CA-1:** Tests puros de `siguienteAccion(datos, fecha)`: cada una de las 5 reglas, su orden de prioridad y los bordes de las 12:00 y las 15:00.
- **CA-2:** Test de Inicio:
  - se ven 4 anillos con sus etiquetas accesibles;
  - tocar cada uno llama al manejador de su pestaña;
  - con la meta cumplida, el anillo muestra el check;
  - no aparecen el 2×2 «Hoy» ni el botón «Empezar entreno» fuera de la tarjeta.
- **CA-3:** Test de «Siguiente acción»: el botón de la regla del agua suma 250 ml.
- **CA-4:** `AnilloProgreso`: la etiqueta, el progreso limitado a 0–1 y el estado cumplido (check y color salvia).
- **CA-5:** `npm run gate` en verde. En el emulador al 100 % y al 130 %, los 4 anillos caben en una fila a 360 dp; desde el 125 % de letra en pantallas de menos de 380 dp, pasan a 2×2 para que las etiquetas no se corten.
