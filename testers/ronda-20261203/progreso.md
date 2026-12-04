# Noche 2026-12-03 → 04: rondas de testers para pulir el diseño

Pedido de Ian (2026-12-03 20:33 hora de México): varias rondas de testers (Sonnet, esfuerzo medio) y mejorar el diseño; «para mañana quiero una UI perfecta». Sin preguntarle de noche.

## Topes
- Hora límite: 07:00 México (13:00 UTC) (Ian, 03:03 UTC). Pruebas reales también en la PC de Ian (Remote Control, emulador + Expo Go).
- Máximo 5 rondas; 4 testers por ronda (Sonnet, esfuerzo medio); máximo 4 specs por ronda.
- IA simulada (no hay clave): no se valora la calidad de la IA.
- Rama `claude/project-thread-boeojc`. Sin merge a main ni releases. Ideas nuevas solo se planifican.
- Foco: diseño y uso (jerarquía, pulsabilidad, contraste, vacíos, consistencia), con la regla «sin cajas» + chips tenues (Spec 302).

## Estado
- Ronda 0: Spec 302 (mezcla) en construcción.
- Ian (02:41 UTC): si se acaba lo de los testers, seguir mejorando la app: más práctica, accesible y llamativa (sobre lo que ya existe; funciones nuevas solo planeadas).
- Spec 302 hecha: 083af60 (A), 48be0bb (B; arreglo de barras de macros tras la revisión). Gate 360 suites / 5692 tests.
- Ronda 1: build de 48be0bb en http://127.0.0.1:8099 (/tmp/ixn-web). Testers: Lucía 18 (360×740), Marco 26 powerlifting, Ana 22 baja visión modo claro, Toño 20 rompedor diseño.
- PC de Ian lista (03:15 UTC): worktree D:\MiNuevaApp\ixn-boeojc en 48be0bb (el repo principal tiene cambios sin commit, no se tocó). Emulador ixn_gama_baja (emulator-5556, 720×1600) con Expo Go 58.0.6 y Metro en 8081 (Fast Refresh). Arranca sin rojo; 4 avisos amarillos (Reanimated x2, expo-notifications en Expo Go). Capturas en D:\MiNuevaApp\capturas-noche.
- Hallazgos Android (A-1..A-4) para sumar a la ronda 1: filas fantasma fijas bajo «Aún no hay comidas/sesiones hoy» en Nutrición y Estudio; Ajustes > Tema sin opción marcada; Agua: «− 250 ml» como chip y «+ 500 ml»/«Otra cantidad» sin fondo (inconsistente) e icono (i) solo en una fila; aviso Reanimated «Dependencies should only be used on the web».
