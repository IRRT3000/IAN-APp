# Informe de Diego — ronda 3

**Perfil:** 28 años, corre/bici 4 días y pesas 2 días, quiere bajar grasa; registra comidas a mano y con la lista de platos, agua y peso cada mañana; usa la app rápido · **Días vividos:** 5 (lun 7 – vie 11 dic 2026, mañana/tarde/noche) · **IA:** simulada (sin clave, Gemini bloqueado) · **Llamadas a la IA:** 0
**Nota general (1–10):** 7 (ronda anterior: primera vez)

## Fallos encontrados

### F-1 · Dos sugerencias distintas para el mismo ejercicio
- **Tipo:** ux · **Gravedad:** molesto · **Confianza:** alta
- **Pantalla:** Entrenos → Ver progreso (tarjeta «Mi próxima sesión») y entreno en vivo
- **Pasos para reproducir:** 1. Press de banca 3 sesiones (30/11 67,5×8×3, 3/12 70×8,7,6, 7/12 70×8,8,7) y una 4.ª el 10/12 con 70×8,8,8. 2. Abrir «Ver progreso». 3. Empezar Press de banca en vivo.
- **Esperado:** la misma recomendación en los dos sitios. · **Real:** «Ver progreso» dice «Mantén 70 kg y busca 9 repeticiones en la primera serie»; el entreno en vivo dice «Objetivo de hoy: 70 × 9 · 70 × 9 · 70 × 9 kg — Una repetición más que la última vez». Además hay dos pares de botones que hacen casi lo mismo: «Usar en mi próxima sesión» / «Usar lo de la última vez» (tarjeta nueva) y «Usar objetivo» / «Repetir» (panel del vivo). No sé a cuál hacerle caso.
- **Estado guardado (localStorage):** coincide (las series guardadas son las que hice)
- **Captura:** `Diego-r3-capturas/11-sugerencia-subir.png`, `Diego-r3-capturas/13-dos-sugerencias-distintas.png`

### F-2 · Los botones de IA desactivados parecen activos y no dicen nada al tocarlos
- **Tipo:** ux · **Gravedad:** molesto · **Confianza:** alta
- **Pantalla:** Inicio (tarjeta «Consejo del día»), Buscar plato («Calcular "pozole rojo" con IA»), Ver progreso («Explicar con IA»)
- **Pasos para reproducir:** 1. Sin clave de IA, anotar ánimo y sueño. 2. Mirar la tarjeta «Consejo del día». 3. Tocar «Consejo del día con IA».
- **Esperado:** botón gris o un texto visible «Activa la IA en Configuración», y algún consejo sin IA. · **Real:** el botón se ve igual que uno activo, al tocarlo no pasa nada; la explicación solo está en el `aria-label` (lector de pantalla). La tarjeta «Consejo del día» queda vacía: un título y un botón muerto. En Nutrición sí hay un aviso visible, en Inicio y en Progreso no.
- **Estado guardado (localStorage):** no aplica
- **Captura:** `Diego-r3-capturas/09-consejo-sin-ia.png`, `Diego-r3-capturas/08-ia-desactivada-parece-activa.png`

### F-3 · La meta de calorías cambia con cada pesada diaria
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** Físico → Anotar peso / Inicio
- **Pasos para reproducir:** 1. Pesarse cada mañana: 84,6 → 84,4 → 84,9 → 84,3 → 84,1. 2. Mirar la meta.
- **Esperado:** que la meta use la tendencia (la app ya la calcula: «Tendencia: 84,6 kg») o se ajuste por semana. · **Real:** 2350 → 2340 → 2350 → 2340 kcal, con aviso «Tu meta se ajustó a … por tu nuevo peso» casi cada día. Sube cuando retengo agua. Ruido sin valor.
- **Estado guardado (localStorage):** coincide (`pesoKgActual` = último peso)
- **Captura:** sin captura

