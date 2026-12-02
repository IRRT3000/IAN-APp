# Auditoría de seguridad — 20 puntos antes de lanzar (2 dic 2026)

IXN hoy: app local-first, sin servidor propio. Los datos viven en el teléfono (AsyncStorage). La IA llama directo a Gemini con la clave que pone el usuario. La web está en Vercel.
Cuando llegue el login con Google y la IA pagada por Ian habrá servidor, y los puntos marcados «Con servidor» pasan a ser obligatorios antes de publicar.

| # | Punto | Estado hoy | Dónde se comprueba / qué falta |
|---|---|---|---|
| 1 | Ocultar API keys | Cumple | Ninguna clave en el código; la del usuario se guarda aparte (Spec 017, `__tests__/apiKeyStorage.test.js`). **Con servidor:** la clave de Ian NUNCA en la app; la IA pasa por un proxy propio. |
| 2 | Eliminar secretos de Git | Cumple | `.gitignore` excluye `.env`, `.env.*` y `.env*.local`; ninguna clave en el historial (`git log -S AIza` vacío). Además `scripts/escaneoSecretos.js` revisa el bundle exportado en cada `bundle:check`. |
| 3 | Key pública para DB | No aplica | Sin base de datos remota. **Con servidor:** en la app solo la clave pública (anon/publishable). |
| 4 | Row-Level Security | No aplica | **Con servidor:** RLS en todas las tablas, cada fila ligada al `user_id` del login. |
| 5 | Encriptar datos sensibles | Parcial | Datos locales sin cifrar (como cualquier app sin servidor). **Con servidor:** cifrado en tránsito (HTTPS) y en reposo del proveedor; fotos de físico en almacenamiento privado. |
| 6 | Forzar la autenticación | No aplica | **Con servidor:** cada llamada al proxy de IA exige token de Google válido. |
| 7 | Restringir el acceso a registros | No aplica | **Con servidor:** igual que el 4. |
| 8 | Bloquear manipulación de campos | No aplica | **Con servidor:** el usuario no puede cambiar su plan (gratis/premium) ni sus contadores; los cambia solo el servidor. |
| 9 | Proteger cookies de sesión | No aplica | **Con servidor:** tokens en almacenamiento seguro del teléfono (`expo-secure-store`), no en AsyncStorage. |
| 10 | Hashear contraseñas | No aplica | Login solo con Google: no se guardan contraseñas. |
| 11 | Rate limiting | No aplica | **Con servidor:** límite por usuario en el proxy de IA (12 análisis, 12 comidas, 4 resúmenes al mes en gratis). Es lo que protege el dinero de Ian. |
| 12 | Protección contra bots | No aplica | **Con servidor:** Play Integrity / App Check en el proxy. |
| 13 | Parametrizar queries | No aplica | Sin SQL. **Con servidor:** usar el cliente del proveedor, nunca SQL armado con texto. |
| 14 | Validar inputs | Cumple | Topes y validación de números (Specs 092, 106, 138); respaldo validado al restaurar (`src/services/respaldo.js`); respuestas de Gemini con esquema JSON. |
| 15 | Sanitizar contenido | Cumple | HTML del informe escapado (`src/utils/htmlInforme.js`); CSV sin fórmulas inyectadas (`src/utils/csvMes.js`); React Native no interpreta HTML. |
| 16 | Restringir archivos | Cumple | Solo se importan respaldos JSON validados; fotos por el selector del sistema. |
| 17 | Devolver datos necesarios | Cumple | A Gemini se manda solo el resumen que pide cada función. **Con servidor:** las respuestas del proxy sin datos de otros usuarios. |
| 18 | Security headers | Cumple | `vercel.json`: CSP, nosniff, Referrer-Policy, Permissions-Policy, y desde esta spec HSTS y X-Frame-Options. Ojo: `includeSubDomains` obliga a HTTPS en todos los subdominios si un día se usa un dominio propio. |
| 19 | Forzar HTTPS | Cumple | Vercel solo sirve HTTPS; HSTS lo fija en el navegador. Gemini y Open Food Facts por HTTPS. |
| 20 | Escanear dependencias | Cumple (con nota) | `npm audit --omit=dev`: se arreglaron la crítica (cross-spawn) y la alta (ws). Quedan 3 moderadas dentro de Expo (`@expo/fingerprint` → `minimatch`); `npm audit fix --force` propone bajar a Expo 52, así que se esperan a que Expo publique la corrección (se revisan en la próxima actualización de SDK). |

## Antes de publicar con servidor (lista corta)
1. Proxy de IA con la clave de Ian guardada solo en el servidor.
2. Login con Google obligatorio en el proxy y límite de uso por usuario.
3. RLS en todas las tablas y plan/contadores escritos solo por el servidor.
4. Tokens en `expo-secure-store`.
5. Play Integrity o App Check.
6. Repetir esta auditoría (o la skill `cloudflare/security-audit-skill`) sobre el código del servidor.
