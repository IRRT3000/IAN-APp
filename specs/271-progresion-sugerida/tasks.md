# Tareas Spec 271
- [x] Correr los tests del modal de progreso antes de tocarlo (`progresoEjercicioUI`, `spec124Modal`, `spec124IA`, `spec260`, `spec268`, `spec112LenguajeClaroUI`, `spec151Records`, `notaEnProgreso`, `spec114PequenosPedidos`, `heatmapV2`, más `spec126Arreglos`, `cardio`, `cardioUI` y `objetivoSerie`): 14 suites, 220 tests en verde antes y después de tocar el modal
- [x] `src/utils/progresionSugerida.js`: sesiones, limpieza de datos raros, modo, objetivo de rutina, incremento con tope del 5 %, descarga, regla de menores y `decidirProgresion` (CA-1 a CA-10)
- [x] `textoProgresion` con los textos fijos y el pie (CA-11)
- [x] `TarjetaProximaSesion.jsx` con lectura de rutinas y estilos de tokens (CA-12)
- [x] `ModalProgresoEjercicio.jsx`: prop `perfil` opcional y tarjeta sobre «Sesiones» (CA-12)
- [x] `EntrenamientosView.jsx`: pasar `perfil={perfilUsuario}` (CA-12)
- [x] Tests `__tests__/spec271.test.js` (CA-1 a CA-13, 42 casos) y un caso nuevo en `progresoEjercicioUI` (perfil adulto desde `EntrenamientosView` → «Próxima vez: 82,5 kg × 8, 8, 8»)
- [ ] (pendiente, sesión principal) Revisión visual en la web a 320 px y con «Más grande»
- [ ] (pendiente, sesión principal) `npm run gate` una vez al final (CA-14)

## Hecho y desviaciones (implementación)
- Correcciones tras la revisión aplicadas: descarga por bajada con una sola definición (4 sesiones o más, las 4 últimas bajando estrictamente; constante `SESIONES_BAJADA`), `asistida` con `seriesCompletasDeRegistro`, `objetivoDeRutina` con `series: null` si no es entero > 0, test de integración desde `EntrenamientosView`, convivencia con «Explicar mi progreso», récords y «Sesiones», y «18 años justos» con fecha de referencia explícita.
- `spec.md` alineado: regla 5 y CA-5 (definición única de la bajada) y CA-14 (salvo una consulta que choque, anotada aquí).
- Ningún test existente cambió; solo se añadió un caso a `progresoEjercicioUI`. Ningún snapshot cambió.
- Desviación: si el 90 % redondeado al escalón da 0 kg (pesos muy bajos, p. ej. 2 kg en barra), no se sugiere descarga y la regla sigue con el resto del orden. La spec no cubría ese caso.
- Detalles no fijados por la spec: el objetivo de series sin rutina se toma de la última sesión y vale para todas; una sesión con menos series que el objetivo nombra como corta la serie que falta (p. ej. «serie 4»); `motivo` lleva siempre `codigo`, `ignoradas` y `limitadoPorEdad`, y `soloPrimera` en «subir repeticiones». Las sesiones solo con calentamientos no cuentan como ignoradas.
- Porqués fijos añadidos (sin 1RM, lesiones, medicamentos ni suplementos): «Completaste todas las series en tus 2 últimas sesiones.», «Completaste todas las series la última vez.», «Con este peso, el siguiente escalón sería demasiado grande: antes suma repeticiones.», «Llevas 3 sesiones sin superar tu mejor marca.», «Tu peso máximo bajó en cada una de tus 4 últimas sesiones.», «La última vez usaste ayuda en alguna serie.», «Ya llegas al máximo de repeticiones que sugerimos.» y, en pocos datos con sesiones ignoradas, «No conté N sesiones con datos fuera de lo normal.».

## Notas para Ian
- Pueden convivir tres consejos distintos (tarjeta nueva, «Explicar mi progreso» y «Subir a X kg» de Live Mode). Unificarlos sería otra spec.
- Sin fecha de nacimiento o sin alta completa se trata a la persona como menor (nunca «subir peso»).
