/**
 * Spec 096, CA-8: hook de confirmar antes de descartar.
 */
import '../test-utils/setupComponentes';
import { act, renderHook } from '@testing-library/react-native';
import { mostrarAlerta } from '../src/utils/alertUtils';
import { TEXTOS_DESCARTE, useConfirmarDescarte } from '../src/utils/useConfirmarDescarte';

jest.mock('../src/utils/alertUtils', () => ({ mostrarAlerta: jest.fn() }));

beforeEach(() => jest.clearAllMocks());

const montar = async (hayCambios, onCerrar) => {
  const { result } = await renderHook(() => useConfirmarDescarte({ hayCambios, onCerrar }));
  return result.current;
};

describe('useConfirmarDescarte (CA-8)', () => {
  test('sin cambios cierra sin alerta', async () => {
    const onCerrar = jest.fn();
    const pedirCierre = await montar(false, onCerrar);
    await act(async () => pedirCierre());
    expect(onCerrar).toHaveBeenCalledTimes(1);
    expect(mostrarAlerta).not.toHaveBeenCalled();
  });

  test('con cambios pregunta con los textos de Live Mode y no cierra', async () => {
    const onCerrar = jest.fn();
    const pedirCierre = await montar(true, onCerrar);
    await act(async () => pedirCierre());
    expect(onCerrar).not.toHaveBeenCalled();
    expect(mostrarAlerta).toHaveBeenCalledWith('Descartar cambios', '¿Descartar los cambios?', [
      { text: 'Seguir editando', style: 'cancel', onPress: expect.any(Function) },
      { text: 'Descartar', style: 'destructive', onPress: expect.any(Function) },
    ]);
    expect(TEXTOS_DESCARTE).toEqual({
      titulo: 'Descartar cambios',
      mensaje: '¿Descartar los cambios?',
      seguir: 'Seguir editando',
      descartar: 'Descartar',
    });
  });

  test('«Descartar» cierra una vez y «Seguir editando» no cierra', async () => {
    const onCerrar = jest.fn();
    const pedirCierre = await montar(true, onCerrar);
    await act(async () => pedirCierre());
    const [seguir, descartar] = mostrarAlerta.mock.calls[0][2];
    seguir.onPress?.();
    expect(onCerrar).not.toHaveBeenCalled();
    descartar.onPress();
    expect(onCerrar).toHaveBeenCalledTimes(1);
  });

  test('un doble Escape o doble toque en la X abre una sola pregunta hasta que se responde', async () => {
    const onCerrar = jest.fn();
    const pedirCierre = await montar(true, onCerrar);
    await act(async () => {
      pedirCierre();
      pedirCierre();
    });
    expect(mostrarAlerta).toHaveBeenCalledTimes(1);
    const [seguir] = mostrarAlerta.mock.calls[0][2];
    seguir.onPress();
    await act(async () => pedirCierre());
    expect(mostrarAlerta).toHaveBeenCalledTimes(2);
    const [, descartar] = mostrarAlerta.mock.calls[1][2];
    descartar.onPress();
    expect(onCerrar).toHaveBeenCalledTimes(1);
  });
});
