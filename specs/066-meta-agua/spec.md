# Spec 066: Meta de agua configurable

> Redactada por Claude Code el 2026-11-28 como extra de la ronda 3. Cierra lo que la Spec 063 dejó fuera de alcance.

## 1. Problema
La tarjeta «Agua» usa una meta fija de 2 L. Cada persona necesita una cantidad distinta según su peso, su entreno o el clima, y con la meta fija la barra y el háptico de «meta cumplida» no se ajustan a quien más bebe ni a quien menos.

## 2. Requerimientos Funcionales
- **RF-1 (Datos).** Nuevo servicio `src/services/preferenciaMetaAgua.js`, con el mismo patrón que `preferenciaMetaSemanal.js`.
  - La meta se guarda en el objeto de preferencias (`CLAVE_PREFERENCIAS`) como `metaAguaMl`. Ese objeto ya viaja en el respaldo.
  - Valores válidos: `METAS_AGUA_ML = [1500, 2000, 2500, 3000, 3500]`. Por defecto, 2000.
  - `cargarMetaAgua()` nunca lanza: si el valor falta o no es válido, devuelve 2000.
  - `guardarMetaAgua(ml)` conserva el resto de preferencias y lanza si el valor no es válido o si falla la escritura.
- **RF-2 (Vista).** En la cabecera de `TarjetaAgua`:
  - Un botón de texto «Cambiar meta», con la etiqueta «Cambiar meta de agua» y `aria-expanded`. Usa el mismo estilo y el mismo `hitSlop` que en `TarjetaMotivacion`.
  - Al pulsarlo se despliega un `radiogroup` («Meta diaria de agua») con 5 chips: «1,5 L», «2 L», «2,5 L», «3 L» y «3,5 L». Usa `base/Chip`, con `aria-checked` en el chip de la meta actual.
  - Al elegir un chip se guarda la meta, se cierra el selector y se anuncia «Meta de agua: {X}».
  - Si falla el guardado, aparece `mostrarAlerta` y la meta anterior se queda.
  - La cifra («… de 2,5 L»), la barra y la regla del háptico (cruzar la meta con «+», Spec 063) usan la meta elegida.
  - Mientras la meta carga se usa 2000, sin saltos de maquetación.
- **RF-3 (Accesibilidad y diseño).** Tokens, escala de 4 pt y área táctil ≥ 44 (con `hitSlop`).

## 3. Fuera de alcance
Calcular la meta a partir del peso, y metas distintas según el día.

## 4. Criterios de Aceptación
- **CA-1:** Tests del servicio:
  - sin valor guardado da 2000;
  - un valor inválido da 2000;
  - guarda y lee 3000;
  - conserva otras preferencias (sonidos, meta semanal);
  - un valor inválido lanza un error;
  - un fallo de escritura lanza un error.
- **CA-2:** Test de UI:
  - «Cambiar meta» abre el selector;
  - elegir «3 L» muestra «… de 3 L» y guarda 3000;
  - con 2500 ml y meta de 3 L, «+» no hace vibrar; al llegar a 3000 vibra una vez.
- **CA-3:** `npm run gate` en verde.
- **CA-4:** Emulador, a 100 % y a 130 %:
  - cambiar la meta a 3 L y comprobar que se ve;
  - devolverla a 2 L, para dejar el ajuste como estaba.

  Captura en `specs/037-rediseno-ui/capturas/fase27/`.
