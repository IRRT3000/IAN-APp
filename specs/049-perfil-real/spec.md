# Spec 049: Perfil real frente a perfil por defecto y objetivos sin jerga

> Redactada por Claude Code el 2026-11-28 (ronda 3). Arregla un pendiente de la Spec 039 y otro de la 048.

## 1. Problema
- `cargarPerfilUsuario` devuelve un perfil por defecto (182 cm, 74 kg, 2010) cuando no hay perfil guardado. `perfilCompleto` solo mira altura y peso, así que la tarjeta «Completa tu perfil» de Inicio casi nunca aparece y la meta de calorías se calcula con datos inventados.
- Los objetivos del onboarding siguen con textos técnicos: «SUPERÁVIT CONTROLADO», «DÉFICIT PRESERVANDO MASA», «OPTIMIZACIÓN DUAL», «Disminuir tejido adiposo…», «consolidación atlética».

## 2. Requerimientos Funcionales
- **RF-1 (Perfil real).** `perfilCompleto(perfil)` exige además `perfil.onboardingCompletado === true`. Con un perfil por defecto (sin onboarding) Inicio muestra la tarjeta «Completa tu perfil para calcular tu meta diaria.» y no muestra la barra de meta de calorías (salvo meta manual, como hoy).
- **RF-2 (Objetivos).** Textos nuevos en `onboarding/base.js` (`CATALOGO_OBJETIVOS`):

| Objetivo | Etiqueta | Subtítulo |
|---|---|---|
| Volumen | GANAR MÚSCULO | Ganar músculo y fuerza comiendo algo por encima de lo que gastas. |
| Definición | PERDER GRASA | Perder grasa sin perder músculo ni fuerza. |
| Mantenimiento | MANTENER EL PESO | Mantener tu peso con energía estable. |
| Recomposición | LAS DOS COSAS | Perder grasa y ganar músculo a la vez. |

## 3. Criterios de Aceptación
- **CA-1:** Test: `perfilCompleto` es `false` con `PERFIL_USUARIO_BASE` y con un perfil sin `onboardingCompletado`, y `true` con uno completado; Inicio con el perfil por defecto muestra «Completar perfil» y no la barra de calorías.
- **CA-2:** El test de caracterización del onboarding comprueba que no aparecen «tejido adiposo», «OPTIMIZACIÓN DUAL» ni «SUPERÁVIT CONTROLADO»; snapshots regenerados solo por textos.
- **CA-3:** `npm run gate` en verde.
- **CA-4:** Emulador: con el perfil real de Ian, Inicio sigue igual (sin la tarjeta) y el paso de objetivo del modo edición muestra los textos nuevos; se sale sin guardar.
