# Spec 039: Rediseño, fase 2 — Inicio

> Redactada por Claude Code el 2026-11-28. Segunda fase del rediseño (Spec 037). Contrato visual: `specs/037-rediseno-ui/diseno.md` §5 «Inicio». Base disponible desde la Spec 038.

## 1. Problema
Inicio mezcla periodos (ejercicios y calorías de hoy junto a días activos de todo el historial), no muestra Estudio, repite accesos que ya da la barra, tiene un eslogan y una «píldora de pasaporte» con 182 cm y 74 kg inventados si no hay perfil, y dos botones que llevan al mismo mapa de calor.

## 2. Requerimientos Funcionales
- **RF-1 (Encabezado).** `EncabezadoPantalla` en tamaño `grande`: título «Hola, {nombre}» (o «Inicio» sin nombre, para no repetir la sección «Hoy»), subtítulo con la fecha legible en formato «Sábado, 28 de noviembre» y acción `settings` con etiqueta «Abrir configuración». Desaparecen la insignia «ACTIVO / EN ESPERA», el eslogan y la píldora «Pasaporte biométrico».
- **RF-2 (Tarjeta «Hoy»).** Una `Tarjeta` con `EncabezadoSeccion` «Hoy» y `FilaMetricas` de tres métricas del mismo día:
  - **Entreno:** número de ejercicios de hoy; debajo, `BarraProgreso` con meta 1 (verde en cuanto hay un ejercicio) y etiqueta «Entreno de hoy».
  - **Calorías:** kcal de hoy con la unidad «/ {meta} kcal» cuando hay meta; `BarraProgreso` frente a la meta activa (la misma que usa Nutrición: `cargarMetaNutricion` + `resolverMetaActiva`). Sin meta (sin perfil), solo el número y sin barra.
  - **Estudio:** minutos de estudio de hoy («min»), sin barra (no hay meta de estudio).
  - Se quita «Días activos».
- **RF-3 (Acción principal).** Un único `Boton` primario grande a lo ancho: «Empezar entreno» (icono `activity`) si hoy no hay ejercicios; si ya los hay, «Registrar comida» (icono `camera`), que lleva a Nutrición.
- **RF-4 (Sin perfil).** Si el perfil no tiene altura o peso válidos, en lugar de datos inventados aparece una `Tarjeta` «Completa tu perfil para calcular tu meta diaria.» con un `Boton` secundario «Completar perfil» que abre la edición de perfil.
- **RF-5 (Esta semana).** `TarjetaMotivacion` adopta el lenguaje v2 sin cambiar su API ni sus etiquetas accesibles: título de sección «Esta semana» con el enlace «Cambiar meta» (botón con la misma etiqueta accesible «Cambiar meta semanal» y `aria-expanded`), cifras sin cajas internas (días frente a meta en `metricL` y racha en texto), puntos de la semana en blanco y en verde (`accent`) cuando la meta de la semana está cumplida, y el texto de estado.
- **RF-6 (Mes).** `EncabezadoSeccion` con el mes y el año («Noviembre 2026») y un único enlace «Ver año»; debajo el bloque del mes dentro de una `Tarjeta`. Se elimina el botón «Ver Heatmap Anual Completo».
- **RF-7 (Margen de pantalla).** El margen lateral de todas las pestañas pasa de 16 a `TOKENS.layout.screenMargin` (20) en el contenedor de `App.js`.
- **RF-8 (Datos).** `App.js` pasa a Inicio `minutosEstudioHoy` (suma de minutos de las sesiones de hoy) y `onIrAEstudio`. La meta de calorías se lee con un hook nuevo `useMetaNutricionActiva(perfil)` (en `utils/`), reutilizable por Nutrición.

## 3. Fuera de alcance
Cambiar el mapa de calor anual (`HeatmapView`) y el modal de resumen del día.

## 4. Criterios de Aceptación
- **CA-1:** Test de UI de Inicio: con datos de hoy se ven el título, la fecha legible, las tres métricas con sus etiquetas accesibles («Entreno: 2 ejercicios», «Calorías: 800 / 2800 kcal», «Estudio: 45 min»), un único botón primario con el texto correcto según haya o no ejercicios, y no aparecen «Días activos», «EN ESPERA», «Pasaporte» ni «Ver Heatmap Anual Completo».
- **CA-2:** Sin perfil válido aparece «Completar perfil» y no aparecen «182 cm» ni «74.0 kg»; pulsarlo llama a `onAbrirEdicionPerfil`.
- **CA-3:** El enlace «Ver año» llama a `onIrAHeatmap` y la acción de configuración a `onAbrirConfiguracion`.
- **CA-4:** Los tests de `motivacionUI.test.js` siguen en verde sin cambiar sus consultas (misma API y etiquetas).
- **CA-5:** `useMetaNutricionActiva` tiene test: sin perfil devuelve meta nula; con perfil devuelve la meta automática; con meta manual guardada devuelve la manual.
- **CA-6:** `npm run gate` en verde.
- **CA-7:** Emulador: capturas de Inicio a 1.0 y 130 % en `specs/037-rediseno-ui/capturas/fase2/`; nada se corta y el botón principal queda visible sin desplazar en un `medium_phone`.
