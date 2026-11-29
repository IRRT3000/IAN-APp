# Spec 091: Registrar comida con código de barras

> Redactada por Claude Code el 2026-11-29. Idea M del documento de ideas: «Código de barras con Open Food Facts». Sin IA ni clave: funciona aunque el usuario no tenga clave de Gemini.

## 1. Problema
Los productos envasados (yogur, barra, refresco) traen la tabla nutricional, pero el usuario tiene que copiarla a mano o gastar una foto con IA. Escanear el código de barras y tomar los datos de Open Food Facts es más rápido y exacto.

## 2. Requerimientos
- **RF-1. Entrada.** En «Registrar comida» (`ModalComidaManual`, solo al crear, no al editar) hay un botón secundario «Escanear código de barras». Abre, dentro del mismo modal, la vista de escaneo. Funciona también en días pasados.
- **RF-2. Escaneo** (`nutricion/EscanerCodigo.jsx`):
  - En nativo, `CameraView` de `expo-camera` con EAN-13, EAN-8 y UPC-A (UPC-E queda fuera: llega comprimido). Sin permiso muestra «Para escanear, permite el uso de la cámara» con botón «Permitir»; no pide permiso hasta ese toque (o «Abrir ajustes» si ya se negó del todo).
  - Siempre, también en web: campo «Escribir el código» (solo dígitos) y botón «Buscar».
  - Un código se procesa una sola vez aunque la cámara lo lea varias veces seguidas.
- **RF-3. Búsqueda** (`services/openFoodFacts.js`):
  - `GET https://world.openfoodfacts.org/api/v2/product/{codigo}.json?fields=product_name,product_name_es,brands,nutriments,serving_quantity,serving_quantity_unit,product_quantity_unit&app_name=IXN`, con tiempo límite de 8 s y cabecera `User-Agent` genérica (`IXN/3.0`), sin datos del usuario.
  - Código válido: 8, 12, 13 o 14 dígitos con dígito de control GTIN correcto.
  - Resultado `{ codigo, nombre, marca, por100: { calorias, proteinas, carbohidratos, grasas }, porcionG }`. Kcal de `energy-kcal_100g` o, si falta, `energy_100g` (kJ) / 4,184. Sin kcal (ni en kcal ni en kJ) o con más de 900 kcal por 100 → «sin datos»; 0 kcal es válido.
  - Errores con tipo: `invalido`, `no-encontrado`, `sin-datos`, `red`.
  - Caché local `@fitness_tracker_productos_v1` (hasta 50 productos, el más reciente primero): un producto ya buscado se usa sin red. No viaja en el respaldo (es caché).
- **RF-4. Cantidad.** Si `serving_quantity_unit` o `product_quantity_unit` es `ml`, todo se rotula en ml (1 ml ≈ 1 g para el cálculo). Con el producto encontrado: nombre (y marca), «Por 100 g: 250 kcal · P 10 g · C 30 g · G 8 g», cantidad en gramos (inicial: la porción del producto si existe, si no 100) con ±10 g (`BotonPaso`) y campo editable (1–2000 g), y los totales de esa cantidad. Botón «Usar» rellena el formulario: nombre «Nombre (150 g)», kcal enteras y macros con 1 decimal. Luego el usuario elige el momento y guarda como siempre.
- **RF-5. Mensajes** de error en la vista, sin alertas: no encontrado («No encontramos ese producto. Puedes registrarlo a mano.»), sin datos («Ese producto no tiene calorías en Open Food Facts.»), red («Sin conexión. Vuelve a intentarlo.»), inválido («Ese código no es válido.»). Botón «Escanear otro».
- **RF-6. Atribución y privacidad:** línea «Datos de Open Food Facts» bajo el producto. Solo el código de barras sale del teléfono (a Open Food Facts); la caché es local.
- **RF-7. Web:** la CSP de `vercel.json` añade `https://world.openfoodfacts.org` a `connect-src`.
- **RF-8. Permisos nativos:** plugin `expo-camera` en `app.json` con `cameraPermission` en español y sin micrófono. Hace falta un APK nuevo; en Expo Go ya funciona.

## 3. Fuera de alcance
Crear productos en Open Food Facts, buscar por nombre, historial de productos visible, guardar la foto del producto.

## 4. Criterios de Aceptación
- **CA-1:** Tests puros: dígito de control GTIN (válidos e inválidos), normalización del producto (kcal directas, desde kJ, sin kcal, nombre en español primero) y escalado por gramos con redondeo.
- **CA-2:** Tests del servicio con `fetch` simulado: éxito y guardado en caché, uso de la caché sin red, 404 / `status: 0` → no encontrado, fallo de red y tiempo límite → red, caché limitada a 50, código inválido sin llamar a `fetch`.
- **CA-3:** Test de UI: desde «Registrar comida», escribir el código, buscar, ver el producto, cambiar gramos y «Usar» rellena nombre y macros; los mensajes de error salen; al editar una comida no aparece el botón.
- **CA-4:** `npm run gate` en verde; snapshots justificados.
