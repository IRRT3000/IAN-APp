# Spec 277: la constancia usa tu meta de días, y el alta entiende «175.5»

## Por qué
Ronda de testers del 2026-12-02, ronda 3 (`testers/ronda-20261202/hallazgos.json`). Todo cae en la meta semanal de días y en el alta.
- **R3-6 (menor, Andrés y Diego; verificado):** con meta de 5 días de entreno, la tarjeta «Tu semana pasada» dice «Activo 2 de 7 días. Esta semana, prueba con 3 días: un vaso de agua anotado ya cuenta.». El texto es fijo (`constancia.js:491`), cuenta días con cualquier registro (agua incluida) y la tarjeta no recibe la meta de entreno: `MenuBienvenida.jsx:514` solo pasa la meta cuando cuenta estudio.
- **R3-21 (menor, Nico; verificado):** en «Terminar mis metas», al elegir 7 días y pulsar «Continuar», el perfil guarda `diasEntrenoSemana: 7`, pero la meta semanal solo se escribe en el último paso («Guardar metas», `useAccionesMetas.js:206-208`). Si la persona sale antes, Inicio sigue en «0 de 3 días» y da la meta por cumplida con 3. Al volver a entrar, `diasElegidos` empieza en false y, si no toca el número otra vez, la meta tampoco se sincroniza al final.
- **R3-19 (menor, Nico; verificado):** en el paso 4 del alta, escribir «175.5» en la estatura deja «1755»: el campo sin decimales quita el punto (`CampoNumeroAlta.jsx:70`), sale «La estatura va de 120 a 230 cm» y el resumen calcula un IMC de 0,2. Con «175,5 cm» (con unidad) ya se corta bien a 175 (Spec 159).

## Qué cambia
1. **La semana pasada frente a tu meta de entreno.** Cuando la meta semanal cuenta entrenos, la tarjeta añade la línea «Entrenaste 2 de 5 días de tu meta» (o «Meta de entreno cumplida: 5 días con entreno») y, si no se llegó, la sugerencia es «Esta semana, apunta a tus 5 días de entreno.». Con la meta en estudio o en cualquier área, todo sigue como hoy.
2. **La meta semanal se guarda al seguir.** En «Terminar mis metas» y en el alta, al pulsar «Continuar» en el paso de días, si la persona eligió un número y la meta cuenta entrenos, la meta semanal pasa a ese número en ese momento (con 0 días, 1), igual que hace hoy «Guardar metas».
3. **«175.5» es 175,5.** La estatura admite un decimal, como el peso, así el punto o la coma ya no desaparecen al teclear (cortar en el separador no bastaría: tecleando, la cifra siguiente se volvería a pegar). Al guardar se redondea a centímetros, como hoy.

## Criterios de aceptación
- CA-1 (R3-6): `datosSemanaPasada` acepta `metaDiasEntreno` (por defecto null) y devuelve `metaEntreno: { meta, dias: diasEntreno }` si es un número mayor que 0; si no, `metaEntreno: null`.
- CA-2 (R3-6): `lineasSemanaPasada`, con `metaEntreno`, añade tras la línea «Activo …» la línea «Entrenaste D de M días de tu meta» si `D < M`, o «Meta de entreno cumplida: D días con entreno» si `D ≥ M` (con `conNumero` para «día»/«días»). Sin `metaEntreno`, mismas líneas que hoy.
- CA-3 (R3-6): `sugerenciaSemana`, con `metaEntreno` y `dias < meta`, devuelve «Esta semana, apunta a tus M días de entreno.» y nunca «prueba con 3 días»; con la meta cumplida, salta esa regla y sigue con las de kcal. Sin `metaEntreno`, igual que hoy (los tests de la Spec 265 no cambian).
- CA-4 (R3-6): `MenuBienvenida` pasa `metaDiasEntreno: motivacion.cuenta === 'entreno' ? motivacion.meta : null`. Con el perfil de la verificación (meta 5, cuenta entreno, solo agua 2 días la semana pasada), la tarjeta muestra «Entrenaste 0 de 5 días de tu meta» y «Esta semana, apunta a tus 5 días de entreno.».
- CA-5 (R3-21): en `useAccionesOnboarding`, al pulsar «Continuar» en `PASO_DIAS` dentro de `guardaAlSeguir`, tras guardar el perfil, si `diasElegidos` es true, `diasEntrenoSemana` es entero y `cargarMetaCuenta()` da `'entreno'`, se llama a `guardarMetaSemanal(Math.max(1, diasEntrenoSemana))`. Un fallo se anuncia con «No se pudo guardar la meta semanal.» y no detiene el paso. Con otra cuenta, no se toca la meta (Spec 267, CA-6).
- CA-6 (R3-21): flujo del verificador: «Terminar mis metas» → elegir 7 → «Continuar» → cerrar sin «Guardar metas» → Inicio dice «0 de 7 días». «Guardar metas» sigue sincronizando como hoy.
- CA-7 (R3-19): el campo de estatura del alta acepta un decimal (`decimales={1}`, como el peso). Tecleando «1», «7», «5», «.», «5» el campo muestra «175,5», el resumen calcula el IMC con 175,5 cm (con 70 kg, 22,7) y «Continuar» no da error (la validación del paso y la de reanudar el borrador usan la estatura redondeada a centímetros: 119,4 y 230,6 siguen dando «La estatura va de 120 a 230 cm.»; `validarMedidasAlta` no cambia). Un borrador con 175.5 se reanuda después del paso de medidas. Al guardar, el perfil queda con 176 cm (redondeo que ya hace `sanitizarAlturaCm`, `storage.js:131-140`). «175,5 cm» pegado da también 175,5. Las fechas y el peso no cambian.
- CA-8: los tests existentes siguen en verde.

## Fuera de alcance
- Reconciliar perfiles que ya quedaron con días y meta distintos (se arregla al volver a pasar por el paso de días).
- Cambiar el texto «Activo X de 7 días» o la sugerencia cuando la meta cuenta estudio o cualquier área.
- Guardar la estatura con decimales en el perfil.
