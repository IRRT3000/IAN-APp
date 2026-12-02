# Plan — Spec 164
1. `inicio/TarjetaConstancia.jsx:~84`: quitar el `Boton` del estado vacío y el estilo `boton` si queda sin uso; buscar quién pasa `onRegistrar` (`grep -rn onRegistrar src/components/inicio`) y quitarlo si no tiene otro uso.
2. `cambioFisico/renderCabeceraLista.js`: localizar el `Boton` «Completar perfil» (líneas ~72–175) y poner `variante="secundario"` si es primario.
3. CA-3: con `grep -n "<Boton" ` en las vistas de cada pestaña listar los `Boton` sin `variante` (primario por defecto) y comprobar en el build web a 390 px que no coinciden dos a la vez. Corregir los que choquen.
4. Tests: `__tests__` que mencionan la tarjeta de constancia o «Completar perfil»; correr esos.

## Correcciones tras la revisión del plan
- CA-3 en Inicio: el `Boton` de `TarjetaSiguienteAccion.jsx` pasa a `variante="secundario"` (el «Registrar» fijo es la acción principal); actualizar sus tests.
- CA-2 ya cumplido: «Completar perfil» de Físico (`renderCabeceraLista.js:~117`) ya es secundario. No se toca.
- CA-1: quitar `onRegistrar` del JSX en `MenuBienvenida.jsx:~534` y del parámetro en `TarjetaConstancia.jsx:~62`, y el estilo `boton`; reescribir `spec150Constancia.test.js:73-79` como «sin botón en el vacío»; revisar `spec156CifrasVivas` y `spec158`.
- CA-3 verificable: test estático por vista de pestaña que cuente `<Boton` sin `variante` o con `variante="primario"` y anote el resultado en `tasks.md`; excepciones justificadas allí (p. ej. primarios en ramas excluyentes).
