/**
 * Spec 266: comida por foto que no es comida, bebidas en ml y comida por texto con temperatura 0.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as gemini from '../src/services/gemini';
import ModalAnalisisComida from '../src/components/ModalAnalisisComida';
import ListaIngredientes from '../src/components/nutricion/ListaIngredientes';
import { escalarIngrediente, ingredientesGuardados, sanearIngredientes } from '../src/utils/ingredientes';

jest.mock('../src/services/apiKeyStorage', () => ({
  ...jest.requireActual('../src/services/apiKeyStorage'),
  cargarApiKeyGemini: async () => 'CLAVE_DE_PRUEBA_1234567890abcdef',
}));

const {
  GeminiError,
  analizarComidaConGemini,
  analizarComidaPorTexto,
  construirPromptAltaPrecision,
  construirPromptTexto,
  __reiniciarEstadoGeminiParaTests,
} = gemini;

const FOTO = 'QUJD';
const ok = (objeto) => ({
  ok: true,
  status: 200,
  json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(objeto) }] } }] }),
});
const entorno = { ahora: () => 0, esperar: async () => {}, aleatorio: () => 0.5 };
const opciones = { perfilUsuario: {}, entorno };
const REGLA_UNIDAD =
  'En cada ingrediente, "gramos" es la cantidad en su "unidad": usa "ml" para bebidas y otros líquidos que se beben (refrescos, jugos, leche, café, caldos) y "g" para lo demás.';

beforeEach(() => {
  __reiniciarEstadoGeminiParaTests();
  jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  jest.restoreAllMocks();
  delete global.fetch;
});

describe('CA-1: prompt de foto con fotoValida y motivoFoto', () => {
  test('el JSON y la regla 7 los piden', () => {
    const prompt = construirPromptAltaPrecision('Comida', {}, '');
    expect(prompt).toContain('"fotoValida": true,');
    expect(prompt).toContain('"motivoFoto": "",');
    expect(prompt).toMatch(/7\. .*En ese caso pon también "fotoValida": false y explica en "motivoFoto"/);
  });
});

describe('CA-2: interpretarComida lanza FOTO_NO_VALIDA', () => {
  test('fotoValida false con motivo, sin probar otro modelo', async () => {
    global.fetch = jest.fn().mockResolvedValue(ok({ fotoValida: false, motivoFoto: 'Es un dibujo.' }));
    await expect(analizarComidaConGemini(FOTO, 'Comida', opciones)).rejects.toMatchObject({
      status: 'FOTO_NO_VALIDA',
      message: 'No vemos comida en esta foto: Es un dibujo. Cambia la foto o anótala a mano.',
    });
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  test('sin motivo, sin los dos puntos', async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValue(ok({ nombre: 'Dibujo de tacos', calorias: 0, fotoValida: false, motivoFoto: '' }));
    await expect(analizarComidaConGemini(FOTO, 'Comida', opciones)).rejects.toMatchObject({
      status: 'FOTO_NO_VALIDA',
      message: 'No vemos comida en esta foto. Cambia la foto o anótala a mano.',
    });
  });

  test('nombre «No se ve comida» con 0 kcal y sin fotoValida también lanza', async () => {
    global.fetch = jest.fn().mockResolvedValue(ok({ nombre: 'No se ve comida en la foto', calorias: 0 }));
    await expect(analizarComidaConGemini(FOTO, 'Comida', opciones)).rejects.toMatchObject({
      status: 'FOTO_NO_VALIDA',
    });
  });

  test('motivo recortado a 160 caracteres', async () => {
    global.fetch = jest.fn().mockResolvedValue(ok({ fotoValida: false, motivoFoto: 'x'.repeat(300) }));
    await expect(analizarComidaConGemini(FOTO, 'Comida', opciones)).rejects.toThrow(
      `No vemos comida en esta foto: ${'x'.repeat(160)}. Cambia`
    );
  });

  test('agua de 0 kcal con fotoValida true resuelve normal', async () => {
    global.fetch = jest.fn().mockResolvedValue(
      ok({ fotoValida: true, motivoFoto: '', nombre: 'Agua', calorias: 0, proteinas: 0, carbohidratos: 0, grasas: 0 })
    );
    const resultado = await analizarComidaConGemini(FOTO, 'Comida', opciones);
    expect(resultado.nombre).toBe('Agua');
    expect(resultado.calorias).toBe(0);
  });
});

describe('CA-3: ModalAnalisisComida con foto sin comida', () => {
  const props = {
    visible: true,
    fotoBase64: 'QUJD',
    tipoComida: 'Comida',
    perfilUsuario: {},
    onCerrar: jest.fn(),
    onGuardar: jest.fn(),
    onCambiarFoto: jest.fn(),
  };
  const MENSAJE = 'No vemos comida en esta foto: Es un dibujo. Cambia la foto o anótala a mano.';

  test('muestra el aviso, «Cerrar» y «Cambiar foto»; al cambiar de foto vuelve «Analizar con IA»', async () => {
    jest
      .spyOn(gemini, 'analizarComidaConGemini')
      .mockRejectedValue(new GeminiError(MENSAJE, { status: 'FOTO_NO_VALIDA' }));
    const { rerender, unmount } = await render(<ModalAnalisisComida {...props} fotoUri="file:///cache/a.jpg" />);
    await fireEvent.press(screen.getByLabelText('Analizar con IA'));
    await act(async () => {});
    expect(screen.getByText(MENSAJE)).toBeTruthy();
    expect(screen.getByText('Analizar comida')).toBeTruthy();
    expect(screen.queryByText('Revisa y guarda')).toBeNull();
    expect(screen.queryByLabelText('Analizar con IA')).toBeNull();
    // Spec 309 (CA-2): la X de la cabecera también se llama «Cerrar».
    expect(screen.getAllByLabelText('Cerrar')).toHaveLength(2);
    expect(screen.getByLabelText('Cambiar foto')).toBeTruthy();
    await rerender(<ModalAnalisisComida {...props} fotoUri="file:///cache/b.jpg" />);
    await act(async () => {});
    expect(screen.getByLabelText('Analizar con IA')).toBeTruthy();
    expect(screen.queryByText(MENSAJE)).toBeNull();
    await unmount();
  });

  test('agua de 0 kcal llega a «Revisa y guarda»', async () => {
    jest
      .spyOn(gemini, 'analizarComidaConGemini')
      .mockResolvedValue({ nombre: 'Agua', calorias: 0, proteinas: 0, carbohidratos: 0, grasas: 0, detalles: '' });
    const { unmount } = await render(<ModalAnalisisComida {...props} fotoUri="file:///cache/a.jpg" />);
    await fireEvent.press(screen.getByLabelText('Analizar con IA'));
    await act(async () => {});
    expect(screen.getByText('Revisa y guarda')).toBeTruthy();
    await unmount();
  });
});

describe('CA-4: unidad en los dos prompts', () => {
  test('foto y texto piden "unidad" y la regla', () => {
    const foto = construirPromptAltaPrecision('Comida', {}, '');
    const texto = construirPromptTexto('Comida', {}, 'una coca');
    [foto, texto].forEach((prompt) => {
      expect(prompt).toContain('"unidad": "g" | "ml"');
      expect(prompt).toContain(REGLA_UNIDAD);
    });
  });
});

describe('CA-5: unidad al sanear y al guardar', () => {
  const crudo = (unidad) => ({
    nombre: 'Coca-Cola',
    gramos: 355,
    calorias: 140,
    proteinas: 0,
    carbohidratos: 37,
    grasas: 0,
    ...(unidad === undefined ? {} : { unidad }),
  });

  test('sanearIngredientes conserva solo ml', () => {
    expect(sanearIngredientes([crudo(' ML ')])[0].unidad).toBe('ml');
    ['g', 'litros', undefined].forEach((u) => {
      expect(sanearIngredientes([crudo(u)])[0]).not.toHaveProperty('unidad');
    });
  });

  test('escalarIngrediente conserva la unidad', () => {
    const [ing] = sanearIngredientes([crudo('ml')]);
    expect(escalarIngrediente(ing, 400).unidad).toBe('ml');
  });

  test('ingredientesGuardados conserva ml y una lista antigua sale igual', () => {
    const guardado = { nombre: 'Coca-Cola', gramos: 355, gramosBase: 355, base: { calorias: 140, proteinas: 0, carbohidratos: 37, grasas: 0 } };
    expect(ingredientesGuardados([{ ...guardado, unidad: 'ML' }])[0].unidad).toBe('ml');
    expect(ingredientesGuardados([{ ...guardado, unidad: 'kg' }])[0]).not.toHaveProperty('unidad');
    expect(ingredientesGuardados([guardado])).toEqual([{ id: 0, ...guardado }]);
  });
});

describe('CA-6: ListaIngredientes con la unidad', () => {
  const coca = { id: 0, nombre: 'Coca-Cola', gramos: 355, gramosBase: 355, unidad: 'ml', base: { calorias: 140, proteinas: 0, carbohidratos: 37, grasas: 0 } };
  const arroz = { id: 1, nombre: 'Arroz', gramos: 200, gramosBase: 200, base: { calorias: 260, proteinas: 5, carbohidratos: 57, grasas: 0.5 } };

  test('ml y g en textos, etiquetas y título', async () => {
    const { unmount } = await render(<ListaIngredientes ingredientes={[coca, arroz]} onCambiar={jest.fn()} />);
    expect(screen.getByText('355 ml · 140 kcal')).toBeTruthy();
    expect(screen.getByText('200 g · 260 kcal')).toBeTruthy();
    expect(screen.getByLabelText('Sumar 10 mililitros de Coca-Cola')).toBeTruthy();
    expect(screen.getByLabelText('Sumar 10 gramos de Arroz')).toBeTruthy();
    expect(screen.getByLabelText('Coca-Cola: 355 mililitros, 140 kilocalorías')).toBeTruthy();
    expect(screen.getByText('Ingredientes (ajusta las cantidades)')).toBeTruthy();
    await unmount();
  });

  test('solo gramos: título de siempre', async () => {
    const { unmount } = await render(<ListaIngredientes ingredientes={[arroz]} onCambiar={jest.fn()} />);
    expect(screen.getByText('Ingredientes (ajusta los gramos)')).toBeTruthy();
    await unmount();
  });
});

describe('CA-7: temperatura de la comida por texto', () => {
  const temperaturaDe = (llamada) => JSON.parse(llamada[1].body).generationConfig.temperature;
  const respuesta = { nombre: 'Tacos', calorias: 300, proteinas: 10, carbohidratos: 30, grasas: 10 };

  test('texto a 0 y foto sigue en 0.1', async () => {
    global.fetch = jest.fn().mockResolvedValue(ok(respuesta));
    await analizarComidaPorTexto('dos tacos', 'Comida', opciones);
    expect(temperaturaDe(global.fetch.mock.calls[0])).toBe(0);
    await analizarComidaConGemini(FOTO, 'Comida', opciones);
    expect(temperaturaDe(global.fetch.mock.calls[1])).toBe(0.1);
  });
});
