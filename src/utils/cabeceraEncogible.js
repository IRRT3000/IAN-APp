/**
 * Spec 287: cabecera que se encoge al bajar. El título grande va dentro de la lista y, cuando sale
 * de la vista, aparece una barra compacta fija (`base/BarraCompacta`).
 */
import { useCallback, useState } from 'react';

// Título `title1` (36) + subtítulo (20) + margen ≈ 64.
export const UMBRAL_CABECERA = 64;

export const debeCompactar = (y, umbral = UMBRAL_CABECERA) => Number(y) > umbral;

export function useCabeceraEncogible(umbral = UMBRAL_CABECERA) {
  const [compacta, setCompacta] = useState(false);
  const onScroll = useCallback(
    (e) => {
      const c = debeCompactar(e?.nativeEvent?.contentOffset?.y ?? 0, umbral);
      setCompacta((prev) => (prev === c ? prev : c));
    },
    [umbral],
  );
  const reiniciar = useCallback(() => setCompacta(false), []);
  return { compacta, onScroll, reiniciar };
}
