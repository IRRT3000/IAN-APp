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
- Ian (03:25 UTC): 1) mañana la enseña; 2) dio una clave de prueba de Gemini: IA real desde la ronda 2 (la clave vive solo en /tmp/ixn-secreto/k fuera del repo y en la app del emulador; se borra al cerrar); 3) release nueva solo mañana y solo con todo probado por completo.
- Android (03:30 UTC): la sesión de la PC no pega la clave (decisión prudente); IA real en el emulador queda para que Ian la pegue. IA real sí en los testers web.
- Gate en Windows: lint falla por scripts de testers/ que importan rutas de Linux (hay que sacar `*-scripts/` de git); 63 tests fallan solo por CRLF (core.autocrlf), con LF quedan 2 timeouts de 5 s por carga.
- A-5 alta paso 4: con teclado abierto, «Continuar» sube y tapa «Peso de hoy» y «Peso objetivo» (capturas 31, 32). A-6 Inicio a 360 dp: anillo de Calorías «0 /» sin meta y Agua «0 ml / 2,5» sin «L» (captura 36). A-7 leve: estatura 80,5 muestra «81 cm» en el resumen y el error sale hasta Continuar.
- 07:30–09:20 UTC: Spec 311 verificada en Android (6/6 OK). Spec 312 hecha (a4ac2e4 + ad73095; pausa por límite de uso de 07:38 a 08:50). Spec 313 IA coherente hecha (1ac63c8).
- Ronda 4 (build ad73095, IA real, sin la 313): Valeria 7,5/7, Mateo 7,5/7, Camila 7,5/7, Rosa 7/6,5. Común: el aviso de guardado abajo tapa lo recién guardado; foco web invisible en claro; media semanal = esta semana; «Meta» parece etiqueta; «Ej. 450» en negrita; check-in bajo la cabecera. Spec 314 en marcha.
- Android 312: 7/8 OK; falla: la franja «Sumaste 250 ml · Deshacer» tapa la pista «Desliza para ver más» en Registrar con letra grande (va a la siguiente spec).
