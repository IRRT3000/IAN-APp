/**
 * Spec 095, CA-8: foco en el título del paso al cambiar de escena (solo web).
 */
import '../test-utils/setupComponentes';
import { renderHook } from '@testing-library/react-native';
import { enfocarNodo, useFocoTituloPaso } from '../src/components/onboarding/useFocoTituloPaso';

const crearNodo = () => {
  const atributos = {};
  return {
    focus: jest.fn(),
    setAttribute: jest.fn((k, v) => {
      atributos[k] = v;
    }),
    hasAttribute: (k) => k in atributos,
  };
};

const montar = async (props) => {
  const nodo = crearNodo();
  const refTitulo = { current: nodo };
  const r = await renderHook((p) => useFocoTituloPaso({ refTitulo, ...p }), { initialProps: props });
  return { ...r, nodo };
};

describe('useFocoTituloPaso', () => {
  test('no enfoca en el primer render', async () => {
    const { nodo } = await montar({ escena: 0, visible: true, esWeb: true });
    expect(nodo.focus).not.toHaveBeenCalled();
  });

  test('enfoca una vez al cambiar de escena, con tabindex -1 y sin desplazar', async () => {
    const { nodo, rerender } = await montar({ escena: 0, visible: true, esWeb: true });
    await rerender({ escena: 1, visible: true, esWeb: true });
    expect(nodo.focus).toHaveBeenCalledTimes(1);
    expect(nodo.focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(nodo.setAttribute).toHaveBeenCalledWith('tabindex', '-1');
    // Un render más en la misma escena no vuelve a enfocar.
    await rerender({ escena: 1, visible: true, esWeb: true });
    expect(nodo.focus).toHaveBeenCalledTimes(1);
  });

  test('no enfoca nunca con esWeb: false', async () => {
    const { nodo, rerender } = await montar({ escena: 0, visible: true, esWeb: false });
    await rerender({ escena: 1, visible: true, esWeb: false });
    await rerender({ escena: 2, visible: true, esWeb: false });
    expect(nodo.focus).not.toHaveBeenCalled();
  });

  test('al reabrir el modal, el primer render tampoco enfoca', async () => {
    const { nodo, rerender } = await montar({ escena: 3, visible: true, esWeb: true });
    await rerender({ escena: 3, visible: false, esWeb: true });
    await rerender({ escena: 0, visible: true, esWeb: true });
    expect(nodo.focus).not.toHaveBeenCalled();
  });

  test('enfocarNodo respeta un tabindex que ya existe y tolera un nodo nulo', () => {
    const nodo = crearNodo();
    nodo.setAttribute('tabindex', '0');
    nodo.setAttribute.mockClear();
    expect(enfocarNodo(nodo)).toBe(true);
    expect(nodo.setAttribute).not.toHaveBeenCalled();
    expect(enfocarNodo(null)).toBe(false);
  });
});
