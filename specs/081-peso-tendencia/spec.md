# Spec 081: Peso de tendencia, ritmo semanal y fecha estimada de meta

> Redactada por Claude Code el 2026-11-28 a partir de la lluvia de ideas aprobada por el dueño (nivel 1, esfuerzo S). Referencias: Happy Scale, Libra y MacroFactor.

## 1. Problema
- La tarjeta «Evolución del peso» de Físico muestra el peso crudo de cada día. El peso diario sube y baja por agua, sal o la hora del día, y eso genera ansiedad: un día malo parece un retroceso.
- La tarjeta no dice a qué ritmo cambia el peso ni cuándo llegará el usuario a su meta, y el perfil no guarda una meta de peso.

## 2. Requerimientos Funcionales
- **RF-1. Tendencia suavizada.** Función pura `serieTendencia(puntos)` sobre la serie diaria de `seriePeso`: media móvil exponencial con α = 0,1 por día. Si entre dos registros pasan `g` días, se usa α_g = 1 − (1 − α)^g, para que un hueco largo pese más que un día. El primer punto arranca la tendencia en su propio peso. Devuelve `{ fecha, pesoKg, tendenciaKg }` con 1 decimal.
- **RF-2. Ritmo semanal.** `ritmoSemanal(serie)` = cambio de la tendencia entre el último punto y el punto más cercano a 14 días antes (sin bajar de 7 días de separación), convertido a kg por semana con 2 decimales. Devuelve `null` si hay menos de 3 puntos o menos de 7 días entre el primero y el último.
- **RF-3. Meta de peso opcional.** `pesoObjetivoKg` (20–400, 1 decimal) vive en el objeto de preferencias compartido (ya viaja en el respaldo). Servicio `services/preferenciaPesoObjetivo.js` con `cargarPesoObjetivo()` (nunca lanza; `null` si no hay o no es válido) y `guardarPesoObjetivo(kg | null)` (lanza si no es válido; `null` lo borra).
- **RF-4. Fecha estimada.** `estimarFechaMeta({ tendenciaKg, ritmoKgSemana, pesoObjetivoKg, hoy })` devuelve:
  - `{ estado: 'alcanzada' }` si la tendencia está a 0,3 kg o menos de la meta;
  - `{ estado: 'fecha', fecha }` (fecha local `YYYY-MM-DD`) si el ritmo va hacia la meta y su valor absoluto es al menos 0,05 kg/semana, y la fecha cae dentro de 104 semanas;
  - `{ estado: 'lejos' }` si va hacia la meta pero tardaría más de 104 semanas;
  - `{ estado: 'sentidoContrario' }` si el ritmo se aleja de la meta;
  - `{ estado: 'estable' }` si el ritmo es menor de 0,05 kg/semana;
  - `null` si falta algún dato.
- **RF-5. Tarjeta.** En «Evolución del peso», con 2 o más puntos en el rango:
  - cada barra lleva una marca horizontal fina (2 dp, color de acento) a la altura de su tendencia; la escala de alturas usa el mínimo y el máximo de pesos y tendencias juntos;
  - debajo de las cifras, una línea «Tendencia: 78,4 kg · −0,4 kg por semana» (sin ritmo si es `null`);
  - una línea según RF-4: «A este ritmo llegas a 75 kg hacia el 14 mar 2027», «Ya estás en tu meta de 75 kg», «Tu meta de 75 kg está a más de 2 años a este ritmo», «Ahora te alejas de tu meta de 75 kg» o «Tu peso está estable»;
  - un botón «Fijar meta de peso» (sin meta) o «Meta: 75 kg» (con meta), que abre un modal accesible con un campo numérico, «Guardar» y «Quitar meta».
  - El ritmo y la fecha usan siempre todo el historial, no el rango elegido, para que no cambien al tocar «30 d».
- **RF-6. Accesibilidad.** La etiqueta de la gráfica suma «Tendencia: X kilos». Las líneas nuevas son texto legible; el botón tiene rol y nombre.

## 3. Fuera de alcance
- Usar la tendencia para recalcular las calorías (lo hará la revisión semanal con TDEE adaptativo, más adelante).
- Hitos y celebraciones al llegar a la meta.
- Pedir la meta de peso en el onboarding.

## 4. Criterios de Aceptación
- **CA-1:** Tests puros de `serieTendencia`: un punto → tendencia igual al peso; dos puntos seguidos 80 → 79 dan 79,9; con un hueco de 7 días el salto es mayor que con 1 día; nunca usa `toISOString`.
- **CA-2:** Tests de `ritmoSemanal`: menos de 3 puntos → `null`; una bajada lineal de 0,1 kg al día durante 21 días da un ritmo negativo; menos de 7 días de historial → `null`.
- **CA-3:** Tests de `estimarFechaMeta` para los 5 estados y `null`, con la fecha calculada en local (por ejemplo, 78 kg, −0,5 kg/sem, meta 76 → 4 semanas → 28 días después de `hoy`).
- **CA-4:** `guardarPesoObjetivo(75)` conserva el resto de preferencias; `guardarPesoObjetivo(null)` borra la clave; 10 o 500 lanzan error; `cargarPesoObjetivo()` devuelve `null` con un valor roto.
- **CA-5:** UI: con registros y meta se ven la línea de tendencia y la de la fecha; sin meta sale «Fijar meta de peso»; el modal guarda y la tarjeta se actualiza sin salir de la pantalla; «Quitar meta» vuelve al estado sin meta.
- **CA-6:** Los tests de `graficaPesoUI` existentes siguen pasando (se ajustan solo los de altura si cambia la escala, justificado).
- **CA-7:** `npm run gate` en verde.
