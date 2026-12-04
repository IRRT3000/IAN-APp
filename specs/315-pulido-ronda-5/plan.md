# Plan de la Spec 315

1. **CA-1** `src/components/LiveModeModal.jsx`:
   - quitar el bloque `{Platform.OS === 'web' && !esEdicion && idxAjuste === idx ? (...) : null}` de dentro del `map` (~líneas 1784-1803);
   - pegarlo después del cierre del `map` (`})}`), antes de la pista «Toca el número de la serie…»;
   - cambiar la condición a `idxAjuste != null && series[idxAjuste]` y `idx` por `idxAjuste` en el contenido;
   - añadir un `<Text style={styles.rotuloAjusteWeb}>{`Serie ${idxAjuste + 1}`}</Text>` como primer hijo del `View`, con el estilo nuevo `rotuloAjusteWeb: { ...TOKENS.typography.caption, color: TOKENS.colors.textSecondary }`.
   - Revisar con grep los tests que fijan `ajuste-serie-web` (spec234 y spec308) y ajustarlos si dependían de su posición.
2. **CA-2** `src/components/inicio/TarjetaCheckin.jsx:161-164`:
   - cambiar el `Pulsable` por `<Boton variante="secundario" tamano="pequeno" texto="Listo" etiqueta="Listo" onPress={() => setAbierta(false)} style={styles.listo} />`, importando `Boton` si no está;
   - `styles.listo` pasa a `{ alignSelf: 'flex-end', marginTop: TOKENS.spacing.sm }`;
   - comprobar que `Pulsable` y `textoEnlace` siguen en uso antes de quitarlos;
   - revisar los tests de TarjetaCheckin (spec312 CA-4 y otros) que buscan «Listo».
3. **CA-3** `src/components/OnboardingBienvenidaModal.jsx`:
   - crear `const scrollAsistenteRef = useRef(null)` y ponerlo como `ref` del `ScrollView` (~línea 161);
   - añadir `useEffect(() => { scrollAsistenteRef.current?.scrollTo?.({ y: 0, animated: false }); }, [escena]);`.
4. **CA-4** `src/components/nutricion/HojaAnotarComida.jsx:76-85`:
   - mover `<NotaPrivacidadIA … />` después del bloque de Manual con `sinClave ? null : (...)`;
   - quitar `ultima` de ese `FilaLista`;
   - revisar los tests que fijan el orden (spec306 o spec312).
5. **CA-5** `src/components/cambioFisico/estilosParte3.js:126-127`: añadir `alignSelf: 'stretch', textAlign: 'center'` a los dos estilos.
6. **CA-6** Crear el test nuevo:
   - para CA-1, renderiza el modal en web con el foco en un campo, o lee el código si el render en web no es viable;
   - CA-2 a CA-5, con render o lectura del código como en las specs 312 y 314.
   - Anotar en `tasks.md` los tests actualizados y correr `npm run gate`.
