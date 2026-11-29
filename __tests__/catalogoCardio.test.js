/**
 * Buscar cardio en «Empezar ejercicio» lleva a cardio (Spec 105, CA-f3 de UI) y minutos con «Ej. 30» (CA-f4).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import CatalogoEjerciciosModal from '../src/components/CatalogoEjerciciosModal';
import ModalCardio from '../src/components/entrenamientos/ModalCardio';
import { obtenerFechaLocal } from '../src/utils/dateUtilsLocal';

jest.mock('../src/components/MiniaturaEjercicio', () => () => null);

const montarCatalogo = async (props = {}) => {
  await render(
    <CatalogoEjerciciosModal visible onCerrar={jest.fn()} onSeleccionarEjercicio={jest.fn()} {...props} />
  );
};

describe('CA-f3: catálogo', () => {
  test('buscar «caminar» ofrece registrarlo como cardio y lo pasa a onRegistrarCardio', async () => {
    const onRegistrarCardio = jest.fn();
    await montarCatalogo({ onRegistrarCardio });
    expect(screen.queryByRole('button', { name: /como cardio$/ })).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('Buscar ejercicio o implemento'), 'caminar');
    await fireEvent.press(screen.getByRole('button', { name: 'Registrar «Caminar» como cardio' }));
    expect(onRegistrarCardio).toHaveBeenCalledWith('caminar');
  });

  test('«Natación» ofrece «Nadar»; «press» no ofrece cardio', async () => {
    await montarCatalogo({ onRegistrarCardio: jest.fn() });
    const buscar = screen.getByLabelText('Buscar ejercicio o implemento');
    await fireEvent.changeText(buscar, 'Natación');
    expect(screen.getByRole('button', { name: 'Registrar «Nadar» como cardio' })).toBeTruthy();
    await fireEvent.changeText(buscar, 'press');
    expect(screen.queryByRole('button', { name: /como cardio$/ })).toBeNull();
  });

  test('sin onRegistrarCardio no sale el botón y «Crear como ejercicio» sigue disponible', async () => {
    await montarCatalogo();
    await fireEvent.changeText(screen.getByLabelText('Buscar ejercicio o implemento'), 'caminar');
    expect(screen.queryByRole('button', { name: /como cardio$/ })).toBeNull();
    expect(screen.getByText(/como nuevo ejercicio/)).toBeTruthy();
  });
});

describe('CA-f3 y CA-f4: ModalCardio', () => {
  const montarCardio = (props = {}) =>
    render(<ModalCardio visible fecha={obtenerFechaLocal()} onGuardado={jest.fn()} onCerrar={jest.fn()} {...props} />);

  test('con actividadInicial «nadar» entra con Nadar marcado', async () => {
    await montarCardio({ actividadInicial: 'nadar' });
    expect(screen.getByRole('radio', { name: 'Nadar' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Caminar' })).not.toBeChecked();
  });

  test('el campo de minutos muestra «Ej. 30»', async () => {
    await montarCardio();
    expect(screen.getByLabelText('Minutos, obligatorio').props.placeholder).toBe('Ej. 30');
  });
});
