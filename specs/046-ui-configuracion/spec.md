# Spec 046: Rediseño, extra — Configuración como pantalla completa

> Redactada por Claude Code el 2026-11-28. Cierra la parte de Configuración de `specs/037-rediseno-ui/diseno.md` §5 que la Spec 044 dejó como propuesta. La lógica (perfil, sonidos, respaldo, clave de Gemini) no cambia.

## 1. Problema
Configuración es un panel lateral del 85 % del ancho (máximo 380 pt) sobre un velo, con un título pequeño y bloques sin encabezados de sección. En un teléfono deja una franja inútil a la izquierda y no se parece al resto de pantallas v2.

## 2. Requerimientos Funcionales
- **RF-1 (Pantalla completa).** El panel ocupa todo el ancho de la ventana, con fondo `canvas`, sin borde ni sombra lateral. Entra y sale deslizándose desde la derecha como ahora (mismo resorte), y se cierra con el gesto de deslizar a la derecha, con el botón Atrás de Android y con el botón de volver.
- **RF-2 (Encabezado).** Botón de volver a la izquierda (icono `arrow-left`, 44 pt, etiqueta «Cerrar configuración») y título «Configuración» en `title1`, con rol header. Fuera la «X» de la derecha y el borde inferior de la cabecera.
- **RF-3 (Secciones).** Cada bloque lleva un `EncabezadoSeccion`: «Perfil» (tarjeta de perfil), «Sonido» (interruptor), «Respaldo» (`SeccionRespaldo`) y «Clave de Gemini» (estado, campo y ayudas). El margen lateral es `TOKENS.layout.screenMargin`.
- **RF-4 (Accesibilidad).** Se conservan todas las etiquetas y roles existentes; el velo sigue siendo un botón «Cerrar panel de configuración» (aunque ya no se vea, sirve en web con teclado).

## 3. Criterios de Aceptación
- **CA-1:** Test de UI: con `visible`, se ven el encabezado «Configuración» (header), el botón «Cerrar configuración» (llama a `onCerrar` tras la animación) y los cuatro encabezados de sección.
- **CA-2:** `npm run gate` en verde.
- **CA-3:** Emulador: abrir Configuración desde Inicio ocupa toda la pantalla; volver con el botón y con Atrás; a 1.0 y 130 % en `specs/037-rediseno-ui/capturas/fase9/`. Ajustes sin tocar.
