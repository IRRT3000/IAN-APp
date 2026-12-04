# Spec 317: Estudio, la IA a la vista

## Por qué
En la comparación a ciegas del 2026-12-04, los testers dijeron que «Resumen de hoy» y «Plan de repaso» quedan abajo, después de todas las sesiones, y casi no se ven. Además, sin apuntes hoy, «Resumen de hoy» sale como una fila apagada que no lleva a nada. El equipo recomendó subir la IA y quitar ese callejón sin salida, sin cajas (Specs 291 y 296). Ian aprobó el 2026-12-04.

## Criterios
- CA-1: Sin filtro de materia, la sección «Con IA» (Resumen de hoy y Plan de repaso) pasa del pie de la lista a la cabecera, justo antes del encabezado «Sesiones de hoy» (o «Sesiones del …»). Con 3 sesiones hoy, en 360×740, la fila «Resumen de hoy» se ve sin desplazar.
- CA-2: Hoy, la fila «Resumen de hoy» solo aparece cuando se puede usar: hay al menos una sesión de hoy con apuntes, o ya hay resumen guardado. Sin apuntes no se muestra la fila apagada; queda solo «Plan de repaso».
- CA-3: El estado sin clave de IA no cambia (sigue el `BotonIA` común con «Ir a Configuración»).
- CA-4: Con filtro de materia nada cambia. En días pasados, el resumen guardado se ve en la nueva posición; sin resumen guardado no se ve nada, como antes.
- CA-5: «Estadísticas» se queda en el pie de la lista.
- CA-6: Sin cajas nuevas: `spec291EstudioSinCajas` y `spec296SinCajasNuevas` pasan. Test nuevo `__tests__/spec317EstudioIAALaVista.test.js` cubre CA-1, CA-2 y CA-4.
