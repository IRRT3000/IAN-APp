/** Textos del ánimo y del sueño (Specs 088 y 090). Aquí y no en la tarjeta: así el mapa de calor no la carga. */
export const ETIQUETAS_ANIMO = ['Muy mal', 'Mal', 'Normal', 'Bien', 'Muy bien'];

export const textoSueno = (h) => `${String(h).replace('.', ',')} h`;

/** Spec 264 (CA-5): el ánimo viaja a la IA como frase hecha, nunca como número ni etiqueta suelta. */
export const FRASES_ANIMO_IA = ['te sentiste muy mal', 'te sentiste mal', 'te sentiste normal', 'te sentiste bien', 'te sentiste muy bien'];
export const REGLA_ANIMO_CON_PALABRAS =
  'Habla del ánimo con palabras, como en los datos (por ejemplo, «te sentiste mal»); nunca como número ni como «un ánimo bien».';
