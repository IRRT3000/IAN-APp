# Tareas — Spec 056
- [x] T1 Sustituciones en los cinco archivos (RF-1, RF-2)
- [x] T2 Test `escala4pt` (CA-1)
- [x] T3 Snapshots (CA-2) y `npm run gate` (CA-3)
- [x] T4 Revisión de código (Opus)
- [x] T5 Emulador (CA-4)
- [x] T6 `MEMORY.md`

## Inventario real (antes de cambiar nada)
Valores de espaciado fuera de escala encontrados con la tabla del plan (pares e impares). En total son 93: 78 pares y 15 impares.

| Archivo | Total | Pares | Impares |
|---|---|---|---|
| `PanelConfiguracionLateral.jsx` (incluye los dos estilos en línea `marginRight: 6` y `marginLeft: 6`) | 26 | 24 | 2 (7, 5) |
| `onboarding/estilosParte1.js` | 24 | 21 | 3 (5, 3, 15) |
| `onboarding/estilosParte2.js` | 14 | 9 | 5 (5, 5, 15, 5, 15) |
| `onboarding/estilosParte3.js` | 13 | 9 | 4 (3, 5, 5, 3) |
| `cambioFisico/estilosParte2.js` | 16 | 15 | 1 (3) |

No había valores negativos ni valores calculados afectados. Las cifras de la spec (39, 25, 18, 10 y 19) eran aproximadas.

## Alturas fijas (revisadas antes de cambiar)
Se revisaron todos los bloques con `height` numérico fijo de los cinco archivos. Ocho de ellos tienen espaciado que cambia, pero en todos es un margen exterior (`marginTop`, `marginBottom` o `marginRight`), que no reduce el espacio interior:
- `miniaturaTarjeta`;
- `heroEmblemWrapper`;
- `celebEmblemContainer`;
- `iconoPasaporteCirculo`;
- `botonGuardar`;
- `botonEliminar`;
- `iconoAiStudioCirculo`;
- `iconoEscudoSeguridad`;
- `primaryCtaButton` (`onboarding/estilosParte3.js`, `height: ctaHeight`): su `gap` horizontal pasa de 10 a 12 en fila, así que no cambia la altura.

Ningún bloque con altura fija tiene relleno vertical fuera de escala, ni siquiera `height: 34` (`estilosParte1`) ni `height: 30` (`estilosParte2`). Por eso el test no tiene excepciones.

## Snapshots
Se regeneraron solo `caracterizacionOnboarding` (11 de 14 instantáneas en las dos suites cambiaron) y `caracterizacionCambioFisico`. El diff tiene 163 líneas añadidas y 163 quitadas, todas de propiedades de espaciado.

## Cierre
- Revisión de código (Opus): CODIGO_APROBADO. Las 93 sustituciones se comprobaron una a una. MENOR: el test no ve valores dentro de ternarios o de `Platform.select`; hoy no hay ninguno en los cinco archivos.
- Emulador: capturas antes y después a 100 % y 130 % en `specs/037-rediseno-ui/capturas/fase17/`. No se corta ni se solapa nada nuevo. El badge «HARDWARE-BACKED» de Configuración ya se desbordaba antes de esta spec (también a 100 %); se trata en la Spec 057. Onboarding cerrado sin guardar y letra en 1.0.
