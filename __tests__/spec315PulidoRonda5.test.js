/**
 * Spec 315: pulido de la ronda 5 (CA-1 a CA-5).
 * Render del modo en vivo en web; lectura del código para el check-in, el alta, la hoja «Anotar comida» y los estilos
 * del historial de Físico.
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import LiveModeModal from '../src/components/LiveModeModal';
import { estilosParte3 } from '../src/components/cambioFisico/estilosParte3';
import { TOKENS } from '../src/theme/tokens';

jest.mock('../src/components/CalculadoraPesoModal', () => () => null);

const leer = (relativo) => fs.readFileSync(path.resolve(relativo), 'utf8');

describe('CA-1: en la web, los ± de la serie enfocada van una sola vez bajo la lista', () => {
  const BANCA = { id: 'e1', nombre: 'Press de banca', grupoMuscular: 'Pecho', implemento: 'Barra' };
  const RUTINA = { id: 'r1', nombre: 'Prueba', indice: 0, ejercicios: [{ nombre: 'Press de banca', series: 3, repeticiones: 8 }] };
  const peso = (n) => screen.getByLabelText(`Peso en kilogramos, serie ${n}`);
  const original = Platform.OS;
  beforeEach(async () => {
    await AsyncStorage.clear();
    Platform.OS = 'web';
  });
  afterEach(() => {
    Platform.OS = original;
  });

  test('bloque tras la última serie, con rótulo «Serie N»; las filas no se mueven al cambiar de foco', async () => {
    await render(<LiveModeModal visible ejercicioActivo={BANCA} rutinaEnCurso={RUTINA} onTerminarEjercicio={jest.fn()} onDescartarEjercicio={jest.fn()} />);
    await screen.findByLabelText('Peso en kilogramos, serie 1');
    await act(async () => {});
    await fireEvent(peso(1), 'focus');
    expect(screen.getAllByTestId('ajuste-serie-web')).toHaveLength(1);
    const rotulo = screen.getByText('Serie 1');
    expect(rotulo.props.style).toEqual(expect.objectContaining({ color: TOKENS.colors.textSecondary, fontSize: TOKENS.typography.caption.fontSize }));
    const antes = JSON.stringify(screen.toJSON());
    expect(antes.indexOf('ajuste-serie-web')).toBeGreaterThan(antes.indexOf('Peso en kilogramos, serie 3'));
    // Entre la fila 1 y la 3 no hay ningún ±: enfocar otra serie no mete nada entre filas.
    const entreFilas = (json) => json.slice(json.indexOf('Peso en kilogramos, serie 1'), json.indexOf('Peso en kilogramos, serie 3'));
    expect(entreFilas(antes)).not.toMatch(/sumar a la serie|ajuste-serie-web/);

    await fireEvent(peso(2), 'focus');
    expect(screen.getAllByTestId('ajuste-serie-web')).toHaveLength(1);
    expect(screen.getByText('Serie 2')).toBeTruthy();
    expect(screen.getByRole('button', { name: /^\+2,5\s+kg: sumar a la serie 2$/ })).toBeTruthy();
    const despues = JSON.stringify(screen.toJSON());
    expect(entreFilas(despues)).not.toMatch(/sumar a la serie|ajuste-serie-web/);
    expect(despues.indexOf('ajuste-serie-web')).toBeGreaterThan(despues.indexOf('Peso en kilogramos, serie 3'));
  });
});

describe('CA-2: «Listo» del check-in es un botón', () => {
  test('Boton secundario pequeño, alineado a la derecha y con la etiqueta «Listo»', () => {
    const fuente = leer('src/components/inicio/TarjetaCheckin.jsx');
    expect(fuente).toMatch(/<Boton variante="secundario" tamano="pequeno" texto="Listo" etiqueta="Listo"/);
    expect(fuente).toMatch(/listo: \{ alignSelf: 'flex-end'/);
  });
});

describe('CA-3: cada paso del alta abre arriba', () => {
  test('el ScrollView del asistente tiene ref y vuelve a y=0 al cambiar de escena', () => {
    const fuente = leer('src/components/OnboardingBienvenidaModal.jsx');
    expect(fuente).toMatch(/<ScrollView\s+ref=\{scrollAsistenteRef\}/);
    expect(fuente).toMatch(/scrollAsistenteRef\.current\?\.scrollTo\?\.\(\{ y: 0, animated: false \}\);\s*\}, \[escena\]\);/);
  });
});

describe('CA-4: la nota de la IA va después de Manual', () => {
  test('NotaPrivacidadIA tras la fila Manual, que ya no es la última', () => {
    const fuente = leer('src/components/nutricion/HojaAnotarComida.jsx');
    const manual = fuente.indexOf('titulo={manual.texto}');
    expect(manual).toBeGreaterThan(-1);
    expect(fuente.indexOf('<NotaPrivacidadIA')).toBeGreaterThan(manual);
    const filaManual = fuente.slice(manual, fuente.indexOf('/>', manual));
    expect(filaManual).not.toMatch(/\bultima\b/);
  });
});

describe('CA-5: día y mes del historial toman el ancho de la columna', () => {
  test('diaHistorial y mesHistorial con alignSelf stretch y texto centrado', () => {
    for (const nombre of ['diaHistorial', 'mesHistorial']) {
      expect(estilosParte3[nombre]).toEqual(expect.objectContaining({ alignSelf: 'stretch', textAlign: 'center' }));
    }
  });
});
