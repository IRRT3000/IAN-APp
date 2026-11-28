# Plan — Spec 086
1. `services/respaldo.js`: exportar `limpiarRespaldosTemporales()` con `new Directory(Paths.cache).list()` en `try`, filtrando `File` cuyo `name` empiece por `respaldo-fitness-` y termine en `.json`; cada `delete()` en su propio `try`. No hace nada en web.
2. `exportarRespaldo` (nativo): llamar a `limpiarRespaldosTemporales()` antes de `new File(...)`; cambiar el `try/finally` por `try/catch` que borra el archivo y relanza. Actualizar el comentario.
3. `SeccionRespaldo`: `useEffect` al montar que llama a `limpiarRespaldosTemporales()` (es síncrono y no lanza). Como solo se monta al abrir Configuración, no compite con una exportación de esta misma pantalla en curso (la exportación ocurre después de montar).
4. Tests en `__tests__/respaldo.test.js`: cambiar la aserción `no queda en la caché` del test de 3 MB por la nueva regla y añadir CA-1 a CA-3 con el mock de `expo-file-system` existente (añadir `delete` que pueda lanzar para CA-3 si hace falta).
5. `npm run gate`, `tasks.md`, revisión de código, `MEMORY.md` y cerrar INC-020 en `TROUBLESHOOTING.md`.

## Cambios tras la revisión
- Contador de módulo `exportacionesEnCurso` en `respaldo.js`: `exportarRespaldo` lo sube y baja en `try/finally` (después de su propia limpieza inicial) y `limpiarRespaldosTemporales` no hace nada mientras sea mayor que 0. Test incluido.
- Dos exportaciones el mismo día reescriben la misma ruta: caso raro, se acepta y se documenta (el nombre no cambia para no tocar la web).
- Filtro con `instanceof File`; `exists` antes de `delete`, cada uno en su `try`.
- Tests: la aserción del test de 3 MB pasa a `toBe(true)`; CA-2 con `mockRejectedValueOnce`; CA-3 con `jest.spyOn(Directory.prototype, 'list')` y archivos `respaldo-fitness-x.txt` y `captura.png` que no se tocan.
