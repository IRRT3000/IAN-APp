/**
 * Cambiar el objetivo en Físico se puede deshacer (Spec 105, CA-d3) y sin perfil no hay objetivo marcado (CA-d4).
 */
import '../test-utils/setupComponentes';
import React, { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import CambioFisicoView from '../src/components/CambioFisicoView';
import * as storage from '../src/services/storage';
import * as deshacer from '../src/utils/deshacer';
import * as alertUtils from '../src/utils/alertUtils';
import * as accesibilidad from '../src/utils/accesibilidad';
import { RETARDO_TRAS_ALERTA_MS } from '../src/utils/textosIA';

const { STORAGE_KEY_PERFIL, cargarPerfilUsuario } = storage;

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

// Spec 290 (CA-8): el objetivo se elige en la hoja de la fila «Objetivo» del perfil; se aplica tras cerrarla.
const elegirObjetivo = async (nombre) => {
  await fireEvent.press(screen.getByRole('button', { name: /^Objetivo, / }));
  await fireEvent.press(screen.getByRole('radio', { name: nombre }));
  await act(async () => {
    await new Promise((resolver) => setTimeout(resolver, RETARDO_TRAS_ALERTA_MS + 10));
  });
};
const filaObjetivo = (valor) => screen.getByRole('button', { name: `Objetivo, ${valor}` });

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
    await elegirObjetivo('Ganar músculo');
    expect((await cargarPerfilUsuario()).objetivo).toBe('Volumen');
    expect(ofrecer).toHaveBeenCalledTimes(1);
    expect(ofrecer.mock.calls[0][0].texto).toContain('Ganar músculo');
    expect(filaObjetivo('Ganar músculo')).toBeTruthy();

    await act(async () => {
      await deshacer.deshacerPendiente(ofrecer.mock.results[0].value);
    });
    expect((await cargarPerfilUsuario()).objetivo).toBe('Definición');
    expect(onPerfil).toHaveBeenLastCalledWith(expect.objectContaining({ objetivo: 'Definición' }));
    expect(filaObjetivo('Bajar de peso')).toBeTruthy();
  });

  it('tocar el objetivo ya elegido no guarda ni ofrece deshacer', async () => {
    const ofrecer = jest.spyOn(deshacer, 'ofrecerDeshacer');
    const onPerfil = await montar();
    const setItem = AsyncStorage.setItem;
    setItem.mockClear();
    await elegirObjetivo('Bajar de peso');
    expect(ofrecer).not.toHaveBeenCalled();
    expect(onPerfil).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalledWith(STORAGE_KEY_PERFIL, expect.anything());
  });
});

describe('Spec 105 (revisión): texto, fallo y señal sin perfil', () => {
  it('con meta propia el aviso no dice que las metas se recalculan', async () => {
    await AsyncStorage.setItem(
      storage.STORAGE_KEY_META_NUTRICION,
      JSON.stringify({ modo: 'manual', calorias: 1640, proteinas: 120, carbohidratos: 160, grasas: 55 })
    );
    const ofrecer = jest.spyOn(deshacer, 'ofrecerDeshacer');
    await montar();
    await elegirObjetivo('Ganar músculo');
    expect(ofrecer.mock.calls[0][0].texto).toBe('Objetivo: Ganar músculo');
  });

  it('si no se guardó el objetivo pedido: alerta, sin deshacer y sin el perfil base en pantalla', async () => {
    const ofrecer = jest.spyOn(deshacer, 'ofrecerDeshacer');
    const alerta = jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
    jest.spyOn(storage, 'actualizarObjetivoPerfil').mockResolvedValue({ ...storage.PERFIL_USUARIO_BASE });
    const onPerfil = await montar();
    await elegirObjetivo('Ganar músculo');
    expect(ofrecer).not.toHaveBeenCalled();
    expect(onPerfil).not.toHaveBeenCalled();
    expect(alerta).toHaveBeenCalledWith('No se pudo cambiar el objetivo', expect.any(String));
    expect(filaObjetivo('Bajar de peso')).toBeTruthy();
  });

  it('sin perfil real, el cambio se anuncia', async () => {
    const anunciar = jest.spyOn(accesibilidad, 'anunciar').mockImplementation(() => {});
    await montar({ objetivo: 'Mantenimiento', onboardingSaltado: true, onboardingCompletado: false });
    await elegirObjetivo('Ganar músculo');
    expect(anunciar).toHaveBeenCalledWith('Objetivo Ganar músculo guardado');
  });
});

describe('CA-d4: sin perfil real', () => {
  it('ningún objetivo aparece marcado (fila «Sin elegir» y hoja sin marca)', async () => {
    await montar({ objetivo: 'Mantenimiento', onboardingSaltado: true, onboardingCompletado: false });
    await fireEvent.press(filaObjetivo('Sin elegir'));
    const chips = screen.getAllByRole('radio');
    expect(chips).toHaveLength(4);
    chips.forEach((c) => expect(c).not.toBeChecked());
  });
});
