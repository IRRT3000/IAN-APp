# Spec 166 — Estados vacíos con carácter

Origen: auditoría anti «AI slop» (regla 7 del reel). Aprobada por Ian.

## Problema
Los 9 estados vacíos usan el mismo molde: ícono gris en un círculo grande, frase gris centrada. Es el vacío genérico de cualquier plantilla. Y los 6 anillos de Inicio en cero son círculos grises gruesos idénticos: la pantalla se ve apagada justo el primer día.

## Criterios de aceptación
- **CA-1:** `base/EstadoVacio` cambia de molde: alineado a la izquierda dentro de un bloque con borde punteado de 1 px `borderDefault` y radio `lg`; ícono de 20 px a la izquierda de la frase (sin círculo); frase en `textSecondary`. Debajo, una vista previa estática opcional (`vistaPrevia`: número de filas fantasma, 0 a 3) que dibuja filas con la forma del dato real (barra gruesa + barra fina, color `surfaceElevated`, sin brillo animado). El botón opcional sigue igual.
- **CA-2:** Uso de la vista previa: Entrenos vacío (2 filas), Nutrición sin comidas (2), Estudio sin sesiones (2). Físico y Rutinas sin vista previa.
- **CA-3:** `AnilloProgreso` con `valor` 0 (o sin dato): la pista se dibuja punteada (`strokeDasharray` 2 6, color `borderControl`) en lugar de sólida. Con cualquier valor > 0 vuelve a la pista sólida actual. El salvia sigue reservado a «meta cumplida» (por eso el punteado es neutro, no salvia como decía la propuesta).
- **CA-4:** Accesibilidad: la vista previa va oculta al lector (`aria-hidden` y equivalentes nativos); la frase sigue siendo el texto leído. El punteado no cambia el nombre accesible del anillo.
- **CA-5:** Tests de `EstadoVacio` (con y sin vista previa) y del anillo en 0 y en > 0; snapshots regenerados; suite en verde.
