# Spec 054: Pulido visual (espaciado, estados vacíos y de carga, contraste)

> Redactada por Claude Code el 2026-11-28 (ronda 3, punto 6). Base: auditoría de `subagente-ui` sobre las capturas `specs/037-rediseno-ui/capturas/fase1`–`fase14`. Todos los arreglos son «por valor»: no cambian el diseño ni añaden dependencias.

## 1. Problema
Tras el rediseño quedan detalles que se notan al usar la app:
- Al abrir, sale el estado vacío y métricas en 0 antes de que carguen los datos.
- En Nutrición los botones se reordenan cuando se sabe si hay clave.
- En Inicio la tarjeta «Esta semana» aparece de golpe.
- Los botones de fecha del onboarding miden unos 20 dp de ancho.
- Algunos estados vacíos no dicen qué hacer.
- Varios contrastes no llegan a AA: el texto «1s» al borrar, el badge «Nada» y los deshabilitados.
- Hay huecos y chips incoherentes, y textos que se cortan a 130 %.

## 2. Requerimientos Funcionales
- **RF-1 (Carga sin destellos).** Las pantallas no pintan el estado vacío ni cuentan 0 mientras no hayan cargado los datos.
  - App.js expone una bandera `datosCargados`, igual que `datosEstudioCargados`, a Entrenos, Nutrición, Físico e Inicio.
  - Mientras sea `false`, las listas no muestran el estado vacío.
  - La tarjeta «Esta semana» reserva su altura en vez de devolver `null`.
  - En Nutrición, el bloque de acciones (Manual, Foto y Galería) no se pinta mientras `tieneClave === null`.
- **RF-2 (Estados vacíos con instrucción).**
  - Entrenos, hoy: «Aún no hay ejercicios hoy. Pulsa «Empezar ejercicio» para registrar el primero.».
  - Nutrición, hoy: el mismo patrón con la acción principal visible.
  - Físico y Estudio: el mismo patrón con su acción de alta.
  - Días pasados: se mantiene «Sin entrenos este día.» o «Sin comidas este día.», añadiendo la acción «Añadir…».
- **RF-3 (Contraste AA).**
  - Texto de la cápsula de borrar («1s») en `textPrimary`, en Entrenos y en Nutrición.
  - Badge de comprensión «Nada»: `#7A7A7A` pasa a `#898989`. El test de contraste exige 4,5:1 para esa escala.
  - `accentDisabled`: `#262626` pasa a `#222222`.
  - Los botones deshabilitados con `opacity: 0.4` de Físico y del formulario de Nutrición usan el estilo deshabilitado de `Boton`.
- **RF-4 (Áreas táctiles).** Los botones +/– de fecha del onboarding miden al menos 44 dp de ancho (`touchTarget.minSize`) y usan `radii.md`.
- **RF-5 (Espaciado y coherencia).**
  - Hueco antes del mes en Inicio: `spacing.lg` pasa a `spacing.sm`.
  - Cabecera de «Esta semana»: «Cambiar meta» con `minHeight` 20 y `hitSlop` 12.
  - Hueco entre tarjetas de Físico: `spacing.md` pasa a `layout.cardGap`.
  - Los chips de «Evolución del peso» con el aspecto de `base/Chip`.
  - El botón de volver de `EncabezadoPantalla` se alinea con el título.
  - Lote de valores fuera de la escala de 4 pt:
    - `Chip`: 14 pasa a 12, y 6 a 8.
    - `TarjetaMotivacion`: 6 pasa a 4.
    - Tarjeta de ejercicio: 6 pasa a 8.
    - `bottomBarClearance + 30` pasa a `+ spacing.xl`.
- **RF-6 (130 %).**
  - En la tarjeta de ejercicio, «Ver progreso», «Editar» y la cápsula de borrar caben en una fila. La escala de letra de esos textos se limita a `escalaTexto.compacta`.
  - En Configuración, el nombre del perfil se puede leer: dos líneas, o el badge en su propia línea.

## 3. Fuera de alcance
- Los aproximadamente 240 valores fuera de escala de Configuración, onboarding y `cambioFisico/estilosParte2`. Van en otra spec.
- El engranaje flotante de las capturas: es la herramienta de Expo Go, no la app.

## 4. Criterios de Aceptación
- **CA-1:** Test: con el almacenamiento sin resolver, Entrenos y Nutrición no muestran su texto de estado vacío; al resolverse, sí.
- **CA-2:** Test: Nutrición no pinta las acciones de alta mientras `tieneClave` es `null`.
- **CA-3:** Tests de contraste:
  - la escala de comprensión cumple 4,5:1 sobre su fondo;
  - `textMuted` sobre `accentDisabled` cumple 4,5:1.
- **CA-4:** Test: el botón +/– del onboarding tiene `minWidth` ≥ 44.
- **CA-5:** Los snapshots de caracterización se regeneran a propósito y se revisa el diff: solo cambian valores de estilo y textos de vacío.
- **CA-6:** `npm run gate` en verde.
- **CA-7:** Emulador a 100 % y a 130 %. Pantallas:
  - Inicio, Entrenos, Nutrición, Físico, Estudio y Configuración.
  - Paso de nacimiento del onboarding, abierto desde Configuración y sin guardar.

  Capturas en `specs/037-rediseno-ui/capturas/fase16/`.
