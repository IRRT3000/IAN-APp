# Spec 113: arreglos del alta, del catálogo y del objetivo en la IA

## Problema
La revisión de la Spec 112 dejó tres cosas pendientes:
1. **Campo grande del alta en la web.** El campo de estatura y de peso del paso 2 mide unos 479 px, se sale de su tarjeta y la cifra no se ve. Es el mismo fallo que la INC-036: un `<input>` sin ancho definido toma su ancho propio y, como lleva `alignSelf: 'auto'` y `minWidth: 96`, no se encoge. Ya pasaba antes de la 112.
2. **Palabras en inglés en el catálogo.** Quedan: Bird Dog, Crunches, Face pull, Step-ups, Spider, Smith, Hack y Scott.
3. **«Definición» en las respuestas de Gemini.** Los prompts mandan el valor interno del objetivo, así que la IA puede escribir «tu objetivo de Definición», mientras la app ya muestra «Perder grasa».

## Requisitos
- **RF-1.** En la web, a 320, 390 y 412 px, el campo grande de estatura y de peso cabe dentro de su fila y de su tarjeta, y la cifra se ve completa (hasta «250» y «300,0»). El aspecto en nativo no cambia.
- **RF-2.** El catálogo cambia estos nombres. El nombre viejo pasa a `nombresAnteriores`, así que los registros viejos se siguen agrupando (mecanismo de la Spec 112), y la palabra en inglés queda en `sinonimos` para la búsqueda:

  | Antes | Después |
  |---|---|
  | Bird Dog en colchoneta | Cuadrupedia con brazo y pierna alternos |
  | Crunches abdominales tradicionales | Abdominales cortos en el suelo |
  | Crunches en máquina sentada | Abdominales en máquina sentado |
  | Crunches en polea alta arrodillado | Abdominales en polea alta de rodillas |
  | Face pull en polea alta | Jalón a la cara en polea alta |
  | Step-ups con mancuernas sobre banco | Subidas al banco con mancuernas |
  | Curl spider en banco inclinado | Curl araña en banco inclinado |
  | Press en máquina Smith | Press en máquina guiada |
  | Press militar en máquina Smith | Press militar en máquina guiada |
  | Sentadilla Hack en máquina | Sentadilla en máquina inclinada |
  | Curl predicador en banco Scott con barra Z | Curl predicador con barra Z |

  Se quedan igual «Curl», «Press», «Press Arnold» y «Pullover», que son de uso normal en gimnasios de habla hispana.
- **RF-3.** En `gemini.js`, todo lo que pide redactar texto para el usuario usa `etiquetaObjetivo(objetivo)`. Los datos que se mandan como contexto pueden seguir con el valor interno. La respuesta sigue en JSON con el mismo esquema.

## Criterios de aceptación
- **CA-1.** Con Playwright, en el paso 2 del alta a 320, 390 y 412 px, el campo grande de estatura y el de peso quedan dentro de su tarjeta (el borde derecho del campo no pasa del de la tarjeta), y el `scrollWidth` es igual al `clientWidth`.
- **CA-2.** Ningún nombre del catálogo contiene «Bird», «Crunch», «Face pull», «Step-up», «spider», «Smith», «Hack» ni «Scott». Un registro guardado con un nombre viejo aparece agrupado con el nuevo en el historial y en los récords. Buscar «smith», «crunch» o «face pull» encuentra el ejercicio.
- **CA-3.** Un test sobre los prompts de `gemini.js` (con la llamada simulada) comprueba que con el objetivo `'Definición'` los textos de redacción dicen «Perder grasa» y no «Definición».
- **CA-4.** `npm run gate` pasa en verde.
