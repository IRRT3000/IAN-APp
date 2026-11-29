/**
 * Spec 114 (B1): `useCronometroEstudio` vive en App y llega a `EstudioView` por la prop `crono`.
 * En los tests, este host hace de App: llama al hook (respeta el `AppState` simulado) y pasa `crono`.
 * Desmontar el host equivale a cerrar la app.
 */
import React from 'react';
import EstudioView from '../src/components/EstudioView';
import { useCronometroEstudio } from '../src/utils/useCronometroEstudio';

export default function EstudioConCrono(props) {
  const crono = useCronometroEstudio();
  return <EstudioView {...props} crono={crono} />;
}
