# Spec 052: Copiar las comidas del día anterior

> Redactada por Claude Code el 2026-11-28 (ronda 3). Completa la idea 5 de `specs/037-rediseno-ui/investigacion.md` (la Spec 041 hizo «Recientes»). Depende de la Spec 051 (registrar en días pasados).

## 1. Problema
Mucha gente repite el desayuno o la comida de ayer. Hoy hay que añadir cada plato a mano o desde «Recientes» uno por uno.

## 2. Requerimientos Funcionales
- **RF-1 (Lógica pura).** `comidasDelDiaAnterior(comidas, fecha)` en `utils/comidasRecientes.js`: devuelve las comidas del día anterior a `fecha` (aritmética local), en el orden en que se registraron, con `nombre`, `tipo`, `calorias` y macros; ignora las que no tienen nombre o calorías válidas.
- **RF-2 (Acción).** En Nutrición, en el día elegido (hoy o un día de la tira, gracias a la Spec 051), si el día anterior tiene comidas y el día elegido todavía no tiene ninguna, aparece bajo «Recientes» un `Boton` secundario «Copiar comidas de ayer (N)» (o «del {día}» si el día elegido no es hoy), icono `copy`.
- **RF-3 (Confirmación y guardado).** Al tocarlo se pide confirmación: «¿Copiar N comidas (T kcal) de {día anterior} a {día elegido}?» con «Cancelar» y «Copiar». Al aceptar se guardan todas de una vez (una sola escritura) con la fecha del día elegido, su tipo original, sus kcal y macros, sin foto ni detalles de la IA. Háptico de éxito, sonido y anuncio «N comidas copiadas». Si falla, `mostrarAlerta` y no se guarda ninguna.
- **RF-4 (Almacenamiento).** Nueva `guardarVariasComidas(lista)` en `storage.js` con la misma normalización que `guardarComida` (se extrae a un helper compartido) y una sola escritura.

## 3. Criterios de Aceptación
- **CA-1:** Tests de `comidasDelDiaAnterior`: día anterior con cambio de mes, orden, filtros, lista vacía.
- **CA-2:** Test de `guardarVariasComidas`: guarda N comidas con ids distintos en una sola escritura y normaliza igual que `guardarComida`; si falla la escritura lanza y no deja nada a medias.
- **CA-3:** Test de UI: con comidas ayer y ninguna hoy aparece «Copiar comidas de ayer (2)»; al confirmar se guardan 2 comidas de hoy con sus tipos; con comidas hoy el botón no aparece; cancelar no guarda.
- **CA-4:** `npm run gate` en verde.
- **CA-5:** Emulador: con una comida de prueba en un día y el siguiente vacío, copiar, comprobar y borrar todo lo de prueba. Capturas en `specs/037-rediseno-ui/capturas/fase14/`.
