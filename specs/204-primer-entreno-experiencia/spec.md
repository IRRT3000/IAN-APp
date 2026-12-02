# Spec 204: quien ya entrena no ve «¿Tu primer entreno?»
Origen: rondas 5 y 7 (Lucía y Tomás, ya iban al gym). Recupera la idea de la 193 sin quitar «Empezar en casa» (Spec 176) a los principiantes.
## Criterios
- CA-1: con el alta completa (`onboardingCompletado`) y `fechaInicioEntreno` 90 días o más antes de hoy, sin ningún entreno guardado, la Siguiente acción es «Anota tu próximo entreno y verás tu progreso aquí.» con el botón «Registrar entreno» (icono `activity`), que abre Entrenos. Id `primer-registro`.
- CA-2: sin alta completa, sin fecha o con fecha de menos de 90 días, sigue la 176 tal cual.
- CA-3: en Entrenos vacío de hoy, el botón «Ver planes en casa» (Spec 179) solo sale si la persona no entrena desde hace 90 días o más.
