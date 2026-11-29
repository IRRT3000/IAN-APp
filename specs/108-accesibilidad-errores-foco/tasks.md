# Tareas de la Spec 108: accesibilidad I

Estado: plan APROBADO el 2026-11-29 (re-revisión: PLAN_APROBADO). Revisión: CAMBIOS_REQUERIDOS (4 bloqueantes), incorporados en «Ajustes tras la revisión» de plan.md (manda). Se implementa después de la 107. D1 y D2 son de ian.

Implementado el 2026-11-29 (pendiente de la revisión de código).

- [x] 1. `AvisoError` y su uso en todos los errores de `anunciarError`, con la lista de sitios.
- [x] 2. Catálogo vacío en una región `polite`.
- [x] 3. Cardio: el foco va al primer campo con error.
- [x] 4. `enlazarTitulo` y `aria-labelledby` en `ModalAccesible`; títulos con rol de encabezado en el catálogo, la sesión en vivo y «Nueva sesión».
- [x] 5. Foco de respaldo en `gestorModales` y los casos de RF-5: guardar un ejercicio, «Entrar a IXN», «Ver año», Deshacer y el cronómetro.
- [x] 6. Los nombres accesibles empiezan por el texto visible.
- [x] 7. Tests, `npm run gate`, comprobación en Chromium y video.
- [x] 8. La lista de comprobación de TalkBack para ian (D2).

## Sitios con `anunciarError` (RF-1)
Se revisa el componente que muestra el error, no el hook.

| Sitio | Cómo se ve el error | Acción |
|---|---|---|
| `LiveModeModal` (series, máximo de series) | bloque general | `AvisoError` con `key` por intento |
| `LiveModeModal` («No se pudo guardar el ejercicio») | `mostrarAlerta` de `EntrenamientosView` | ninguna |
| `OnboardingBienvenidaModal` (`useAccionesOnboarding`: `fallar` y el error de guardar) | bloque general | `AvisoError` con `key` por intento |
| `useAccionesMetas` («No se pudo guardar la meta semanal») | no hay nada visible: el alta sigue | ninguna (dudoso, ver abajo) |
| `entrenamientos/ModalCardio` | texto por campo | `TextoErrorCampo` (también el de actividad, que antes no se veía) y foco al primer campo |
| `SesionEstudioModal` (minutos tecleados y guardar) | texto por campo | `TextoErrorCampo` en materia, tema, comprensión, minutos y apuntes; al guardar con errores ahora también llama a `anunciarError` (en nativo no se anunciaba nada) |
| `ModalAnalisisComida:261` | ya tenía `accessibilityRole="alert"` | ninguna |
| `ModalComidaManual:312` | ya tenía `accessibilityRole="alert"` | ninguna |
| `nutricion/EscanerCodigo:186` | ya tenía `accessibilityRole="alert"` | ninguna |
| `cambioFisico/ModalPesoObjetivo:89` y `ModalAnotarPeso:105` | ya tenían `accessibilityRole="alert"` | ninguna |
| `ModalMetaNutricion` | `mostrarAlerta` | ninguna |
| `entrenamientos/EditorRutina` | `mostrarAlerta` (y errores por campo con `aria-describedby`) | ninguna |
| `entrenamientos/ModalCompartirEntreno` | `mostrarAlerta` | ninguna |
| `inicio/TarjetaCheckin` | `mostrarAlerta` | ninguna |
| `useSumarVaso` (Inicio y hoja de registro) | `mostrarAlerta` | ninguna |

## Nombres accesibles corregidos (RF-6)
- Nutrición: «Foto de la comida: escanear con la cámara», «Galería: elegir foto de comida», «Manual: registrar comida a mano, sin foto», «Añadir comida a mano al …» y «Copiar comidas de ayer: 2 comidas a este día».
- Agua: «+ 250 ml: añadir un vaso de agua», «− 250 ml: quitar un vaso de agua» (Nutrición), «250 ml: sumar un vaso de agua» (hoja de registro), «+ 250 ml: sumar un vaso de agua» (Siguiente acción y Consejo del día).
- Entrenos: «Empezar ejercicio» (antes «Iniciar nuevo ejercicio»), «Rutinas: abrir la lista»; en el editor de rutinas lleno, «Máximo 12 ejercicios: no se pueden añadir más».
- Inicio: «Ver año completo».
- Físico: «Cámara: tomar foto», «Galería: elegir fotos, hasta 10», «Meta: 76 kg, cambiar la meta de peso».
- Estudio: «Nueva sesión de estudio» (y «… el <fecha>»), «Cronómetro de estudio: iniciar».

## Comprobación en Chromium (2026-11-29, 390 px)
- Error de una serie: `getByRole('alert')` = «Serie 1: faltan las repeticiones.». Alta: «Elige tu sexo…». Estudio: dos alertas por campo. Cardio: alerta `assertive` con el error de minutos, y se repite en el segundo intento.
- `aria-labelledby` con texto en el catálogo, la sesión en vivo, «Nueva Sesión de Estudio», Configuración, «Registrar cardio» y `DialogoApp` («Descartar cambios»), con el foco inicial en ese título.
- Catálogo vacío: «No se encontraron ejercicios.» dentro de `role="status"` `aria-live="polite"`.
- RF-5: «Entrar a IXN» → título «Inicio»; guardar un ejercicio → su tarjeta (`entreno-<id>`); «Ver año» → «Tu año»; borrar → «Entrenos»; «Deshacer» → «Entrenos»; iniciar el cronómetro → «Pausar cronómetro» (al volver con uno que ya corría no se mueve); cardio con minutos vacíos → campo de minutos.
- Video (15 s, foco por cardio con error y el catálogo): `/tmp/claude-0/impl108/video/`.

## Pasada con TalkBack para ian (D2)
En un teléfono Android real, con TalkBack activado y la app recién abierta:
- [ ] Entrenos → «Empezar ejercicio» → elige uno: TalkBack lee el nombre del ejercicio al abrirse la sesión.
- [ ] Escribe solo el peso de la serie 1 y pulsa «Terminar y guardar»: se oye «Serie 1: faltan las repeticiones» una sola vez. Púlsalo otra vez: se vuelve a oír.
- [ ] Completa las repeticiones y guarda: se oye el aviso de guardado y el foco no se pierde.
- [ ] Borra ese ejercicio: se oye «Ejercicio borrado. Deshacer disponible»; pulsa «Deshacer»: se oye «Recuperado».
- [ ] «Registrar cardio» → «Guardar» sin minutos: se oye el error de minutos una sola vez y el foco queda en el campo de minutos.
- [ ] Estudio → «Nueva sesión» → «Guardar sesión»: se oyen los errores una sola vez (no repetidos).
- [ ] En el alta, «Continuar» sin elegir sexo: se oye el error una sola vez.
- [ ] Catálogo: busca algo que no exista: se oye «No se encontraron ejercicios».
- [ ] Nutrición: los botones se leen «Foto de la comida: escanear con la cámara» y «Manual: registrar comida a mano, sin foto»; el agua, «+ 250 ml: añadir un vaso de agua».
- [ ] Al abrir Configuración o un diálogo de «Descartar cambios», TalkBack lee primero su título.
