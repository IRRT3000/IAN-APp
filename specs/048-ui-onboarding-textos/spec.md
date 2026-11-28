# Spec 048: Rediseño, extra — onboarding sin jerga

> Redactada por Claude Code el 2026-11-28. El onboarding (Spec 022) ya usa los tokens v2 desde la Spec 044 (colores) y tiene su propia estética de pasos; lo que no encaja con `specs/037-rediseno-ui/diseno.md` §1.5 («los textos dicen la tarea y no venden») son sus textos. Esta spec cambia solo textos; la estructura, la lógica y los estilos no cambian.

## 1. Problema
El primer contacto con la app dice «Calibración biométrica IA», «Precisión biométrica personalizada», «Configura tu arquitectura física base… los modelos de Gemini IA», «Antropometría base», «Dirección estratégica», «Guardar y Calibrar IA». Es jerga que no explica qué se pide ni para qué.

## 2. Requerimientos Funcionales
- **RF-1 (Textos).** Sustituciones exactas (visibles y, si existen, en etiquetas accesibles):

| Antes | Después |
|---|---|
| CALIBRACIÓN BIOMÉTRICA IA | BIENVENIDA |
| Precisión Biométrica Personalizada | Configura tu perfil |
| Configura tu arquitectura física base en 4 pasos. Estos parámetros alimentan en tiempo real tus entrenamientos, cálculos metabólicos y los modelos de Gemini IA. | Cuatro pasos rápidos. Con estos datos la app calcula tu meta de calorías, tu progreso y tus análisis. |
| Línea base antropométrica y antigüedad real para calibrar tu volumen y progresión. | Registra series y sigue tus récords y tu progreso. |
| Ajuste metabólico por edad exacta, sexo biológico, peso base y objetivo activo. | Meta de calorías y macros según tu perfil y tu objetivo. |
| Evaluación contextualizada según tu estatura, etapa física y tiempo entrenando. | Peso, fotos y evolución de tu cuerpo. |
| Configurar mi Perfil | Empezar |
| CALIBRACIÓN IA | TU PERFIL |
| CALIBRACIÓN INICIAL | PRIMEROS PASOS |
| EDICIÓN BIOMÉTRICA | EDITAR PERFIL |
| PASO 01 · IDENTIDAD Y BIOLOGÍA | SOBRE TI |
| PASO 02 · ANTROPOMETRÍA BASE | ESTATURA Y PESO |
| PASO 03 · TIEMPO ENTRENANDO | EXPERIENCIA |
| PASO 04 · OBJETIVO FÍSICO PRINCIPAL | OBJETIVO |
| Estatura y Peso de Partida | Tu estatura y peso |
| Experiencia bajo la barra | ¿Desde cuándo entrenas? |
| Dirección Estratégica | ¿Cuál es tu objetivo? |
| EDAD BIOLÓGICA EN VIVO | TU EDAD |
| TIEMPO ENTRENANDO EN VIVO | TIEMPO ENTRENANDO |
| OBJETIVO IA | OBJETIVO |
| PERFIL BIOMÉTRICO CALIBRADO | PERFIL LISTO |
| Guardar y Calibrar IA | Guardar perfil |
| Volver con Perfil Actualizado | Guardar y volver |
| Coeficiente basal masculino / femenino | Hombre / Mujer (para calcular tus calorías) |
| Ajuste hormonal y de masa magra de referencia para estimación calórica masculina. / …femenina. | Se usa solo para estimar tu gasto de calorías. |
| PASAPORTE BIOMÉTRICO OFICIAL | TU PERFIL |
| IXN · PASAPORTE DE ATLETA | IXN · PERFIL |

- **RF-1b (revisiones).** También: banner «BIOLOGÍA CALIBRADA…» → «PARA TU META DE CALORÍAS», celebración sin «Gemini IA» ni «CONTEXT SYNC», frases de objetivo y de experiencia sin «Gemini IA …», clasificación del IMC en palabras simples, «Calibrando Perfil...» → «Guardando…» y el error de sexo sin «calibrar». Los rótulos de paso no llevan «PASO N DE 4» porque la cabecera ya lo muestra.
- **RF-2.** Los textos de objetivos (Volumen, Definición, Mantenimiento, Recomposición) y las validaciones no cambian.

## 3. Criterios de Aceptación
- **CA-1:** Test: recorrer el onboarding con los textos nuevos («Empezar», «Continuar» ×3, «Guardar perfil») guarda el mismo perfil que antes (el test de caracterización solo cambia esas dos consultas); ninguno de los textos «Antes» aparece en el recorrido.
- **CA-2:** Snapshots del onboarding regenerados; el diff revisado solo cambia textos.
- **CA-3:** `npm run gate` en verde.
- **CA-4:** Emulador o web: el onboarding con los textos nuevos, a 1.0 y 130 %, en `specs/037-rediseno-ui/capturas/fase11/` (en la web del panel del navegador, sin tocar los datos del emulador). Datos del navegador borrados al final.
