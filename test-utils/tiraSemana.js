/**
 * Spec 141: la tira de días va de lunes a domingo. Las pruebas que usan el reloj real y tocan «ayer» o «hace N
 * días» no pueden suponer que ese día está en la semana visible (un lunes, ayer cae en la anterior). Este ayudante
 * cambia de semana con las flechas hasta que el día aparece y entonces lo pulsa.
 */
import { fireEvent, screen } from '@testing-library/react-native';
import { obtenerFechaLocal } from '../src/utils/dateUtilsLocal';
import { etiquetaFecha } from '../src/utils/etiquetasFecha';
import { lunesDe } from '../src/utils/semanasNavegables';

export async function pulsarDiaEnTira(fecha) {
  const name = new RegExp(`^${etiquetaFecha(fecha, { conAnio: false })}`);
  // Un día de la semana actual se alcanza hacia delante; uno anterior, hacia atrás.
  const flecha = lunesDe(fecha) === lunesDe(obtenerFechaLocal()) ? 'Semana siguiente' : 'Semana anterior';
  for (let i = 0; i < 53 && !screen.queryByRole('radio', { name }); i += 1) {
    await fireEvent.press(screen.getByRole('button', { name: flecha }));
  }
  await fireEvent.press(screen.getByRole('radio', { name }));
}
