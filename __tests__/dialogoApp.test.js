/**
 * Spec 096: diálogo de la app en la web (CA-2 a CA-7 y B1 de la revisión).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { Alert, Platform, StyleSheet } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { mostrarAlerta } from '../src/utils/alertUtils';
import {
  indiceBotonEscape,
  indiceBotonInicial,
  pedirDialogo,
  reiniciarDialogoParaTests,
} from '../src/utils/dialogoApp';
import { crearGestorModales } from '../src/utils/gestorModales';
import { TOKENS } from '../src/theme/tokens';

// Doble de ModalAccesible: pinta los hijos si está visible y expone onRequestClose (Escape) en un botón.
// `estadoModal.montado` dice si el Modal del diálogo está montado (en RNW, montar = crear su portal).
const visibilidades = [];
const estadoModal = { montado: false, montajes: 0 };
jest.mock('../src/components/ModalAccesible', () => {
  const ReactReal = require('react');
  const { Pressable, View } = require('react-native');
  return function ModalDoble({ visible, children, onRequestClose }) {
    visibilidades.push(Boolean(visible));
    ReactReal.useEffect(() => {
      estadoModal.montado = true;
      estadoModal.montajes += 1;
      return () => {
        estadoModal.montado = false;
      };
    }, []);
    if (!visible) return null;
    return ReactReal.createElement(
      View,
      null,
      children,
      ReactReal.createElement(Pressable, { testID: 'escape', onPress: onRequestClose })
    );
  };
});

// eslint-disable-next-line import/first
import DialogoApp from '../src/components/base/DialogoApp';

const osOriginal = Platform.OS;
const esperarFrame = () => act(async () => {
  await new Promise((r) => setTimeout(r, 30));
});

const buscarEnArbol = (nodo, cumple) => {
  if (!nodo || typeof nodo !== 'object') return null;
  if (Array.isArray(nodo)) {
    for (const hijo of nodo) {
      const r = buscarEnArbol(hijo, cumple);
      if (r) return r;
    }
    return null;
  }
  if (cumple(nodo)) return nodo;
  return buscarEnArbol(nodo.children, cumple);
};

const montar = async () => {
  Platform.OS = 'web';
  await render(<DialogoApp />);
};

beforeEach(() => {
  reiniciarDialogoParaTests();
  visibilidades.length = 0;
  estadoModal.montado = false;
  estadoModal.montajes = 0;
});

afterEach(() => {
  Platform.OS = osOriginal;
  reiniciarDialogoParaTests();
  jest.restoreAllMocks();
});

describe('CA-7: funciones puras', () => {
  const cancelar = { text: 'Cancelar', style: 'cancel' };
  const eliminar = { text: 'Eliminar', style: 'destructive' };
  test('indiceBotonInicial', () => {
    expect(indiceBotonInicial([eliminar, cancelar])).toBe(1);
    expect(indiceBotonInicial([{ text: 'OK' }])).toBe(0);
    expect(indiceBotonInicial([{ text: 'A' }, { text: 'B' }, { text: 'C' }])).toBe(2);
    expect(indiceBotonInicial([])).toBe(-1);
  });
  test('indiceBotonEscape', () => {
    expect(indiceBotonEscape([cancelar, eliminar])).toBe(0);
    expect(indiceBotonEscape([{ text: 'OK' }])).toBe(0);
    expect(indiceBotonEscape([{ text: 'A' }, { text: 'B' }, { text: 'C' }])).toBe(-1);
    expect(indiceBotonEscape([])).toBe(-1);
  });
});

describe('CA-2: confirmación destructiva en la web', () => {
  test('muestra título, mensaje y botones con role alertdialog; «Eliminar» llama una vez y cierra', async () => {
    await montar();
    const onEliminar = jest.fn();
    await act(async () => {
      mostrarAlerta('Eliminar clave', '¿Seguro?', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: onEliminar },
      ]);
    });
    expect(screen.getByText('Eliminar clave')).toBeTruthy();
    expect(screen.getByText('¿Seguro?')).toBeTruthy();
    const dialogo = buscarEnArbol(screen.toJSON(), (n) => n.props?.role === 'alertdialog');
    expect(dialogo.props['aria-modal']).toBe(true);
    expect(dialogo.props['aria-labelledby']).toBeTruthy();
    expect(dialogo.props['aria-describedby']).toBeTruthy();
    const titulo = screen.getByRole('header');
    expect(titulo.props.nativeID).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Eliminar' }));
    await esperarFrame();
    expect(onEliminar).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Eliminar clave')).toBeNull();
  });

  test('«Cancelar» nunca llama al destructivo', async () => {
    await montar();
    const onEliminar = jest.fn();
    const onCancelar = jest.fn();
    await act(async () => {
      mostrarAlerta('Eliminar', '¿Seguro?', [
        { text: 'Cancelar', style: 'cancel', onPress: onCancelar },
        { text: 'Eliminar', style: 'destructive', onPress: onEliminar },
      ]);
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    await esperarFrame();
    expect(onCancelar).toHaveBeenCalledTimes(1);
    expect(onEliminar).not.toHaveBeenCalled();
  });

  test('B1: la acción corre cuando el diálogo ya se cerró', async () => {
    await montar();
    let visibleAlEjecutar = null;
    await act(async () => {
      mostrarAlerta('Descartar cambios', '¿Descartar los cambios?', [
        { text: 'Seguir editando', style: 'cancel' },
        {
          text: 'Descartar',
          style: 'destructive',
          onPress: () => {
            visibleAlEjecutar = estadoModal.montado;
          },
        },
      ]);
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Descartar' }));
    await esperarFrame();
    expect(visibleAlEjecutar).toBe(false);
  });
});

describe('Portal: el diálogo queda encima de cualquier formulario en la web', () => {
  // RNW crea el portal del Modal al montarse: si el Modal del diálogo se montara al arrancar la app,
  // su portal quedaría antes que el de un formulario abierto después y se pintaría debajo.
  test('sin aviso no monta ningún Modal; con aviso lo monta y al responder lo desmonta', async () => {
    await montar();
    expect(visibilidades).toEqual([]);
    expect(estadoModal.montado).toBe(false);
    await act(async () => {
      mostrarAlerta('Descartar cambios', '¿Descartar los cambios?', [
        { text: 'Seguir editando', style: 'cancel' },
        { text: 'Descartar', style: 'destructive' },
      ]);
    });
    expect(estadoModal.montado).toBe(true);
    expect(estadoModal.montajes).toBe(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Seguir editando' }));
    await esperarFrame();
    expect(estadoModal.montado).toBe(false);
    await act(async () => {
      mostrarAlerta('Otro', '', [{ text: 'OK' }]);
    });
    // Un aviso nuevo monta un Modal nuevo (un portal nuevo, el último de <body>).
    expect(estadoModal.montajes).toBe(2);
  });

  test('dos avisos en cola comparten el mismo Modal montado', async () => {
    await montar();
    await act(async () => {
      mostrarAlerta('Primero', '', [{ text: 'Vale' }]);
      mostrarAlerta('Segundo', '', [{ text: 'Vale' }]);
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Vale' }));
    await esperarFrame();
    expect(screen.getByText('Segundo')).toBeTruthy();
    expect(estadoModal.montajes).toBe(1);
  });
});

describe('CA-3: avisos informativos y tres botones', () => {
  test('un aviso de un botón no llama a su onPress hasta pulsarlo', async () => {
    await montar();
    const onOk = jest.fn();
    await act(async () => {
      mostrarAlerta('Listo', 'Guardado', [{ text: 'Aceptar', onPress: onOk }]);
    });
    await esperarFrame();
    expect(onOk).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Aceptar' }));
    await esperarFrame();
    expect(onOk).toHaveBeenCalledTimes(1);
  });

  test('con tres botones se ven los tres, en orden', async () => {
    await montar();
    await act(async () => {
      mostrarAlerta('Elige', '', [{ text: 'Uno' }, { text: 'Dos' }, { text: 'Tres' }]);
    });
    const nombres = screen.getAllByRole('button').map((b) => b.props.accessibilityLabel).filter(Boolean);
    expect(nombres).toEqual(['Uno', 'Dos', 'Tres']);
  });
});

describe('CA-4: Escape (requestClose)', () => {
  test('llama a cancelar', async () => {
    await montar();
    const onCancelar = jest.fn();
    const onEliminar = jest.fn();
    await act(async () => {
      mostrarAlerta('T', 'M', [
        { text: 'Eliminar', style: 'destructive', onPress: onEliminar },
        { text: 'Cancelar', style: 'cancel', onPress: onCancelar },
      ]);
    });
    await fireEvent.press(screen.getByTestId('escape'));
    await esperarFrame();
    expect(onCancelar).toHaveBeenCalledTimes(1);
    expect(onEliminar).not.toHaveBeenCalled();
  });

  test('con un único botón llama a ese', async () => {
    await montar();
    const onOk = jest.fn();
    await act(async () => {
      mostrarAlerta('T', 'M', [{ text: 'OK', onPress: onOk }]);
    });
    await fireEvent.press(screen.getByTestId('escape'));
    await esperarFrame();
    expect(onOk).toHaveBeenCalledTimes(1);
  });

  test('con dos sin cancelar no llama a ninguno y cierra', async () => {
    await montar();
    const a = jest.fn();
    const b = jest.fn();
    await act(async () => {
      mostrarAlerta('Dos', 'M', [{ text: 'A', onPress: a }, { text: 'B', onPress: b }]);
    });
    await fireEvent.press(screen.getByTestId('escape'));
    await esperarFrame();
    expect(a).not.toHaveBeenCalled();
    expect(b).not.toHaveBeenCalled();
    expect(screen.queryByText('Dos')).toBeNull();
  });
});

describe('CA-5: cola', () => {
  test('con dos avisos seguidos se ve el primero y, al responderlo, el segundo', async () => {
    await montar();
    await act(async () => {
      mostrarAlerta('Primero', '', [{ text: 'Vale' }]);
      mostrarAlerta('Segundo', '', [{ text: 'Vale' }]);
    });
    expect(screen.getByText('Primero')).toBeTruthy();
    expect(screen.queryByText('Segundo')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Vale' }));
    await esperarFrame();
    expect(screen.queryByText('Primero')).toBeNull();
    expect(screen.getByText('Segundo')).toBeTruthy();
  });

  test('un aviso pedido antes de montar el diálogo se ve al montarlo', async () => {
    pedirDialogo({ titulo: 'Antes de montar', mensaje: '', botones: [{ text: 'OK' }] });
    await montar();
    expect(screen.getByText('Antes de montar')).toBeTruthy();
  });

  test('si se desmonta antes del frame, la acción pendiente se ejecuta igual', async () => {
    Platform.OS = 'web';
    const vista = await render(<DialogoApp />);
    const onOk = jest.fn();
    await act(async () => {
      mostrarAlerta('T', 'M', [{ text: 'OK', onPress: onOk }]);
    });
    await fireEvent.press(screen.getByRole('button', { name: 'OK' }));
    await vista.unmount();
    expect(onOk).toHaveBeenCalledTimes(1);
  });
});

describe('Revisión: una acción que lanza no rompe la cola', () => {
  test('el error se traga y el siguiente aviso se ve', async () => {
    await montar();
    await act(async () => {
      mostrarAlerta('Falla', '', [
        {
          text: 'OK',
          onPress: () => {
            throw new Error('boom');
          },
        },
      ]);
      mostrarAlerta('Siguiente', '', [{ text: 'Vale' }]);
    });
    await fireEvent.press(screen.getByRole('button', { name: 'OK' }));
    await esperarFrame();
    expect(screen.getByText('Siguiente')).toBeTruthy();
  });
});

describe('CA-6: móvil', () => {
  test('Alert.alert recibe los mismos argumentos y DialogoApp no pinta nada', async () => {
    Platform.OS = 'android';
    const alerta = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const botones = [{ text: 'Cancelar', style: 'cancel' }, { text: 'Eliminar', style: 'destructive' }];
    await render(<DialogoApp />);
    mostrarAlerta('Título', 'Mensaje', botones);
    expect(alerta).toHaveBeenCalledWith('Título', 'Mensaje', botones);
    expect(screen.toJSON()).toBeNull();
  });
});

describe('CA-7: variantes y tamaño', () => {
  test('el destructivo usa danger y todos miden 44 pt o más', async () => {
    await montar();
    await act(async () => {
      mostrarAlerta('T', 'M', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Otro' },
        { text: 'Eliminar', style: 'destructive' },
      ]);
    });
    const estilo = (nombre) => {
      const boton = screen.getByRole('button', { name: nombre });
      const s = typeof boton.props.style === 'function' ? boton.props.style({ pressed: false }) : boton.props.style;
      return StyleSheet.flatten(s);
    };
    ['Cancelar', 'Otro', 'Eliminar'].forEach((n) => {
      expect(estilo(n).minHeight).toBeGreaterThanOrEqual(44);
    });
    expect(estilo('Eliminar').backgroundColor).toBe(TOKENS.colors.dangerBg);
    // Spec 286: el secundario ya no tiene borde visible (fondo surfaceInteractive).
    expect(estilo('Cancelar').backgroundColor).toBe(TOKENS.colors.surfaceInteractive);
    expect(estilo('Otro').backgroundColor).toBe(TOKENS.colors.accent);
    expect(screen.getByText('Eliminar').props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ color: TOKENS.colors.danger })])
    );
  });
});

describe('B1: gestorModales con un foco previo desconectado', () => {
  test('si el que abrió el diálogo ya no existe, el foco va al opener original', () => {
    const raiz = { setAttribute: () => {}, removeAttribute: () => {}, inert: false };
    const opener = { isConnected: true, focus: jest.fn() };
    const xDelFormulario = { isConnected: true, focus: jest.fn() };
    let activo = opener;
    const g = crearGestorModales({ obtenerRaiz: () => raiz, obtenerActivo: () => activo });
    g.abrir('formulario');
    activo = xDelFormulario;
    g.abrir('dialogo');
    g.cerrar('formulario');
    xDelFormulario.isConnected = false;
    opener.focus.mockClear();
    g.cerrar('dialogo');
    expect(xDelFormulario.focus).not.toHaveBeenCalled();
    expect(opener.focus).toHaveBeenCalledTimes(1);
  });

  test('orden normal: primero el diálogo (foco a la X) y luego el formulario (foco al opener)', () => {
    const raiz = { setAttribute: () => {}, removeAttribute: () => {}, inert: false };
    const opener = { isConnected: true, focus: jest.fn() };
    const x = { isConnected: true, focus: jest.fn() };
    let activo = opener;
    const g = crearGestorModales({ obtenerRaiz: () => raiz, obtenerActivo: () => activo });
    g.abrir('formulario');
    activo = x;
    g.abrir('dialogo');
    g.cerrar('dialogo');
    expect(x.focus).toHaveBeenCalledTimes(1);
    g.cerrar('formulario');
    expect(opener.focus).toHaveBeenCalledTimes(1);
  });
});
