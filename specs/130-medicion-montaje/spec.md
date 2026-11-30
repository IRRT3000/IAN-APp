# Spec 130 — Medición del costo de montar cada pestaña (cierre de la serie de rendimiento)

## Objetivo
Después de que la Spec 129 empeorara en la APK, medir de dónde salen de verdad los tirones al cambiar de pestaña antes de cambiar más código. Esta spec no cambia `src/` ni `App.js` (el experimento del fundido se probó y se revirtió).

## Mediciones (APK release, `ixn_gama_baja`, 6 meses de datos)
**Calibración** (gfxinfo, 3 repeticiones):

| Prueba | Frames tardíos | Interfaz lenta |
|---|---|---|
| IXN en Inicio, quieta 15 s | 0 frames dibujados | 0 |
| Scroll en Inicio ×10 | 1,7 % | 0,3 |
| Ajustes de Android, scroll ×10 | 1,6 % | 0 |
| Inicio↔Entrenos ×10 | 26,6 % | 29,3 |

- El suelo del emulador es ~1,6 %. Además, cada toque produce unos 2 frames que cuentan como tardíos aunque duran 17–19 ms (el primer frame tras estar quieto pierde el plazo por la cola de buffers del emulador): tocar Inicio estando en Inicio da 38 de 40 frames «tardíos» con 0 de interfaz lenta. Por eso el % de frames tardíos de la Spec 127 exagera; la métrica limpia es «interfaz lenta» (slow UI thread).
- En los frames lentos, el tiempo se va en la fase «animation» del hilo de la interfaz (~8 ms): Fabric montando las vistas nuevas. Medir, maquetar y dibujar cuestan poco. Quitar las animaciones no reduce los frames lentos.

**Costo por montaje** (pares de pestañas, 10 ciclos, 2 repeticiones; frames con la interfaz lenta por montaje): Inicio 1,30; Físico 1,05; Estudio 1,00; Entrenos 0,95; Nutrición 0,95. Inicio monta también todo lo que queda debajo (hasta el mapa del mes); hacer scroll después no cuesta nada. Configuración, al abrirse, unos 6.

**Experimento del fundido** (commit 01a6758, revertido): sustituir `entering={FadeIn}` por un valor animado propio se ve igual y no cambia la interfaz lenta (101 → 99 en la suma de los 5 pares, dentro del ruido).

**Memoria:** la memoria nativa sube unos 5 MB por vuelta hasta ~170 MB y el recolector de Hermes la devuelve a ~117 MB; en reposo queda en 118 MB. No es una fuga.

## Conclusión
- Con la Spec 128, cambiar de pestaña cuesta en el emulador ~1 frame con la interfaz lenta (1,3 en Inicio); fuera de eso la app está en el suelo del emulador. En un teléfono de gama baja real serán 2–3 frames.
- La única forma de quitar ese frame es no remontar (pestañas vivas con reinicio a mano de todo el §4 de `flujo-datos.md`), que exige tocar el estado de cada pestaña y sus hijos y tiene riesgo alto de cambiar comportamiento. Diferir lo que queda debajo en Inicio ahorraría ~0,3 frames por visita.
- Las metas M-1 y M-3 de la Spec 127 se redefinen: M-1 se mide en frames con la interfaz lenta por cambio de pestaña (hoy ≈1), y la RAM en la APK (125–180 MB) ya está bien; los 300 MB eran de Expo Go en modo desarrollo.
- Las Specs 131 (modales ocultos), 132 (caché de lectura) y 133 (MMKV) no se hacen: la medición mostró que leer y calcular no es el cuello de botella.

Datos y vídeos en el PC del dueño: `Downloads\ixn-medicion-base\` (resumen.md, secciones 6 a 11).
