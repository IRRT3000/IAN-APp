# Spec 252: modo claro opcional

## Por qué
Ian decidió (2026-12-02) que la app tenga un modo claro opcional en Ajustes, y que por defecto siga al sistema del teléfono o del navegador. Hoy IXN solo es oscura («Grafito y salvia»).

## Qué cambia
- Hay una paleta clara con los mismos nombres de token que la oscura: «Grafito y salvia claro» (fondo hueso, tarjetas blancas, texto grafito, salvia más oscura).
- En Configuración, sección Pantalla, aparece «Tema» con tres opciones: «Como el sistema» (por defecto), «Oscuro» y «Claro».
- Al elegir una opción se guarda y la app se vuelve a abrir sola con el tema nuevo.
- La barra de estado, el fondo de la web y el resto de pantallas siguen el tema activo, sin colores sueltos.

## Criterios de aceptación
- CA-1: la paleta clara tiene exactamente las mismas claves que la oscura (también las anidadas), y todos los textos cumplen 4,5:1 sobre canvas, surface y surfaceElevated; borderControl cumple 3:1.
- CA-2: sin preferencia guardada, el tema es claro si el sistema dice `light` y oscuro en cualquier otro caso.
- CA-3: «Oscuro» y «Claro» ganan al sistema.
- CA-4: el tema se aplica antes de cargar la app, así todas las pantallas lo usan (también los alias de `typography`).
- CA-5: la sección Pantalla muestra «Tema» como grupo de radio con las tres opciones; elegir una la guarda en las preferencias (que viajan en el respaldo) y vuelve a abrir la app.
- CA-6: la barra de estado es oscura en tema claro y clara en tema oscuro; en la web el fondo del documento es el canvas del tema.
- CA-7: `app.json` deja que el sistema informe su esquema (`userInterfaceStyle: automatic`).
- CA-8: los tests existentes siguen en verde con el tema oscuro por defecto.
