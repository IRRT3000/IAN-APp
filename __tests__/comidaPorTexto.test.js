/**
 * Comida por texto con IA y ajuste de gramos (Spec 084, CA-2 a CA-4).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as gemini from '../src/services/gemini';
import ModalComidaManual, { AVISO_NO_ES_COMIDA } from '../src/components/ModalComidaManual';
import ModalAnalisisComida from '../src/components/ModalAnalisisComida';

jest.mock('../src/services/apiKeyStorage', () => ({
  ...jest.requireActual('../src/services/apiKeyStorage'),
  cargarApiKeyGemini: async () => 'CLAVE_DE_PRUEBA_1234567890abcdef',
}));

const PERFIL = {
  nombre: 'Prueba',
  sexo: 'Hombre',
  fechaNacimiento: '1996-05-10',
  alturaCm: 178,
  pesoKgBase: 80,
  objetivo: 'Mantenimiento',
  onboardingCompletado: true,
};
const ENTORNO = { ahora: () => 0, esperar: async () => {}, aleatorio: () => 0.5 };

const RESPUESTA = {
  nombre: 'Pollo con arroz',
  calorias: 600,
  proteinas: 52,
  carbohidratos: 56,
  grasas: 16,
  ingredientes: [
    { nombre: 'Arroz', gramos: 200, calorias: 260, proteinas: 5.4, carbohidratos: 56, grasas: 0.6 },
    { nombre: 'Pollo', gramos: 150, calorias: 248, proteinas: 46.5, carbohidratos: 0, grasas: 5.4 },
  ],
  detalles: 'Buena proteína.',
};

const fetchCon = (json) =>
  jest.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(json) }] } }] }),
  }));

beforeEach(() => {
  gemini.__reiniciarEstadoGeminiParaTests();
});
afterEach(() => {
  jest.restoreAllMocks();
  delete global.fetch;
});

describe('analizarComidaPorTexto (CA-2)', () => {
  it('envía solo texto, entrecomillado y sin comillas dobles, e interpreta los ingredientes', async () => {
    global.fetch = fetchCon(RESPUESTA);
    const r = await gemini.analizarComidaPorTexto('Pollo "grande"\ncon arroz', 'Comida', {
      perfilUsuario: PERFIL,
      entorno: ENTORNO,
    });
    const partes = JSON.parse(global.fetch.mock.calls[0][1].body).contents[0].parts;
    expect(partes).toHaveLength(1);
    expect(partes[0].inline_data).toBeUndefined();
    expect(partes[0].text).toContain("\"Pollo 'grande'\ncon arroz\"");
    expect(r.calorias).toBe(508); // Spec 253: suma de los ingredientes (260 + 248)
    expect(r.ingredientes.map((i) => i.nombre)).toEqual(['Arroz', 'Pollo']);
  });

  it('texto vacío lanza sin llamar a la red', async () => {
    global.fetch = jest.fn();
    await expect(gemini.analizarComidaPorTexto('   ', 'Comida', { perfilUsuario: PERFIL })).rejects.toThrow(
      gemini.GeminiError
    );
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('el prompt de la foto pide ingredientes', () => {
    expect(gemini.construirPromptAltaPrecision('Comida', {}, '')).toContain('"ingredientes"');
  });
});

const montarManual = (props = {}) =>
  render(
    <ModalComidaManual visible tipoInicial="Comida" onCerrar={jest.fn()} onGuardar={jest.fn()} {...props} />
  );

describe('registro manual con IA (CA-3)', () => {
  it('sin clave no aparece «Calcular con IA»', async () => {
    await montarManual();
    expect(screen.queryByRole('button', { name: 'Calcular calorías y macros con IA' })).toBeNull();
  });

  it('calcula, rellena los campos y la lista; «+ 10 g» mueve los totales', async () => {
    jest.spyOn(gemini, 'analizarComidaPorTexto').mockResolvedValue({
      ...RESPUESTA,
      ingredientes: require('../src/utils/ingredientes').sanearIngredientes(RESPUESTA.ingredientes),
    });
    await montarManual({ conIA: true, perfilUsuario: PERFIL });
    await fireEvent.changeText(screen.getByLabelText('Qué comiste, para calcular con IA'), 'pollo con arroz');
    await fireEvent.press(screen.getByRole('button', { name: 'Calcular calorías y macros con IA' }));
    await waitFor(() => expect(screen.getByLabelText('Calorías en kilocalorías').props.value).toBe('600'));
    expect(gemini.analizarComidaPorTexto).toHaveBeenCalledWith('pollo con arroz', 'Comida', { perfilUsuario: PERFIL });
    expect(screen.getByLabelText('Nombre del plato, obligatorio').props.value).toBe('Pollo con arroz');
    await fireEvent.press(screen.getByRole('button', { name: 'Sumar 10 gramos de Arroz' }));
    expect(screen.getByLabelText('Calorías en kilocalorías').props.value).toBe('613');
    expect(screen.getByLabelText('Carbohidratos en gramos').props.value).toBe('58,8');
  });

  it('«No es una comida» avisa y no toca los campos', async () => {
    jest.spyOn(gemini, 'analizarComidaPorTexto').mockResolvedValue({ nombre: 'No es una comida', calorias: 0, ingredientes: [] });
    await montarManual({ conIA: true });
    await fireEvent.changeText(screen.getByLabelText('Nombre del plato, obligatorio'), 'hola');
    await fireEvent.press(screen.getByRole('button', { name: 'Calcular calorías y macros con IA' }));
    expect(await screen.findByText(AVISO_NO_ES_COMIDA)).toBeTruthy();
    expect(screen.getByLabelText('Nombre del plato, obligatorio').props.value).toBe('hola');
    expect(screen.getByLabelText('Calorías en kilocalorías').props.value).toBe('');
  });

  it('un error deja los datos y muestra el aviso', async () => {
    jest.spyOn(gemini, 'analizarComidaPorTexto').mockRejectedValue(new gemini.GeminiError('Sin conexión.'));
    await montarManual({ conIA: true });
    await fireEvent.changeText(screen.getByLabelText('Qué comiste, para calcular con IA'), 'tacos');
    await fireEvent.press(screen.getByRole('button', { name: 'Calcular calorías y macros con IA' }));
    expect(await screen.findByText('Sin conexión.')).toBeTruthy();
    expect(screen.getByLabelText('Qué comiste, para calcular con IA').props.value).toBe('tacos');
  });

  it('un error técnico muestra el texto genérico', async () => {
    jest.spyOn(gemini, 'analizarComidaPorTexto').mockRejectedValue(new TypeError('x is undefined'));
    await montarManual({ conIA: true });
    await fireEvent.changeText(screen.getByLabelText('Qué comiste, para calcular con IA'), 'tacos');
    await fireEvent.press(screen.getByRole('button', { name: 'Calcular calorías y macros con IA' }));
    expect(await screen.findByText(/No se pudo calcular/)).toBeTruthy();
    expect(screen.queryByText('x is undefined')).toBeNull();
  });
});

describe('revisión de la foto (CA-4)', () => {
  const montarFoto = () =>
    render(
      <ModalAnalisisComida
        visible
        fotoUri="file://foto.jpg"
        fotoBase64="QUJD"
        momentoSugerido="Comida"
        perfilUsuario={PERFIL}
        onCambiarFoto={jest.fn()}
        onCerrar={jest.fn()}
        onGuardar={jest.fn()}
      />
    );

  it('con ingredientes muestra la lista y ajustarla cambia los totales', async () => {
    global.fetch = fetchCon(RESPUESTA);
    await montarFoto();
    await fireEvent.press(screen.getByRole('button', { name: /analizar/i }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Quitar 10 gramos de Pollo' })).toBeTruthy());
    await fireEvent.press(screen.getByRole('button', { name: 'Quitar 10 gramos de Pollo' }));
    // Spec 253: el total parte de la suma de ingredientes (51,9 g) y quita 3,1 g.
    expect(screen.getByLabelText('Proteínas en gramos').props.value).toBe('48.8');
  });

  it('sin ingredientes, sin lista', async () => {
    global.fetch = fetchCon({ ...RESPUESTA, ingredientes: undefined });
    await montarFoto();
    await fireEvent.press(screen.getByRole('button', { name: /analizar/i }));
    await waitFor(() => expect(screen.getByLabelText('Proteínas en gramos').props.value).toBe('52'));
    expect(screen.queryByText('Ingredientes (ajusta los gramos)')).toBeNull();
  });
});
