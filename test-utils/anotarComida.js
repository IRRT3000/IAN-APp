/**
 * Spec 293 (CA-7): Foto, Galería y Manual viven en la hoja «Anotar comida» de la barra fija. La hoja se cierra y la
 * opción arranca tras `RETARDO_TRAS_ALERTA_MS`. Estos ayudantes abren la hoja, pulsan una opción y esperan ese
 * retardo (con el reloj real o con el falso).
 */
import { act, fireEvent, screen } from '@testing-library/react-native';
import { RETARDO_TRAS_ALERTA_MS } from '../src/utils/textosIA';

const relojFalso = () => typeof setTimeout.clock === 'object' || jest.isMockFunction(setTimeout);

export async function esperarTrasHoja() {
  await act(async () => {
    if (relojFalso()) jest.advanceTimersByTime(RETARDO_TRAS_ALERTA_MS + 10);
    else await new Promise((r) => setTimeout(r, RETARDO_TRAS_ALERTA_MS + 10));
  });
}

export async function abrirHojaAnotar() {
  await fireEvent.press(screen.getByRole('button', { name: 'Anotar comida' }));
}

/** Abre la hoja, pulsa la opción con ese nombre accesible y espera a que arranque. */
export async function elegirEnHojaAnotar(nombre) {
  await abrirHojaAnotar();
  await fireEvent.press(screen.getByRole('button', { name: nombre }));
  await esperarTrasHoja();
}
