# CA-3 · Inicio

Línea base de la app web real previa a conectar los nuevos tokens de la spec 326. Cada PNG mide 390 × 844 o 390 × 920, en píxeles CSS y con escala 1.

| Tema | 390 × 844 | 390 × 920 |
| --- | --- | --- |
| Claro | [App](inicio-claro-390x844-app.png) · [Maqueta](inicio-claro-390x844-maqueta.png) | [App](inicio-claro-390x920-app.png) · [Maqueta](inicio-claro-390x920-maqueta.png) |
| Oscuro | [App](inicio-oscuro-390x844-app.png) · [Maqueta](inicio-oscuro-390x844-maqueta.png) | [App](inicio-oscuro-390x920-app.png) · [Maqueta](inicio-oscuro-390x920-maqueta.png) |

El perfil ficticio de Lucía se carga en el almacenamiento local de un contexto aislado de Chrome. La fecha corresponde al martes 15 de diciembre de 2026 en Ciudad de México. Los datos del día coinciden con los de la maqueta. El perfil registra 1 240 de 2 080 kcal, 35 de 60 min de estudio, 6 h de sueño, 2 de 2 L de agua, sin entreno ni ánimo. La actividad previa es ficticia y aproxima el patrón del calendario. Las capturas de la maqueta aíslan el marco del teléfono y lo ajustan al viewport con la tipografía local equivalente.

## Diferencias pendientes

- Fondo y tarjetas. La app pinta un fondo plano y muestra los anillos directamente sobre él. La maqueta aplica resplandor salvia y agrupa los anillos y el mes en tarjetas.
- Color y orden. La app usa trazos neutros y salvia para el agua cumplida. Coloca Agua arriba a la derecha y Ánimo en el centro de la fila inferior. La maqueta usa el color de cada área, intercambia el orden de esas áreas y coloca el check de Agua en el borde del aro.
- Acciones y calendario. La app presenta «Empezar en casa» y «Resumen del día» en una guía, seguidos de «Hoy te falta» y «Constancia». La maqueta alinea «Resumen del día» y «Empezar ejercicio» en una fila y muestra el mes completo. También cambia el color de «Registrar» y el fondo de las pestañas.
- Desplazamiento a 390 × 844. En la app se verificó con la rueda y hasta el final del contenido, de 0 a 953 px en ambos temas. «Registrar» conservó su posición a 700 px y todas las pestañas quedaron visibles. El marco estático de la maqueta recorta las etiquetas de navegación a esa altura. A 920 px se ven completas.

## Reproducción

Desde la raíz del checkout, arrancar Metro en una terminal de PowerShell si el puerto 8326 está libre.

```powershell
$env:CI = '1'
$env:EXPO_OFFLINE = '1'
$env:BROWSER = 'none'
$env:EXPO_NO_TELEMETRY = '1'
node .\node_modules\expo\bin\cli start --web --localhost --port 8326
```

Ejecutar el script en otra terminal con el servidor en `http://localhost:8326`.

```powershell
node "$env:TEMP\ixn326-capturas.cjs" inicio --reemplazar
```

El script usa Playwright de `$env:LOCALAPPDATA\npm-cache\_npx\9833c18b2d85bc59\node_modules` y Chrome de `$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe`. El argumento `--reemplazar` autoriza regenerar los PNG existentes. `IXN_URL` cambia el origen e `IXN_CAPTURAS` cambia el directorio de salida.

Para las siguientes etapas admite `inicio`, `entrenos`, `nutricion`, `fisico`, `estudio` o `todas`. Físico y Estudio generan capturas de la app y se comparan con la [paleta](../maqueta/paleta.html) y el patrón de [Entrenos claro](../maqueta/entrenos-claro.html) y [Entrenos oscuro](../maqueta/entrenos-oscuro.html). En esta fase se ejecutó únicamente Inicio.

