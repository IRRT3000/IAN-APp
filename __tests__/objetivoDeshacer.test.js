/**
 * Cambiar el objetivo en Físico se puede deshacer (Spec 105, CA-d3) y sin perfil no hay objetivo marcado (CA-d4).
 */
import '../test-utils/setupComponentes';
import React, { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import CambioFisicoView from '../src/components/CambioFisicoView';
import { STORAGE_KEY_PERFIL, cargarPerfilUsuario } from '../src/services/storage';
import * as deshacer from '../src/utils/deshacer';

const PERFIL = {
  nombre: 'Marta',
  sexo: 'Mujer',
  fechaNacimiento: '1980-05-10',
  alturaCm: 165,
  pesoKgBase: 82,
  fechaInicioEntreno: '2024-02-01',
  objetivo: 'Definición',
  onboardingCompletado: true,
};

function Envoltorio({ perfilInicial, onPerfil }) {
  const [perfil, setPerfil] = useState(perfilInicial);
  return (
    <CambioFisicoView
      cambiosExternos={[]}
      entrenamientosHoy={[]}
      comidasHoy={[]}
      perfilExterno={perfil}
      perfilUsuario={perfil}
      onPerfilActualizado={(p) => {
        onPerfil(p);
        setPerfil(p);
      }}
    />
  );
}

const montar = async (perfil = PERFIL, onPerfil = jest.fn()) => {
  await AsyncStorage.setItem(STORAGE_KEY_PERFIL, JSON.stringify(perfil));
  await render(<Envoltorio perfilInicial={perfil} onPerfil={onPerfil} />);
  await act(async () => {});
  return onPerfil;
};

beforeEach(async () => {
  await AsyncStorage.clear();
  deshacer.reiniciarDeshacerParaTests();
});
afterEach(() => {
  jest.restoreAllMocks();
});

describe('CA-d3: objetivo con Deshacer', () => {
  it('cambiar a Volumen guarda y ofrece deshacer; deshacer vuelve a Definición', async () => {
    const ofrecer = jest.spyOn(deshacer, 'ofrecerDeshacer');
    const onPerfil = await montar();
    await fireEvent.press(screen.getByRole('radio', { name: 'Objetivo Volumen' }));
    await act(async () => {});
    expect((await cargarPerfilUsuario()).objetivo).toBe('Volumen');
    expect(ofrecer).toHaveBeenCalledTimes(1);
    expect(ofrecer.mock.calls[0][0].texto).toContain('Volumen');
    expect(screen.getByRole('radio', { name: 'Objetivo Volumen' })).toBeChecked();

    await act(async () => {
      await deshacer.deshacerPendiente(ofrecer.mock.results[0].value);
    });
    expect((await cargarPerfilUsuario()).objetivo).toBe('Definición');
    expect(onPerfil).toHaveBeenLastCalledWith(expect.objectContaining({ objetivo: 'Definición' }));
    expect(screen.getByRole('radio', { name: 'Objetivo Definición' })).toBeChecked();
  });

  it('tocar el objetivo ya elegido no guarda ni ofrece deshacer', async () => {
    const ofrecer = jest.spyOn(deshacer, 'ofrecerDeshacer');
    const onPerfil = await montar();
    const setItem = AsyncStorage.setItem;
    setItem.mockClear();
    await fireEvent.press(screen.getByRole('radio', { name: 'Objetivo Definición' }));
    await act(async () => {});
    expect(ofrecer).not.toHaveBeenCalled();
    expect(onPerfil).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalledWith(STORAGE_KEY_PERFIL, expect.anything());
  });
});

describe('CA-d4: sin perfil real', () => {
  it('ningún chip de objetivo aparece marcado', async () => {
    await montar({ objetivo: 'Mantenimiento', onboardingSaltado: true, onboardingCompletado: false });
    const chips = screen.getAllByRole('radio').filter((r) => /^Objetivo /.test(r.props.accessibilityLabel || ''));
    expect(chips.length).toBeGreaterThan(0);
    chips.forEach((c) => expect(c).not.toBeChecked());
  });
});
