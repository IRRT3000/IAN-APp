/**
 * Spec 253: la comida con IA cuadra y se puede corregir después (CA-1 a CA-5).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen } from '@testing-library/react-native';
import * as gemini from '../src/services/gemini';
import ModalComidaManual from '../src/components/ModalComidaManual';
import { actualizarComida, cargarComidas, guardarComida } from '../src/services/storage';
import { construirRespaldo, restaurarRespaldo, validarRespaldo } from '../src/services/respaldo';
import { ingredientesGuardados, sumarIngredientes } from '../src/utils/ingredientes';

jest.mock('../src/services/apiKeyStorage', () => ({
  ...jest.requireActual('../src/services/apiKeyStorage'),
  cargarApiKeyGemini: async () => 'CLAVE_DE_PRUEBA_1234567890abcdef',
}));

const PERFIL = {
  nombre: 'Prueba',
  sexo: 'Mujer',
  fechaNacimiento: '1996-05-10',
  alturaCm: 165,
  pesoKgBase: 60,
  objetivo: 'Mantenimiento',
  onboardingCompletado: true,
};
const ENTORNO = { ahora: () => 0, esperar: async () => {}, aleatorio: () => 0.5 };

// Total de la IA (486) distinto de la suma de sus ingredientes (260 + 248 + 80 = 588).
const RESPUESTA = {
  nombre: 'Pollo con arroz',
  calorias: 486,
  proteinas: 40,
  carbohidratos: 50,
  grasas: 10,
  ingredientes: [
    { nombre: 'Arroz', gramos: 200, calorias: 260, proteinas: 5.4, carbohidratos: 56, grasas: 0.6 },
    { nombre: 'Pollo', gramos: 150, calorias: 248, proteinas: 46.5, carbohidratos: 0, grasas: 5.4 },
    { nombre: 'Tortilla', gramos: 40, calorias: 80, proteinas: 2, carbohidratos: 17, grasas: 1 },
  ],
  detalles: 'Buena proteína.',
};

const fetchCon = (json) =>
  jest.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(json) }] } }] }),
  }));

const GUARDADOS = [
  { id: 0, nombre: 'Arroz', gramos: 100, gramosBase: 200, base: { calorias: 260, proteinas: 5.4, carbohidratos: 56, grasas: 0.6 } },
  { id: 1, nombre: 'Pollo', gramos: 150, gramosBase: 150, base: { calorias: 248, proteinas: 46.5, carbohidratos: 0, grasas: 5.4 } },
];
const COMIDA = {
  id: 'c1',
  fecha: '2026-12-02',
  tipo: 'Comida',
  nombre: 'Pollo con arroz',
  calorias: 378,
  proteinas: 49.2,
  carbohidratos: 28,
  grasas: 5.7,
  ingredientes: GUARDADOS,
  textoIA: '150 g de pollo y media taza de arroz',
};

beforeEach(async () => {
  gemini.__reiniciarEstadoGeminiParaTests();
  await AsyncStorage.clear();
});
afterEach(() => {
  jest.restoreAllMocks();
  delete global.fetch;
});

describe('CA-1: el total es la suma de los ingredientes', () => {
  it('con ingredientes válidos, calorías y macros salen de sumarIngredientes', async () => {
    global.fetch = fetchCon(RESPUESTA);
    const r = await gemini.analizarComidaPorTexto('pollo con arroz y tortilla', 'Comida', {
      perfilUsuario: PERFIL,
      entorno: ENTORNO,
    });
    const suma = sumarIngredientes(r.ingredientes);
    expect(r.calorias).toBe(588);
    expect({ calorias: r.calorias, proteinas: r.proteinas, carbohidratos: r.carbohidratos, grasas: r.grasas }).toEqual(suma);
    expect(r.macros).toEqual({ proteinas: suma.proteinas, carbohidratos: suma.carbohidratos, grasas: suma.grasas });
  });

  it('sin ingredientes, usa los totales de la IA', async () => {
    global.fetch = fetchCon({ ...RESPUESTA, ingredientes: [] });
    const r = await gemini.analizarComidaPorTexto('pollo con arroz', 'Comida', { perfilUsuario: PERFIL, entorno: ENTORNO });
    expect(r.calorias).toBe(486);
    expect(r.proteinas).toBe(40);
    expect(r.grasas).toBe(10);
  });
});

describe('CA-2: reglas de no inventar en los prompts', () => {
  const texto = gemini.construirPromptTexto('Comida', { sinPerfil: true, objetivo: 'Mantenimiento' }, 'sopa instantánea');
  const foto = gemini.construirPromptAltaPrecision('Comida', { sinPerfil: true, objetivo: 'Mantenimiento' });

  it('el prompt de texto ya no pide sumar aceites aunque no se mencionen', () => {
    expect(texto).not.toMatch(/aunque no se mencionen/);
    expect(texto).toMatch(/Solo suma aceite, mantequilla o azúcar si la preparación descrita normalmente los lleva/);
  });

  it.each([
    ['texto', texto],
    ['foto', foto],
  ])('el prompt de %s trae las reglas de no inventar y la suma exacta', (_n, prompt) => {
    expect(prompt).toMatch(/nunca los añadas a bebidas, productos envasados o instantáneos ni alimentos crudos/i);
    expect(prompt).toMatch(/No supongas versiones light, descremadas, sin azúcar o zero/);
    expect(prompt).toMatch(/refresco normal lleva unos 10,6 g de azúcar por cada 100 ml/);
    expect(prompt).toMatch(/Las cifras del total deben ser la suma exacta de las cifras de "ingredientes"/);
  });
});

describe('CA-3 y CA-5: storage', () => {
  it('ingredientesGuardados valida la forma guardada, recorta a 15 y omite lo inválido', () => {
    expect(ingredientesGuardados('x')).toEqual([]);
    const basura = [
      null,
      { nombre: '', gramos: 10, gramosBase: 10, base: GUARDADOS[0].base },
      { nombre: 'Malo', gramos: 0, gramosBase: 10, base: GUARDADOS[0].base },
      { nombre: 'Sin base', gramos: 10, gramosBase: 10 },
      { nombre: 'Negativo', gramos: 10, gramosBase: 10, base: { ...GUARDADOS[0].base, grasas: -1 } },
      { ...GUARDADOS[1], id: 9 },
    ];
    expect(ingredientesGuardados(basura)).toEqual([{ ...GUARDADOS[1], id: 0 }]);
    const muchos = Array.from({ length: 20 }, (_, i) => ({ ...GUARDADOS[0], nombre: `I${i}` }));
    expect(ingredientesGuardados(muchos)).toHaveLength(15);
  });

  it('guarda ingredientes y textoIA; sin ingredientes no guarda la clave', async () => {
    await guardarComida({ ...COMIDA });
    await guardarComida({ ...COMIDA, id: 'c2', ingredientes: [], textoIA: '   ' });
    const lista = await cargarComidas();
    const c1 = lista.find((c) => c.id === 'c1');
    expect(c1.ingredientes).toEqual(GUARDADOS);
    expect(c1.textoIA).toBe(COMIDA.textoIA);
    const c2 = lista.find((c) => c.id === 'c2');
    expect('ingredientes' in c2).toBe(false);
    expect('textoIA' in c2).toBe(false);
  });

  it('actualizarComida conserva si no llegan y reemplaza o quita si llegan', async () => {
    await guardarComida({ ...COMIDA });
    let lista = await actualizarComida('c1', { nombre: 'Pollo' });
    expect(lista[0].ingredientes).toEqual(GUARDADOS);
    expect(lista[0].textoIA).toBe(COMIDA.textoIA);
    lista = await actualizarComida('c1', { ingredientes: [GUARDADOS[1]], textoIA: 'solo pollo' });
    expect(lista[0].ingredientes).toEqual([{ ...GUARDADOS[1], id: 0 }]);
    expect(lista[0].textoIA).toBe('solo pollo');
    lista = await actualizarComida('c1', { ingredientes: [], textoIA: '' });
    expect('ingredientes' in lista[0]).toBe(false);
    expect('textoIA' in lista[0]).toBe(false);
  });

  it('respaldo y restauración con comidas que traen ingredientes', async () => {
    await guardarComida({ ...COMIDA });
    const r = await construirRespaldo();
    await AsyncStorage.clear();
    const validado = validarRespaldo(JSON.parse(JSON.stringify(r)));
    expect(validado.ok).toBe(true);
    await restaurarRespaldo(validado);
    const [c] = await cargarComidas();
    expect(c.ingredientes).toEqual(GUARDADOS);
    expect(c.textoIA).toBe(COMIDA.textoIA);
  });
});

describe('CA-3 y CA-4: editor manual', () => {
  it('en edición trae ingredientes y «Qué comiste»; cambiar gramos ajusta el total y se guarda', async () => {
    const onGuardar = jest.fn();
    await render(
      <ModalComidaManual visible conIA tipoInicial="Comida" comidaInicial={COMIDA} onCerrar={jest.fn()} onGuardar={onGuardar} />
    );
    expect(screen.getByLabelText('Qué comiste, para calcular con IA').props.value).toBe(COMIDA.textoIA);
    expect(screen.getByLabelText('Arroz: 100 gramos, 130 kilocalorías')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Sumar 10 gramos de Arroz' }));
    expect(screen.getByLabelText('Calorías en kilocalorías').props.value).toBe('391');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar cambios' }));
    const [valores] = onGuardar.mock.calls[0];
    expect(valores.calorias).toBe(391);
    expect(valores.textoIA).toBe(COMIDA.textoIA);
    expect(valores.ingredientes.map((i) => i.gramos)).toEqual([110, 150]);
  });
});
