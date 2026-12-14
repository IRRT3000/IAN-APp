# Verificación

Revisar el plan, implementar CA-1 y CA-2, ejecutar pruebas dirigidas y contrastar CA-3 en la revisión del código.

## API de tokens para las siguientes etapas

`TOKENS.colors.maqueta` expone la paleta del tema activo. Leerla desde `TOKENS.colors` después de `aplicarTema`.

- `areas[area].acento`, `areas[area].pico` y `areas[area].iconoAnillo` usan las claves `inicio`, `entrenos`, `nutricion`, `agua`, `estudio`, `animo`, `sueno` y `fisico`. Las vistas de esta etapa son Inicio, Entrenos, Nutrición, Estudio y Físico. Agua, Ánimo y Sueño aportan sus tonos a los datos mostrados en ellas.
- `fondo`, `tarjeta`, `tinta`, `tintaSecundaria`, `tintaSobreAcento`, `botonSecundario`, `barraPestanas` y `pista` proporcionan los neutros del CSS. Para pestañas y acciones principales se combina el `acento` del área con estas superficies.
- `mapa.niveles` va de 0 a 4. Usar `fondoCelda` y `tintaCelda` al pintar las celdas y `fondoCelda` en las muestras de la leyenda. Estos valores ya incorporan la desaturación del CSS. `fondo` conserva el color original y `mapa.contorno` corresponde al día seleccionado.
- `macros` contiene `proteina`, `carbohidratos` y `grasa`. Para calorías y agua se usa el `acento` de `nutricion` y `agua`. `anillos` contiene los colores de las pistas normal y vacía. El icono usa `iconoAnillo` en curso y `acento` con la meta cumplida.
- `TOKENS.maqueta` reúne las medidas compartidas en `resplandor`, `pantalla`, `tarjeta`, `botones`, `pestanas`, `anillos`, `mapa`, `semana`, `rango`, `barras`, `halo`, `vacio` y `tipografia`. El centro X del resplandor está expresado como fracción del ancho.

## Resultados

- [x] CA-1. Comparados los seis HTML individuales, el índice, la paleta y `decision-color.md`. Los dos temas exponen los ocho acentos y picos, las superficies y tintas del CSS, los colores del mapa y los macros y las medidas compartidas.
- [x] CA-2. Medido con `src/utils/contraste`. Los mínimos de acento sobre fondo, tarjeta y pico fueron 10,55, 8,03 y 5,67 en oscuro y 6,61, 7,34 y 5,48 en claro. La tinta sobre el botón llegó como mínimo a 8,96 en oscuro y a 7,34 en claro. Las tintas base superaron 5,07 y las barras sobre sus pistas superaron 3,90. En la celda clara de nivel 3, `#637C6B` eleva el contraste del número blanco de 4,49 a 4,54 sin alterar la muestra original `#588165`.
- [x] Pruebas dirigidas. Pasaron 181 de 183 pruebas en la primera ejecución. Se corrigieron los dos redondeos de mezcla sRGB en los iconos oscuros de Estudio y Físico y ambas pruebas pasaron al repetirlas. También pasaron ESLint en los archivos JS editados y `git diff --check`.
- [x] CA-3. Línea base y desplazamiento verificados en ambos temas. Revisión de código aprobada. La app todavía usa su paleta previa en las cinco vistas. Quedan por cotejar la aplicación del resplandor, las tarjetas, el orden y los botones a 390 × 844 y 390 × 920. Físico y Estudio usan Entrenos como referencia del patrón visual.
