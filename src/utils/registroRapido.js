/**
 * Botón «+» de registro rápido (Spec 078): qué pestaña abre cada tipo y qué formulario deja marcado.
 * La navegación de App es un solo estado `{ vista, formulario }`; estas funciones puras lo cambian.
 */
export const DESTINOS_REGISTRO = Object.freeze({
  comida: { vista: 'nutricion', formulario: 'comida' },
  entreno: { vista: 'tracker', formulario: null },
  peso: { vista: 'fisico', formulario: 'peso' },
  estudio: { vista: 'estudio', formulario: 'estudio' },
  // Spec 176 (CA-1): la sugerencia «Empezar en casa» de Inicio abre Entrenos con «Rutinas» abierto.
  planes: { vista: 'tracker', formulario: 'planes' },
});

export const ESTADO_NAVEGACION_INICIAL = Object.freeze({ vista: 'bienvenida', formulario: null });

/** Destino de un tipo de registro, o `null` si no existe. */
export const destinoDeRegistro = (tipo) =>
  Object.prototype.hasOwnProperty.call(DESTINOS_REGISTRO, tipo) ? DESTINOS_REGISTRO[tipo] : null;

/** Navegación normal: cambia de vista y borra cualquier formulario pendiente. */
export const navegarA = (estado, vista) =>
  estado?.vista === vista && estado?.formulario === null ? estado : { vista, formulario: null };

/** Desde la hoja «+»: va a la vista del tipo y marca su formulario. Con un tipo desconocido no cambia nada. */
export const registrarRapido = (estado, tipo) => {
  const destino = destinoDeRegistro(tipo);
  return destino ? { vista: destino.vista, formulario: destino.formulario } : estado;
};
