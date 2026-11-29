# Tareas: Spec 110, pantallas apretadas

Estado: plan APROBADO el 2026-11-29 (re-revisión: el bloqueante resuelto y el punto importante anotado). La revisión pidió CAMBIOS_REQUERIDOS (1 bloqueante), que están en «Ajustes tras la revisión» de `plan.md` y mandan sobre el resto. Sin modo horizontal (D0). Se implementa después de la Spec 107.

- [ ] 1. RF-1: pestañas solo con icono (`pestanasSoloIcono` con su test) e indicador ajustado. Partir de la versión de la 107.
- [ ] 2. RF-2: `SelectorSemanal` dentro de un `ScrollView` horizontal con `minWidth` 40, que centre el día elegido y muestre el rango completo.
- [ ] 3. RF-3: `Chip` sin `numberOfLines` y con `flexShrink`.
- [ ] 4. RF-4: gráfica de peso con fechas absolutas, `cadaCuantasFechas` y cifras en 2×2.
- [ ] 5. RF-5: borde de actividad de 3:1 o más, también en la leyenda.
- [ ] 6. RF-6: reproducir «reducir movimiento» en la web y corregirlo solo si falla.
- [ ] 7. Tests, gate, capturas en 3 configuraciones y video.
