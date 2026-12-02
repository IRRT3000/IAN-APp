/**
 * Textos del análisis de comida por foto sin jerga (Spec 060, RF-2), cubiertos por la Spec 067 (RF-3).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import * as gemini from '../src/services/gemini';
import * as sonidos from '../src/services/sonidos';
import ModalAnalisisComida from '../src/components/ModalAnalisisComida';

afterEach(() => {
  jest.restoreAllMocks();
});

const renderModal = () =>
  render(
    <ModalAnalisisComida
      visible
      fotoUri="file:///cache/a.jpg"
      fotoBase64="QUJD"
      tipoComida="Snack"
      perfilUsuario={{}}
      onCerrar={jest.fn()}
      onGuardar={jest.fn()}
      onCambiarFoto={jest.fn()}
    />
  );

test('muestra el progreso en lenguaje llano y la revisión con «MACROS ESTIMADOS»', async () => {
  jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
  let resolver;
  jest.spyOn(gemini, 'analizarComidaConGemini').mockImplementation(
    () =>
      new Promise((r) => {
        resolver = r;
      })
  );
  await renderModal();
  // La pulsación se espera al final: RNTL 14 espera la promesa del manejador y el análisis
  // queda pendiente a propósito para ver el texto de progreso.
  const pulsado = fireEvent.press(screen.getByLabelText('Analizar con IA'));
  await new Promise((r) => setTimeout(r, 0));
  expect(screen.getByText('Analizando la foto con Gemini…')).toBeTruthy();
  expect(screen.queryByText(/multimodal|Gemini Vision/)).toBeNull();

  resolver({ nombre: 'Manzana', calorias: 95, proteinas: 0.5, carbohidratos: 25, grasas: 0.3, detalles: '' });
  await pulsado;
  expect(screen.getByText('Macros estimados (puedes corregirlos)')).toBeTruthy();
  expect(screen.queryByText(/MACRONUTRIENTES/)).toBeNull();
});
