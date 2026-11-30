# Tareas — Spec 128
- [x] T1 Caché de normalizarNombre e indexarHistoriales (RF-1)
- [x] T2 Caché de ejercicioEstancado (RF-1)
- [x] T3 Revisar mutaciones de los consumidores
- [x] T4 Callbacks estables y React.memo en la barra y el onboarding (RF-2)
- [x] T5 EntradaSuave con View (RF-3)
- [x] T6 Cancelar heroRingPulse (RF-4)
- [x] T7 Tests de CA-1 y CA-3
- [x] T8 Gate, medición en Jest y commit
- [ ] T9 APK y medición en el emulador (CA-6), Expo Go (CA-5)

## Medición previa (Jest, 6 meses, scripts/medicion/perfilPestanas.gen.js)
Cambio de pestaña, ms de render en Node (media de 3 vueltas): Entrenos 37–71, Nutrición 34–37, Físico 23–28, Estudio 21–24, Inicio 55–58. Renders en 15 cambios: barra 15, onboarding 15, LiveMode 6, catálogo 6.

## Medición después (Jest, misma corrida)
Cambio de pestaña: Entrenos 25, Nutrición 33, Físico 18, Estudio 21, Inicio 48 (suma 145 ms frente a 170–238 ms antes). Renders en 15 cambios: onboarding 0 (antes 15), barra 15 (uno por cambio, es la pestaña activa). Segunda llamada a `indexarHistoriales` y `ejercicioEstancado` con la misma lista: menos de 0,001 ms (antes unos 8 y 9 ms).
