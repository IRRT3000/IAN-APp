# Spec 262: pulido de textos y formatos antes del lanzamiento

## Por qué
Detalles menores de la ronda de testers del 2026-12-02 (Andrés, Lupita, Mariana) que restan confianza.

## Qué cambia y criterios de aceptación
- CA-1 (sin red): `textoProgresoGemini` con `motivo` de red (`RED`/`SATURACION` causada por falta de conexión; usar el dato que ya trae el evento de reintento) dice «Sin conexión, reintentando (n/2)…» y nunca «Gemini está saturado». Si el evento no distingue la red, añadir el `status` al evento en `ejecutarConFailover`.
- CA-2 (jerga): ninguna pantalla muestra el nombre del modelo («gemini-3.5-flash-lite»); hoy sale en `ResumenEstudioCard.jsx:509` y donde más lo encuentre un grep de `modeloUsado` en componentes. El dato se sigue guardando.
- CA-3 (clave): en la web los textos de la clave de Gemini dicen «en este navegador» (al guardar y en la explicación); en el teléfono siguen diciendo «almacenamiento seguro de tu teléfono» (`PanelConfiguracionLateral.jsx` ~358 y ~1073).
- CA-4 (respaldo): el archivo se llama `respaldo-ixn-AAAA-MM-DD.json`; la limpieza de temporales borra los dos prefijos (viejo y nuevo) y la importación acepta cualquier nombre como hoy.
- CA-5 (análisis de entreno): el panel del análisis de sesión tiene un solo «Cerrar»; «Volver a analizar» cabe sin cortarse a 412 px y a 360 px (si no cabe en la fila, las acciones bajan de línea).
- CA-6 (fechas en Físico): la lista de Físico nunca muestra «AAAA-MM-DD»; la fecha sale como en el resto de la app («lun 7 dic · 07:36»).
- CA-7 (comas): en la tarjeta de foto (compartir) y en Físico los decimales salen con coma (`formatearDecimal`), no con punto; las cifras de kg de más de 999 se escriben igual en toda la app (mismo formateador con separador de miles) en la tarjeta de rutina terminada y en el análisis de sesión.
- CA-8 (alta): en el paso de fecha de nacimiento no queda una raya «—» suelta bajo «mm»; la ficha de perfil no muestra «Experiencia: Recién iniciado» antes de que se haya preguntado la experiencia (sin dato, la fila no aparece).
- CA-9: los tests existentes siguen en verde.
