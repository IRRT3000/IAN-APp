# Spec 086 (bug): El respaldo se borra antes de que otra app lo lea en Android

> Redactada por Claude Code el 2026-11-28 a raíz de la revisión de la Spec 085 (INC-020).

## 1. Problema
`exportarRespaldo` (`services/respaldo.js`) escribe el JSON en la caché, llama a `Sharing.shareAsync` y lo borra en el `finally`. En Android, `shareAsync` resuelve cuando el usuario vuelve a IXN, pero apps como Drive suben el archivo en segundo plano después, leyendo el mismo `content://`. Si ya se borró, la subida falla y IXN no se entera. El borrado inmediato se hizo a propósito porque el archivo lleva todos los datos.

## 2. Requerimientos
- **RF-1.** Tras compartir con éxito, el archivo se queda en la caché privada de la app (no accesible para otras apps sin el permiso que da la hoja de compartir).
- **RF-2.** `limpiarRespaldosTemporales()` borra de `Paths.cache` todo archivo `respaldo-fitness-*.json`. Se llama al empezar cada exportación (antes de escribir el nuevo). Así nunca queda más de un respaldo en la caché. (Tras la revisión de código se quitó la limpieza al abrir la sección: volver a Configuración mientras Drive sube en segundo plano reabría el fallo. El resto lo limpia el sistema.)
- **RF-3.** Si la escritura o `shareAsync` fallan, el archivo se borra en el `catch` (nadie lo va a leer) y el error se relanza como hoy.
- **RF-4.** En la web nada cambia.

## 3. Criterios de Aceptación
- **CA-1:** Test: tras exportar, el archivo compartido sigue en la caché; en la siguiente exportación, el anterior se borra y solo queda el nuevo.
- **CA-2:** Test: si `shareAsync` lanza, el archivo no queda en la caché y el error llega al llamador.
- **CA-3:** Test: `limpiarRespaldosTemporales` borra solo `respaldo-fitness-*.json` (no las capturas de la Spec 085 ni otros archivos) y no lanza si la caché no se puede listar.
- **CA-4:** `npm run gate` en verde.
