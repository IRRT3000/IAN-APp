# Spec 245: en pantallas bajas la cabecera se desplaza con la lista

Decisión de Ian: en Nutrición y Entrenos, con la pantalla baja la cabecera (título y semana) sube con el contenido. En el resto se queda fija.

## Criterios
- CA-1: `esPantallaBaja(alto, escala)` es true si el alto es menor de 700 o la escala de texto es 1,3 o más. Usa las mismas constantes que Live Mode.
- CA-2: con pantalla baja, `EncabezadoPantalla` y `SelectorSemanal` van dentro del `ListHeaderComponent` de la lista (testID `lista-nutricion` / `lista-entrenos`). Si no, van fuera, como ahora.
- CA-3: el resto de la cabecera de la lista no cambia.
