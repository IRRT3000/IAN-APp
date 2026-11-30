# Mapa del flujo de datos (optimización, 2026-11-30)

Documento de solo lectura que sirve de base a las specs 128 en adelante. Describe qué carga cada parte de la app, cuándo se vuelve a dibujar y qué comportamientos dependen de que la pestaña se reconstruya al entrar. La regla de toda la serie es que el comportamiento visible no cambie.

## 1. Estado en App.js
- Los datos viven en `AppPrincipal` (App.js:63-72): entrenamientos, días con actividad, comidas, cambios físicos, sesiones y materias de estudio, perfil y meta de estudio. Los hábitos y el mapa de calor también (207-216).
- Al arrancar, `sincronizarDatos` (296-339) hace 8 lecturas y `refrescarHabitosConcurrentes` 7 más. `storage.js` no tiene caché: cada `cargar*` hace `getItem` y `JSON.parse`. Entrenos y comidas se parsean unas 3 veces y físicos entre 3 y 5.
- Cada guardado (514-553) y cada `avisarCambioHabitos` vuelve a leer y parsear todo para refrescar hábitos.
- El cambio de pestaña (`navegacion`) re-renderiza App entera. Ninguna vista, ni Configuración ni el onboarding, usa `memo`, y hay callbacks en línea (594-596, 664, 677-680, 755-760). `crono` es un objeto nuevo en cada render.
- La pestaña activa se monta dentro de `Animated.View key={vistaActiva-versionDatos} entering={FadeIn.duration(180)}` (703-705): **cada cambio destruye y reconstruye la pestaña entera**.

## 2. Cada pestaña al montarse
- **Inicio**: ScrollView con hasta 9 `EntradaSuave`, unas 8 lecturas en hooks, cálculos sobre el historial completo (descubrimientos, estancamiento, serie de peso, mes).
- **Entrenos**: FlatList; `indexarHistoriales`, `idsRecord` y `ventanaActividad` sobre todo el historial; 4-5 lecturas. `LiveModeModal` (unas 1 000 líneas de hooks) y `CatalogoEjerciciosModal` (filtra el catálogo y ordena todos los entrenos) se montan siempre, aunque estén ocultos.
- **Nutrición**: FlatList con `FotoPersistida` por fila; 4 lecturas, entre ellas `cargarCambiosFisicos`, que es redundante; 5 modales siempre montados; cálculos sobre todas las comidas.
- **Físico**: FlatList con cabecera y `renderItem` recreados en cada render; fotos a resolución completa; gráfica de peso.
- **Estudio**: un segundo `FadeIn` con key además del de App, y hasta 3 más en `ResumenEstudioCard`.
- **Mapa de calor**: unas 365 celdas con `memo`; no lee el almacenamiento.

## 3. Listeners y fugas
- Todas las suscripciones de módulo, y los oyentes de Keyboard, AppState y BackHandler, se dan de baja correctamente. No hay `setInterval` sin limpiar.
- Fuga real: `heroRingPulse` (`useEstadoOnboarding.js:483`) repite su animación sin fin después de cerrar el onboarding.
- `setTimeout` sin limpiar en `CambioFisicoView:51`, de riesgo menor.
- Hipótesis para los ~1,5 MB por vuelta: imágenes decodificadas a tamaño completo en cada montaje y nodos de animación de entrada.

## 4. Lo que define «el mismo comportamiento» (criterios para las specs)
- `abrirAlEntrar` se lee en el inicializador de `useState` (Nutrición:133, Físico:58, Estudio:175).
- La fecha seleccionada vuelve a hoy en cada entrada (Entrenos:243, Nutrición:116, Físico y Estudio). En Inicio se cierra la hoja del día.
- El scroll vuelve arriba. Se vacían los filtros, la búsqueda del catálogo, los modales y hojas abiertos y las fotos pendientes.
- Entrenos relee el borrador de Live Mode al entrar y lo reabre.
- Al montar se releen metas, agua, peso objetivo, plan, catálogo personalizado, checkins, constancia y resumen de estudio, y así recogen los cambios hechos en otras pestañas.
- Hay un fundido de 180 ms en cada cambio de pestaña.
- `versionDatos` fuerza el remontaje tras «Borrar todo».

## 5. Candidatos, por impacto
1. Mantener vivas las pestañas visitadas y reiniciar a mano todo lo del §4 (`<Activity>` si RN lo soporta). Impacto muy alto, riesgo medio-alto.
2. No calcular nada en los modales ocultos de Entrenos y partir LiveModeModal. Impacto alto, riesgo bajo.
3. Memorizar los cálculos por identidad de la lista (WeakMap). Impacto alto, riesgo nulo.
4. `memo` en Configuración, el onboarding y la barra de pestañas, con callbacks estables. Impacto medio-alto, riesgo nulo.
5. Caché de lectura en storage, invalidada al guardar, restaurar o borrar. Impacto medio-alto, riesgo medio.
6. Fotos redimensionadas (`resizeMethod` o expo-image). Impacto alto en memoria, riesgo bajo.
7. Pasar por props los datos que App ya tiene, en vez de releerlos. Impacto medio, riesgo bajo.
8. `EntradaSuave` sin `Animated.View` cuando ya no anima. Impacto medio, riesgo bajo.
9. FlatLists con cabecera e ítems memorizados. Impacto medio, riesgo bajo.
10. Cancelar `heroRingPulse` y limpiar el `setTimeout`. Impacto bajo, riesgo nulo.
