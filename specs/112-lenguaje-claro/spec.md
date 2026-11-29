# Spec 112: Lenguaje claro, sin jerga

Viene del inventario `/mnt/project-files/ixn-noche-2/pendientes-reparar.md`, sección 112. ian aprobó las recomendaciones el 2026-11-29:
- **D1.** Los objetivos se muestran como «Perder grasa» (Definición), «Mantener mi peso» (Mantenimiento), «Ganar músculo» (Volumen) y «Perder grasa y ganar músculo» (Recomposición). Los valores guardados no cambian.
- **D2.** En el alta, el IMC muestra solo la cifra con una línea neutra, sin «MUY ALTO · PRIORIZAR…».
- **D3.** Los nombres en inglés del catálogo se traducen. El nombre en inglés queda solo para la búsqueda.

## 1. Objetivo
Que alguien sin experiencia en el gimnasio entienda cada palabra de la app. Que lo que se muestra cambie sin tocar los datos guardados ni los respaldos.

## 2. Requisitos
- **RF-1. `etiquetaObjetivo(valor)`.**
  - Es una función pura en `utils/` que devuelve el nombre de D1. Si el valor es desconocido, lo devuelve tal cual.
  - Se usa en todos los sitios donde se muestra el objetivo: los chips de Físico, Configuración (la insignia del perfil), las tarjetas del alta (`CATALOGO_OBJETIVOS`, cuyo título visible pasa a ser la etiqueta y cuyo `tag` se quita o se convierte en una descripción breve sin repetir), la celebración (`renderEscenaCelebracion.js:145`), los títulos del alta, la revisión semanal, los textos del consejo y cualquier otro sitio que se encuentre con grep.
  - Los `id` y valores guardados (`'Definición'`, etc.) no cambian. Los prompts a Gemini pueden seguir con el valor interno.
- **RF-2. Alta sin jerga (D2).**
  - «Establece el punto cero de tu historial corporal…» pasa a ser «Anota tu estatura y tu peso de hoy. Así veremos tu progreso.».
  - «PESO INICIAL BASE» pasa a ser «PESO DE HOY» en el paso y «PESO AL EMPEZAR» en la celebración.
  - «IMC REF.» pasa a ser «IMC».
  - La clasificación (`useDerivadosOnboarding.js:67-70`) pasa a ser una sola línea neutra: «Es una referencia general; no mide músculo ni grasa.». La cifra se queda.
- **RF-3. Palabras sueltas.**
  - «CARBOS (G)» pasa a ser «CARBOHIDRATOS (G)» en `ModalComidaManual`, `ModalMetaNutricion` y `ModalAnalisisComida`.
  - «Post-entreno» pasa a ser «Después de entrenar», solo como etiqueta: el valor guardado de `momentoDia` no cambia, porque se muestra con un mapa.
  - «Nuevo chequeo» pasa a ser «Nuevas fotos de progreso».
  - «Tendencia» de la gráfica de peso pasa a ser «Peso promedio».
  - La inicial del miércoles «X» pasa a ser «Mi» en las tiras de días (`DIAS_SEMANA_CORTO` y `motivacionEntrenos.js:12`). Antes hay que comprobar que cabe.
- **RF-4. Catálogo en español (D3).**
  - Los nombres visibles pasan a español:
    - «Aperturas en máquina (Pec Deck)» pasa a ser «Aperturas en máquina».
    - «Flexiones de pecho (Push-ups)» pasa a ser «Flexiones de pecho».
    - «Remo en polea baja (Gironde)» pasa a ser «Remo en polea baja».
    - «Hip thrust con barra» pasa a ser «Empuje de cadera con barra».
    - «Sentadilla Goblet con mancuerna» pasa a ser «Sentadilla con mancuerna al pecho».
    - «Pájaros en máquina (Pec Deck inverso)» pasa a ser «Aperturas inversas en máquina».
    - Además, cualquier otro nombre en inglés que salga en una revisión del catálogo.
  - Cada ejercicio que cambia guarda sus nombres anteriores en `sinonimos` (por ejemplo, «Pec Deck», «Push-ups» y el nombre viejo completo), y la búsqueda del catálogo los usa.
  - El historial no se rompe: los registros que se guardaron con el nombre viejo siguen contando como el mismo ejercicio (ver el plan).
- **RF-5. Un solo verbo.** «Empezar entreno» (Inicio, consejo) pasa a ser «Empezar ejercicio», igual que en Entrenos.
- **RF-6. Placeholders que no parecen datos.**
  - El «0» de comida, peso y series pasa a ser un texto de ejemplo en gris claro («Ej. 25», «Ej. 72,5»), o se quita cuando ya hay una etiqueta.
  - El «—» de los campos de fecha del alta pasa a «dd», «mm» y «aaaa».
  - En la sesión en vivo, el placeholder de la serie que viene de «la última vez» se queda, porque ese número es un dato real. Solo el «0» sin dato anterior pasa a «Ej. 20» o «kg».

## 3. Fuera de alcance
- Cambiar los valores guardados.
- Traducir los prompts de la IA.
- Cambios visuales.

## 4. Criterios de aceptación
- **CA-1.** Tests de `etiquetaObjetivo` con los 4 valores y uno desconocido. Un grep de textos visibles en `components/` no encuentra «Definición», «Volumen», «Recomposición» ni «Mantenimiento» fuera de `id`, claves o comparaciones. Los chips de Físico y la insignia de Configuración muestran «Perder grasa». El perfil guardado sigue con `objetivo: 'Definición'`.
- **CA-2.** El alta no contiene «punto cero», «INICIAL BASE», «IMC REF.» ni «PRIORIZAR». La cifra del IMC se sigue mostrando.
- **CA-3.** No queda «CARBOS» en `src/`. «Post-entreno» no aparece como texto visible. El valor guardado `momentoDia: 'Post-entreno'` se muestra como «Después de entrenar». Hay test.
- **CA-4.** El catálogo no tiene paréntesis con nombres en inglés ni «Goblet», «Hip thrust», «Pec Deck», «Push-ups» ni «Gironde» en `nombre`. Buscar «pec deck» o «goblet» encuentra el ejercicio. Un registro viejo con `ejercicio: 'Flexiones de pecho (Push-ups)'` sale en el historial y en los récords del ejercicio nuevo. Hay test.
- **CA-5.** No queda «Empezar entreno» en `src/`.
- **CA-6.** Ningún placeholder es «0» ni «—» en los campos citados. Hay tests o snapshot.
- **CA-7.** `npm run gate` pasa. Los snapshots que cambien se justifican uno por uno en `tasks.md`.
