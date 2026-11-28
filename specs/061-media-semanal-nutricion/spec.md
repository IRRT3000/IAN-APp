# Spec 061: Media semanal en Nutrición

> Redactada por Claude Code el 2026-11-28 como extra de la ronda 3 («nuevas funciones que aporten algo»).

## 1. Problema
Nutrición solo muestra los totales del día elegido. Para saber si una persona va bien con su meta importa la tendencia de la semana, no un día suelto: un día alto se compensa con otro bajo. Ahora hay que ir día por día en la tira para hacerse una idea.

## 2. Requerimientos Funcionales
- **RF-1 (Cálculo).** Nueva función pura `resumenSemanaNutricion(comidas, fechaSemana, hoy)` (firma ajustada tras la revisión del plan) en `src/utils/resumenNutricion.js`.
  - La semana va del lunes al domingo de `fechaSemana`, con `inicioSemana` y `sumarDias`, y nunca pasa de `hoy`.
  - Toma los días de ese tramo que tengan al menos una comida.
  - Devuelve `{ dias, mediaCalorias, mediaProteinas }`, con medias redondeadas a entero. Cada media es el total de esos días entre el número de días.
  - Las calorías y proteínas de cada comida se leen como `calorias` y `proteinas ?? macros?.proteinas`. Los valores que no sean números cuentan como 0.
- **RF-2 (Vista).** En la tarjeta de calorías de Nutrición, justo encima del texto «Meta automática…», una línea:
  - «Media de esta semana: {mediaCalorias} kcal y {mediaProteinas} g de proteína ({dias} días registrados)».
  - Se calcula sobre la semana del día elegido en la tira (`fechaSeleccionada`), así un día pasado de otra semana muestra la suya.
  - Solo se muestra con 2 días registrados o más, porque con 1 día la media repite el total del día.
  - Si es un día pasado de la semana anterior, el texto dice «Media de esa semana».
- **RF-3 (Accesibilidad).** La línea se lee como texto. Los números usan el mismo formato que el resto de la tarjeta (enteros, sin separador de miles).

## 3. Fuera de alcance
- Gráficas semanales.
- Medias de carbohidratos y grasas.
- Comparación con semanas anteriores.

## 4. Criterios de Aceptación
- **CA-1:** Tests de `resumenSemanaNutricion`:
  - semana con 3 días registrados;
  - días fuera de la semana ignorados;
  - días después de `fechaReferencia` ignorados;
  - cambio de mes y de año;
  - lista vacía o con valores no numéricos.
- **CA-2:** Test de UI:
  - con comidas en 2 días de la semana, aparece la línea con las medias correctas;
  - con 1 día no aparece;
  - en un día de la semana anterior, la línea dice «Media de esa semana».
- **CA-3:** `npm run gate` en verde.
- **CA-4:** Emulador con dos comidas de prueba en días distintos de esta semana: aparece la línea, a letra 100 % y 130 %. Después se borran las comidas. Captura en `specs/037-rediseno-ui/capturas/fase23/`.
