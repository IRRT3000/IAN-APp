# Plan — Spec 170

1. `npm audit fix --omit=dev` (sin `--force`). Solo cambia `package-lock.json` (versiones compatibles): cross-spawn 7.0.6→7.1.2, terser 5.51.2→5.51.4, ws 7.5.13→7.5.14, todos de herramientas de build. No se toca `package.json` ni dependencias nativas, por eso no hace falta `npx expo install`. (CA-1)
2. `vercel.json`: en el bloque de `/(.*)` añadir dos cabeceras: HSTS de 2 años con subdominios y `X-Frame-Options: DENY` (refuerza `frame-ancestors 'none'` para navegadores viejos). (CA-2)
3. Escribir `auditoria.md` con una tabla de los 20 puntos. Comprobaciones hechas: secretos en git (`.gitignore`, historial) y en el bundle (`scripts/escaneoSecretos.js` en `bundle:check`), clave de Gemini guardada aparte (Spec 017, `__tests__/apiKeyStorage.test.js`), HTML del informe escapado (`src/utils/htmlInforme.js`), CSV sin fórmulas inyectadas (`src/utils/csvMes.js`), respaldo validado al restaurar (`src/services/respaldo.js`), CSP y cabeceras (`vercel.json`). (CA-3)
4. `npm run gate`. (CA-4)

Riesgo: bajo. Sin cambios de código de la app.
