# Spec 170 — Seguridad antes de lanzar

Origen: TikTok de @nicofrancken «20 cosas para pedirle a Claude antes de lanzar tu app» (Ian, 2 dic 2026) y el reel de la skill de seguridad de Cloudflare. Ian dio permiso para hacerlo en la rama de la noche.

## Problema
Antes de salir en Play hay que repasar la lista de 20 puntos. IXN hoy no tiene servidor (todo local y la clave de Gemini la pone el usuario), así que muchos puntos aún no aplican, pero los que sí aplican deben quedar cerrados y el resto anotado para cuando llegue el login con Google y la IA pagada por Ian.

## Criterios de aceptación
- **CA-1:** `npm audit --omit=dev` sin avisos críticos ni altos. Solo se aceptan arreglos sin `--force` (cambios compatibles en el lockfile); los moderados que exigen subir Expo de versión mayor quedan anotados.
- **CA-2:** `vercel.json` añade `Strict-Transport-Security: max-age=63072000; includeSubDomains` y `X-Frame-Options: DENY` a todas las rutas, sin tocar la CSP actual.
- **CA-3:** `specs/170-seguridad-antes-de-lanzar/auditoria.md` repasa los 20 puntos uno por uno: estado actual en IXN (con archivo donde se comprueba), y si no aplica hoy, qué hay que hacer cuando exista servidor.
- **CA-4:** `npm run gate` en verde.