### F-4 · No me avisa de que como muy por debajo de mi meta
- **Tipo:** idea · **Gravedad:** molesto · **Confianza:** media
- **Pantalla:** Nutrición / Inicio
- **Pasos para reproducir:** 1. Registrar ~1.230–1.550 kcal al día durante 4 días con 5 entrenos (cardio de ~520–580 kcal). 2. Mirar Nutrición e Inicio.
- **Esperado:** un aviso tipo «Esta semana comes ~1.000 kcal por debajo de tu meta; puedes perder músculo». · **Real:** solo «Media de esta semana: 1373 kcal y 89 g de proteína (4 días completos)» sin interpretar. En Inicio, a las 18:05: «Te faltan 137 g de proteína hoy. Por ejemplo: 5 pechugas de pollo (30 g cada una)». Cinco pechugas a esa hora no es un consejo útil, y «30 g» choca con la lista, que dice «1 pechuga, unos 150 g».
- **Estado guardado (localStorage):** coincide (sumas de kcal y proteína verificadas a mano)
- **Captura:** sin captura

### F-5 · El cardio no tiene progreso
- **Tipo:** idea · **Gravedad:** molesto · **Confianza:** alta
- **Pantalla:** Entrenos → Cardio
- **Pasos para reproducir:** 1. Registrar «Correr 38 min 6,5 km», «Bici 50 min 21,3 km», «Correr 42 min 7,2 km». 2. Buscar el progreso.
- **Esperado:** ritmo (min/km), km por semana, comparación con la carrera anterior. · **Real:** solo «Correr · 38 min · 6,5 km · unas 520 kcal». No hay «Ver progreso» ni ritmo. El formulario no pide intensidad. Para mí el cardio son 4 de mis 6 días.
- **Estado guardado (localStorage):** coincide (`tipo: "cardio"`, minutos y km correctos)
- **Captura:** sin captura

### F-6 · Tarjeta «Tu semana pasada» con una meta que no es la mía
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** media
- **Pantalla:** Inicio, lunes por la noche
- **Pasos para reproducir:** 1. Meta semanal de 6 días de entreno. 2. Cargar dos entrenos de la semana anterior. 3. Ver la tarjeta en Inicio.
- **Esperado:** que hable de mis 6 días de entreno. · **Real:** «Activo 2 de 7 días. Esta semana, prueba con 3 días: un vaso de agua anotado ya cuenta.» Mezcla días activos con mi meta de 6 entrenos, y el texto parece pensado para alguien que empieza.
- **Estado guardado (localStorage):** no comprobado
- **Captura:** `Diego-r3-capturas/06-semana-pasada.png`

### F-7 · «Platos frecuentes» no aprende lo que como
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** media
- **Pantalla:** Nutrición → Buscar plato
- **Pasos para reproducir:** 1. Añadir «Avena con leche» 3 mañanas. 2. Abrir Buscar plato.
- **Esperado:** que la avena salga arriba. · **Real:** la lista es fija (Arroz con pollo, Tortilla de patatas, Café con leche…). Tengo que escribir «avena» cada día. «Mis comidas» sí funciona bien, pero hay que guardar cada plato a mano.
- **Estado guardado (localStorage):** no aplica
- **Captura:** `Diego-r3-capturas/07-buscar-plato.png`

### F-8 · Estudio viene activado y cuenta en mi día aunque no estudio
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** Inicio / Configuración
- **Pasos para reproducir:** 1. Hacer el onboarding de fitness. 2. Ver Inicio («0 / 60 min Estudio») y el mapa («Cada día suma 6 áreas…»).
- **Esperado:** preguntarlo en el onboarding. · **Real:** hasta que lo encontré en Configuración («Pestañas visibles» y «Qué cuenta en tu día»), mis días nunca podían salir «Completo». Al quitarlo funciona bien: «Cada día suma 5 áreas».
- **Estado guardado (localStorage):** coincide (`areasDelDia` sin estudio, `pestanasOcultas: ["estudio"]`)
- **Captura:** sin captura

