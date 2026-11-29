# Spec 094 — Borrar con un toque y «Deshacer»

Origen: pruebas con 7 perfiles (2026-11-29). Borrar exige mantener pulsado 1 s. El aviso «Mantén presionado 1 segundo» no se anuncia, la etiqueta visible «1s» no coincide con el nombre accesible y en la web muchos usuarios no lo descubren (WCAG 2.1.1 y 2.5.3). Decisión de ian: un toque borra y aparece «Borrado · Deshacer» durante 5 s.

## 1. Objetivo
Borrar es rápido y descubrible, y un error tiene arreglo sin preguntar «¿seguro?».

## 2. Requisitos
- **RF-1. Botón:** en Entrenos (tarjeta de ejercicio), Nutrición (comida), Físico (peso y chequeo con fotos) y Estudio (detalle de sesión), el botón de borrar es un toque simple. Lleva icono `trash-2` y el texto visible «Borrar», y su nombre accesible es «Borrar <qué>», por ejemplo «Borrar Press de banca». Desaparecen la mantención de 1 s, su relleno animado, el aviso «Mantén presionado…» y la alerta «¿Estás seguro…?» de Entrenos.
- **RF-2. Aviso:** al borrar sale una cápsula sobre la barra de pestañas, «<Qué> borrado» más el botón «Deshacer» (44 pt mínimo). Se anuncia una vez con `anunciar('<Qué> borrado. Deshacer disponible')`.
  - Dura 5 s. Con lector de pantalla activo dura 15 s. No se cierra mientras el foco o el puntero están en «Deshacer».
  - Un borrado nuevo reemplaza al anterior y confirma el anterior, que ya no se puede deshacer.
- **RF-3. Deshacer:** vuelve a guardar el mismo registro (mismo `id`, fecha y datos) en su posición original de la lista, y avisa con «Recuperado». La vista se actualiza por el camino de siempre (`onEntrenamientosActualizados`, el estado de comidas, etc.).
- **RF-4. Fotos:** las fotos de comidas y chequeos se borran del disco solo cuando el aviso expira sin deshacer. Si la app se cierra antes, quedan huérfanas, y no pasa nada grave.
- **RF-5.** Si el guardado o la restauración fallan, se muestra `mostrarAlerta` como hoy.

## 3. Fuera de alcance
Agua, ánimo y sueño (ya se corrigen con − o tocando otra opción), materias de estudio (siguen con confirmación porque borran sesiones), la clave de Gemini y «borrar todo» (Spec 103).

## 4. Criterios de Aceptación
- **CA-1:** En cada una de las 4 vistas, un toque (`fireEvent.press`) en «Borrar <qué>» quita el registro del almacenamiento y de la lista, y no aparece ninguna alerta.
- **CA-2:** Aparece la cápsula con «Deshacer». Al tocarlo, el registro vuelve con el mismo `id` y en el mismo índice de la lista guardada.
- **CA-3:** Con temporizadores falsos, a los 5 s la cápsula desaparece. Si era una comida con foto, `eliminarFotos` se llama en ese momento y no antes. Si se deshace, no se llama nunca.
- **CA-4:** Con el lector de pantalla activo (`AccessibilityInfo.isScreenReaderEnabled` → true), sigue visible a los 10 s y se va a los 15 s.
- **CA-5:** Dos borrados seguidos: el primero queda definitivo (sus fotos se borran) y «Deshacer» recupera solo el segundo.
- **CA-6:** Ninguna vista contiene ya «Mantén presionado» (test con grep sobre `src/`).
- **CA-7:** `npm run gate` en verde; snapshots que cambien, justificados.
