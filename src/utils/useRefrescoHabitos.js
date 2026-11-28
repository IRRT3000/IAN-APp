/**
 * Spec 077 (RF-7): recalcula el mapa de calor cuando alguien avisa que cambiaron agua, metas o perfil.
 */
import { useEffect } from 'react';
import { suscribirCambioHabitos } from './avisoHabitos';

export function useRefrescoHabitos(refrescar) {
  useEffect(
    () =>
      suscribirCambioHabitos(() => {
        Promise.resolve()
          .then(() => refrescar())
          .catch((error) => console.error('Error al refrescar el mapa de calor:', error));
      }),
    [refrescar]
  );
}
