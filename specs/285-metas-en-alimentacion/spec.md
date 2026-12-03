# Spec 285: las metas de comida se cambian en Alimentación

## Por qué
Ian (2026-12-03): «cuando definimos una meta de macros lo hacemos desde la configuración y eso no está bien, eso debería ser desde un apartado dentro de la alimentación».
Hoy hay dos caminos y el que se ve es el de Configuración:
- Configuración, bajo «Editar perfil», tiene el botón «Recalcular mis metas» (Spec 069), que abre el asistente «Tus metas».
- En Nutrición solo hay un enlace pequeño «Meta» junto a las calorías (Spec 168), que abre «Meta diaria» (meta automática, propia, agua y «Recalcular con preguntas»). No se lee como un apartado.

## Qué cambia
1. **Apartado «Tus metas» en Nutrición.** Al final de la pantalla, tras la lista de comidas del día, un encabezado de sección «Tus metas» con dos filas de lista (sin tarjeta):
   - «Calorías y macros»: muestra la meta vigente (kcal y gramos de proteína, carbohidratos y grasa), la meta de agua y si es automática o propia. Abre el editor «Meta diaria» de siempre.
   - «Recalcular mis metas»: abre el asistente «Tus metas» (el mismo que abría Configuración). Solo con el perfil completo, como hoy en Configuración.
2. **Configuración ya no tiene «Recalcular mis metas».** «Editar perfil» y «Completar perfil» se quedan como están.
3. Lo demás no cambia: el enlace «Meta» de la tarjeta de calorías sigue como atajo, el editor «Meta diaria» y el asistente son los mismos, y «Terminar mis metas» de Inicio sigue abriendo el asistente.

## Criterios de aceptación
- CA-1: en `NutricionView`, con perfil completo y meta automática, se ve el encabezado «Tus metas» y un botón cuyo nombre accesible empieza por «Calorías y macros». Su texto visible es `<kcal> kcal · P <p> g · C <c> g · G <g> g` y debajo `Agua <litros> · Automática según tu perfil` (con meta propia: `· Propia`). Tocarlo abre el editor «Meta diaria».
- CA-2: sin perfil completo ni meta propia, la fila dice «Aún sin meta» (no repite «Sin meta de calorías» de la tarjeta) y sigue abriendo el editor (que ya sabe mostrarse vacío, Spec 093).
- CA-3: con perfil completo y `onRecalcularMetas`, hay un botón «Recalcular mis metas» en Nutrición que llama a `onRecalcularMetas` una vez. Sin perfil completo, o sin esa función, no aparece.
- CA-4: `PanelConfiguracionLateral` no muestra ningún botón «Recalcular mis metas», aunque reciba `onRecalcularMetas`. «Editar perfil» sigue con perfil completo y «Completar perfil» sin él.
- CA-5: el apartado está igual en hoy y en días pasados (las metas no son de un día).
- CA-6: los tests existentes siguen en verde; el test de Configuración que pulsaba «Recalcular mis metas» (Spec 069) se cambia a propósito para comprobar CA-4 y se anota en `tasks.md`. `npm run gate` en verde.

## Fuera de alcance
- Cambios de estilo visual (paneles, tarjetas): los decide el hilo de rediseño.
- Mover «Editar perfil» o el objetivo (Mantener, Bajar de peso…): son datos del perfil, y el objetivo ya se cambia también en Físico.
- Quitar el enlace «Meta» de la tarjeta de calorías.
