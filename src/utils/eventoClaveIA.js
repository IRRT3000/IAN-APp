/**
 * Spec 115 (RF-1, B3): aviso de «cambió la clave de Gemini». Módulo hoja, sin imports de la app.
 * `apiKeyStorage` lo emite al guardar o borrar la clave (también en «Borrar todo»); `useClaveIA` escucha.
 * Nunca viaja el valor de la clave: el aviso no lleva datos.
 */
const oyentes = new Set();

export const avisarCambioClave = () => {
  oyentes.forEach((fn) => {
    try {
      fn();
    } catch {
      // Un oyente roto no impide avisar a los demás.
    }
  });
};

export const suscribirCambioClave = (fn) => {
  oyentes.add(fn);
  return () => {
    oyentes.delete(fn);
  };
};