### F-9 · Interruptor de pestañas: no se puede tocar directamente y no informa su estado
- **Tipo:** bug · **Gravedad:** menor · **Confianza:** baja
- **Pantalla:** Configuración → Pestañas visibles
- **Pasos para reproducir:** 1. Buscar el interruptor «Estudio» de «Pestañas visibles».
- **Esperado:** `aria-checked` como en «Qué cuenta en tu día». · **Real:** es un `<input role="switch">` sin `aria-checked` y tapado por la parte visual (Playwright tuvo que forzar el clic). Los de «Qué cuenta en tu día» sí tienen `aria-checked`. Puede que con un lector de pantalla real funcione; no pude confirmarlo.
- **Estado guardado (localStorage):** coincide
- **Captura:** sin captura

## La IA por apartado
| Apartado | Qué pedí | Qué respondió (cita corta) | Útil 1–5 |
|---|---|---|---|
| Inicio (consejo del día) | Tocar «Consejo del día con IA» sin clave | Nada visible (botón desactivado, ver F-2) | 1 |
| Nutrición (buscar plato) | «Calcular "pozole rojo" con IA» | Nada al tocar; el plato sí estaba en la lista local | 2 |
| Progreso de ejercicio | «Explicar con IA» | Desactivado; la sugerencia local sí funciona | — |
| Sin conexión (modo avión) | Anotar ánimo, sueño, comida y agua | Todo se guardó igual; no salió el aviso «sin conexión» porque manda el aviso «sin clave» | — |

## Uso diario
- **Qué usaría cada día y qué no:** sí el peso en ayunas (en segundos), el agua con +500 ml, Buscar plato y Mis comidas (2 toques), el entreno en vivo y la tarjeta «Mi próxima sesión» (con 3 sesiones me dijo «Repite 70 kg × 8 — la última vez quedaste corto en la serie 3», que es justo lo que haría un entrenador). Me gustó poder cargar sesiones de días pasados y que el entreno a medias siga ahí («Sigue tu entreno… Seguir»). No usaría Estudio, y el ánimo y el sueño solo a veces.
- **Qué me haría borrar la app:** que el cardio, que es lo que más hago, no tenga progreso (F-5), y que sin IA la mitad de los botones con «IA» estén muertos sin decir por qué.
- **Momentos de frustración o confusión:** las dos sugerencias distintas en la banca (F-1). Que la meta de kcal baile cada mañana (F-3). Escribir «avena» cada día (F-7). La tarjeta de la semana me trató como principiante (F-6). Comía unas 1.000 kcal por debajo de la meta y nadie me dijo nada (F-4).

## Pago
- ¿$59 MXN al mes? No, todavía no: lo que uso cada día (peso, agua, platos, series) ya lo hace gratis una app de notas o una hoja. ¿$399 MXN al año? Sí, si el cardio tiene progreso (ritmo y km por semana) y la IA me dice de verdad si estoy comiendo poco para lo que entreno. La tarjeta «Mi próxima sesión» es lo único que hoy me hace pensar en pagar.

## Huecos de cobertura
- IA real: está simulada y no la valoré. Tampoco pude ver el aviso «sin conexión» del consejo, porque sin clave sale primero el aviso «sin clave».
- Foto de comida y escáner de código de barras: necesitan cámara y IA.
- Recordatorios y notificaciones: permisos nativos.
- Rutinas, plancha en segundos y peso corporal a fondo: solo hice dominadas (1 sesión, salió «Peso corporal × 8»). No hice 3 sesiones con peso corporal.
- La revisión semanal de peso pide 2 semanas y yo viví 5 días.

## Lo que falta para la tienda (3 cosas)
1. Progreso de cardio: ritmo, km por semana y comparación con la sesión anterior.
2. Una sola fuente de sugerencia de progresión: unificar la tarjeta «Mi próxima sesión» con el «Objetivo de hoy» del entreno en vivo.
3. Estado claro sin IA: botones grises con texto visible, un consejo del día local, y un aviso cuando la media semanal está muy por debajo de la meta.
