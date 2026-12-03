/**
 * Spec 162: esqueletos en las cargas de contenido.
 * CA-1 Estudio, CA-2 análisis de comida, CA-3 análisis físico, CA-4 texto para el lector, CA-5 sin spinners grandes.
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import EstudioConCrono from '../test-utils/EstudioConCrono';
import ModalAnalisisComida from '../src/components/ModalAnalisisComida';
import CambioFisicoView from '../src/components/CambioFisicoView';
import { FORMAS_ESQUELETO } from '../src/components/base/Esqueleto';
import * as gemini from '../src/services/gemini';
import * as sonidos from '../src/services/sonidos';
import { PERFIL_USUARIO_BASE } from '../src/services/storage';
import * as alertUtils from '../src/utils/alertUtils';

jest.mock('../src/components/SesionEstudioModal', () => () => null);
jest.mock('../src/components/GestionMateriasModal', () => () => null);
jest.mock('../src/components/DetalleSesionEstudioModal', () => () => null);
jest.mock('../src/components/heatmap/MonthBlock', () => () => null);
jest.mock('../src/services/apiKeyStorage', () => ({
  ...jest.requireActual('../src/services/apiKeyStorage'),
  cargarApiKeyGemini: jest.fn(() => Promise.resolve('CLAVE_DE_PRUEBA_1234567890abcdef')),
}));
jest.mock('react-native-gesture-handler', () => {
  const React = require('react');
  const encadenable = () => new Proxy({}, { get: () => () => encadenable() });
  return {
    GestureHandlerRootView: ({ children, style }) => React.createElement(require('react-native').View, { style }, children),
    GestureDetector: ({ children }) => children,
    Gesture: { Pan: encadenable, Tap: encadenable },
  };
});

const OCULTOS = { includeHiddenElements: true };

const listar = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const ruta = path.join(dir, e.name);
    if (e.isDirectory()) return listar(ruta);
    return /\.(js|jsx)$/.test(e.name) ? [ruta] : [];
  });

beforeEach(async () => {
  await AsyncStorage.clear();
  gemini.__reiniciarEstadoGeminiParaTests();
});
afterEach(() => {
  jest.restoreAllMocks();
});

describe('Spec 162', () => {
  test('formas nuevas: `lista` (3 bloques de 72 px) y `comida` (gruesa + 3 finas)', () => {
    expect(FORMAS_ESQUELETO.lista).toEqual([{ t: 'b', alto: 72 }, { t: 'b', alto: 72 }, { t: 'b', alto: 72 }]);
    expect(FORMAS_ESQUELETO.comida.map((p) => p.t)).toEqual(['g', 'f', 'f', 'f']);
  });

  test('CA-1 y CA-4: Estudio cargando muestra el esqueleto y un texto para el lector', async () => {
    await render(
      <EstudioConCrono
        sesionesExternas={[]}
        materiasExternas={[]}
        datosCargados={false}
        onSesionesActualizadas={jest.fn()}
        onMateriasActualizadas={jest.fn()}
      />,
    );
    await act(async () => {});
    expect(screen.getByTestId('esqueleto-estudio', OCULTOS)).toBeTruthy();
    expect(screen.getByText('Cargando sesiones')).toBeTruthy();
    expect(screen.queryByText('Cargando sesiones de estudio...')).toBeNull();
  });

  test('CA-2: el análisis de comida mantiene sus textos y cambia el spinner por el esqueleto', async () => {
    jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
    let fallar;
    jest.spyOn(gemini, 'analizarComidaConGemini').mockImplementation(
      () =>
        new Promise((_, rechazar) => {
          fallar = rechazar;
        }),
    );
    await render(
      <ModalAnalisisComida
        visible
        fotoUri="file:///cache/a.jpg"
        fotoBase64="QUJD"
        tipoComida="Snack"
        perfilUsuario={{}}
        onCerrar={jest.fn()}
        onGuardar={jest.fn()}
        onCambiarFoto={jest.fn()}
      />,
    );
    // Se espera al final: RNTL espera la promesa del manejador y el análisis queda pendiente a propósito.
    const pulsado = fireEvent.press(screen.getByLabelText('Analizar con IA'));
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.getByText('Desglosando nutrientes')).toBeTruthy();
    expect(screen.getByTestId('esqueleto-comida', OCULTOS)).toBeTruthy();
    expect(JSON.stringify(screen.toJSON())).not.toContain('"type":"ActivityIndicator"');
    fallar(new Error('fin de la prueba'));
    await pulsado;
  });

  test('CA-3: el análisis físico mantiene sus textos y muestra el esqueleto', async () => {
    jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
    jest.spyOn(ImagePicker, 'launchImageLibraryAsync').mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file://foto.jpg', base64: 'QUJD' }],
    });
    let fallar;
    jest.spyOn(gemini, 'analizarCambioFisicoConGemini').mockImplementation(
      () =>
        new Promise((_, rechazar) => {
          fallar = rechazar;
        }),
    );
    await render(
      <CambioFisicoView
        cambiosExternos={[]}
        entrenamientosHoy={[]}
        comidasHoy={[]}
        perfilExterno={{ ...PERFIL_USUARIO_BASE }}
        perfilUsuario={{ ...PERFIL_USUARIO_BASE }}
        onCompletarPerfil={jest.fn()}
      />,
    );
    await act(async () => {});
    // Spec 290 (CA-6): «Nuevas» pregunta Cámara o Galería en el teléfono.
    const alerta = jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
    await fireEvent.press(screen.getByRole('button', { name: 'Nuevas fotos de progreso' }));
    await act(async () => {
      await alerta.mock.calls[0][2].find((b) => b.text === 'Galería').onPress();
    });
    alerta.mockRestore();
    await fireEvent.press(await screen.findByRole('button', { name: 'Continuar a báscula y hora' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Ajustar peso +1 kilogramos' }));
    const pulsado = fireEvent.press(screen.getByRole('button', { name: 'Analizar con Gemini' }));
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.getByTestId('esqueleto-fisico', OCULTOS)).toBeTruthy();
    expect(screen.getByText('Analizando cambio físico y balance del día...')).toBeTruthy();
    fallar(new Error('fin de la prueba'));
    await pulsado;
  });

  test('CA-5: ningún ActivityIndicator grande en src/', () => {
    const conGrande = listar(path.resolve('src')).filter((f) =>
      /<ActivityIndicator[^>]*size=["{']*large/.test(fs.readFileSync(f, 'utf8')),
    );
    expect(conGrande).toEqual([]);
  });
});
