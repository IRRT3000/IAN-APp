# Spec 284: la caminata cuenta como medio día y la sugerencia sube peso a quien ya sube

Decisiones de Ian del 2026-12-03 sobre las preguntas de la noche (PENDIENTE-IAN de `testers/ronda-20261202/progreso.md`), más un fallo encontrado al grabar el video.

## Problema
1. **R3-31:** una caminata de 20 min da un día de entreno completo en la meta semanal. Con un plan de 2 días, caminar el jueves daba «Meta de la semana cumplida». Ian decidió que un día con solo caminata cuente como **medio día**.
2. **R3-7 (propuesta 8):** «Mi próxima sesión» (Spec 271) solo propone subir peso tras 2 sesiones completas con el **mismo** peso. Quien ya sube peso en cada sesión nunca ve «sube peso». Ian dijo que sí: también debe proponerse.
3. **Fallo nuevo:** con una rutina de 10 repeticiones, si la última vez hiciste 12 en todas las series (y la anterior quedó corta), la tarjeta dice «busca 11 repeticiones en la primera serie»: menos de lo que hiciste.
4. **Spec 283:** Ian confirmó que «Peso de hoy» en «Editar perfil» pasa a ser el peso actual. Ya está así; no hay cambio de código.

## Criterios de aceptación
- **CA-1:** en la meta semanal de entrenos (`resumenSemanaEntrenos`), un día cuenta 1 si tiene algún registro que no sea cardio de la actividad `caminar` (fuerza u otro cardio), y 0,5 si todos sus registros son caminatas. `diasEntrenados` es la suma (puede ser 2,5). `restantes` = máx(0, meta − suma); `cumplida` = suma ≥ meta. Cada día lleva `medio: true` cuando cuenta 0,5. `dias[].entreno` sigue en `true` para ese día.
- **CA-2:** ejemplo de R3-31: plan lunes y miércoles con fuerza, jueves solo «Caminé 20 min», meta 3 → `diasEntrenados` 2,5, `cumplida` false, `restantes` 0,5. Con dos caminatas en días distintos y una sesión de fuerza, meta 2 → 2, cumplida.
- **CA-3:** los textos de la meta semanal muestran la cifra con coma y medio día en palabras: «Entrenaste 2,5 de 3 días esta semana» (Inicio, `lineaMetaSemanal`), «2,5 de 3 días esta semana» (Entrenos, `textoSemana`), «2,5 de 3» en la cifra de `TarjetaMotivacion` y en `textoImagenSemana`, y «Te falta medio día para tu meta.» / «Te falta medio día esta semana.» cuando falta 0,5. «1,5 días», «0,5» nunca aparece como «0,5 días» (se dice «medio día»). Con cifras enteras, todo sale igual que hoy.
- **CA-3b:** con la meta cumplida con medios: «Meta cumplida · 3,5 días». Un registro de cardio sin `actividad` o con otra actividad cuenta como día completo; solo `actividad === 'caminar'` vale medio.
- **CA-4:** la meta semanal que cuenta estudio o cualquier área (`resumenSemanaHabitos`), la constancia de 14 días, los anillos, el mapa y «hecho hoy» de recordatorios no cambian: una caminata sigue contando como día activo ahí.
- **CA-5:** la celebración de meta cumplida (`useCelebracionMetaSemanal`) y Siguiente acción (`diasEntrenadosSemana`) funcionan con la suma: con 2,5 de 3 no se celebra; Siguiente acción dice «Te falta medio día esta semana.».
- **CA-6 (R3-7, cambia el CA-3 de la 271):** en `decidirProgresion`, modo carga, «2 últimas completadas» acepta que la penúltima tenga **menos o igual** peso máximo que la última (antes exigía el mismo). Ejemplo: 80 kg × 8, 8, 8 y luego 82,5 kg × 8, 8, 8, adulto, 3 sesiones o más → `subirPeso` a 85 kg × 8. La penúltima debe tener al menos el 95 % del peso de la última (el mismo tope del 5 % de la subida): así una sesión de descarga (90 %) o una penúltima mucho más ligera no cuentan, y tras una descarga hacen falta 2 sesiones completas a peso pleno. Si la penúltima tenía **más** peso que la última, no cuenta (sigue como hoy). Menores y sin edad (CA-8 de la 271): `subirReps`, sin superar el peso de la última.
- **CA-7 (fallo de repeticiones):** cuando la regla sugiere sumar repeticiones en la primera serie (`subirRepsPrimera`), la meta de esa serie es máx(objetivo, repeticiones hechas en la primera serie de trabajo de la última sesión) + paso, con el tope de siempre (15 reps o el de tiempo; si lo pasa, `repetir`). Ejemplo: rutina de 10, última 82,5 × 12, 12, 12, penúltima corta → «Mantén 82,5 kg y busca 13 repeticiones en la primera serie». Las demás series siguen con el objetivo (ejemplo: 13, 10, 10). Si esa meta pasa el tope, la sugerencia es repetir las series de la última vez tal cual (`repetirComoLaUltima`), nunca menos repeticiones de las hechas. Vale para todos los usos de `subirRepsPrimera` (última completada, incremento pequeño y menores).
- **CA-8:** Live Mode, «Usar en mi próxima sesión» y el texto con IA usan la misma decisión (sin cambios propios). Las pruebas de las Specs 271, 272, 273, 275 y 279 se ajustan solo donde el CA-6 o el CA-7 cambian el resultado esperado.
- **CA-9:** `npm run gate` en verde.

## Fuera de alcance
- Cambiar cómo se ven los puntos de la semana (un día con caminata se sigue marcando).
- Contar caminatas largas como día completo.
