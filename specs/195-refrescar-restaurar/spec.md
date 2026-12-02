# Spec 195: al restaurar, la pantalla muestra los datos restaurados

Origen: ronda 5 (Lucía, bug B2). Tras «Respaldo restaurado», Inicio seguía mostrando 1,25 L de agua cuando el respaldo tenía 1 L, hasta recargar.

## Criterios
- CA-1: al terminar la restauración, App remonta la vista activa (sube `versionDatos`, como hace «Borrar todo») y vuelve a leer el cronómetro de estudio. Inicio muestra el agua del archivo sin recargar.
- CA-2: lo demás que ya hacía la restauración no cambia: `versionConstancia` y `sincronizarDatos`.
