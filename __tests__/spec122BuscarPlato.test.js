/**
 * Spec 122: hoja «Buscar plato» (CA-2), porción (CA-3, M9), Mis comidas en la hoja (CA-4, B2, M6),
 * plato escrito con IA (CA-5, B3) y la fila de Nutrición (M4, M5). Gemini simulado; claves falsas.
 */
import '../test-utils/setupComponentes';
import React, { StrictMode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import HojaBuscarPlato, { MS_DESHACER_QUITAR, TEXTO_SIN_RESULTADOS } from '../src/components/nutricion/HojaBuscarPlato';
import HojaAnadirReciente from '../src/components/nutricion/HojaAnadirReciente';
import ModalComidaManual from '../src/components/ModalComidaManual';
import NutricionView from '../src/components/NutricionView';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import * as gemini from '../src/services/gemini';
import * as alertas from '../src/utils/alertUtils';
import * as sonidos from '../src/services/sonidos';
import { fijarTamanoTexto } from '../src/utils/estadoPantalla';
import { STORAGE_KEY_COMIDAS, STORAGE_KEY_META_NUTRICION, obtenerFechaLocal } from '../src/services/storage';
import {
  AVISO_TOPE_MIS_COMIDAS,
  MAX_MIS_COMIDAS,
  STORAGE_KEY_MIS_COMIDAS,
  cargarMisComidas,
} from '../src/services/misComidas';
import { DETALLES_APROXIMADO } from '../src/utils/buscarPlatos';
import * as misComidasServicio from '../src/services/misComidas';

const SecureStore = require('expo-secure-store');

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);

const HOY = obtenerFechaLocal();
const CLAVE = 'clave-de-prueba-1234567890';
const PERFIL = {
  nombre: 'Ian',
  sexo: 'Hombre',
  fechaNacimiento: '1996-01-01',
  alturaCm: 180,
  pesoKgActual: 80,
  pesoKgBase: 80,
  objetivo: 'Mantenimiento',
  diasEntrenoSemana: 4,
  nivelActividad: 'ligera',
  onboardingCompletado: true,
};
const MIA = { id: 'mia-1', nombre: 'Bowl de la casa', kcal: 520, proteinas: 30, carbohidratos: 50, grasas: 20, creadoEn: 1 };
const RESPUESTA_IA = { nombre: 'Pozole de la abuela', calorias: 410, proteinas: 25, carbohidratos: 40, grasas: 15, ingredientes: [] };

let espias = [];
const espiar = (obj, metodo) => {
  const e = jest.spyOn(obj, metodo);
  espias.push(e);
  return e;
};
let espiaAlerta;
beforeEach(async () => {
  await AsyncStorage.clear();
  SecureStore.__reiniciar();
  espiar(sonidos, 'reproducirSonido').mockImplementation(() => {});
  espiaAlerta = espiar(alertas, 'mostrarAlerta').mockImplementation(() => {});
  await AsyncStorage.setItem(
    STORAGE_KEY_META_NUTRICION,
    JSON.stringify({ modo: 'manual', calorias: 2000, proteinas: 150, carbohidratos: 200, grasas: 60 })
  );
});
afterEach(() => {
  // INC-043: solo los espías propios (restoreAllMocks vaciaría los mocks de módulo).
  espias.forEach((e) => e.mockRestore());
  espias = [];
  fijarTamanoTexto('normal');
});

const vaciar = async () => {
  await act(async () => {});
  await act(async () => {});
};
const conClave = () => espiar(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue(CLAVE);

const renderHoja = async (props = {}) => {
  const handlers = { onCerrar: jest.fn(), onElegir: jest.fn(), onCalcularConIA: jest.fn(), onCambioMisComidas: jest.fn() };
  await render(<HojaBuscarPlato visible misComidas={[]} {...handlers} {...props} />);
  await vaciar();
  return handlers;
};

describe('CA-2: la hoja', () => {
  test('sin texto salen 8 frecuentes; con «arroz» los resultados con «aproximado»', async () => {
    const h = await renderHoja();
    expect(screen.getByText('Platos frecuentes')).toBeTruthy();
    expect(screen.getAllByText('aproximado')).toHaveLength(8);
    await fireEvent.changeText(screen.getByLabelText('Buscar plato'), 'arroz');
    expect(screen.getByText('Platos comunes')).toBeTruthy();
    expect(screen.getByText('1 plato mediano · ≈ 600 kcal')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Arroz con pollo, 1 plato mediano, unas 600 kilocalorías, aproximado' }));
    expect(h.onElegir).toHaveBeenCalledWith(expect.objectContaining({ nombre: 'Arroz con pollo', kcal: 600, origen: 'comun' }));
  });

  test('Mis comidas va arriba', async () => {
    await renderHoja({ misComidas: [MIA] });
    const textos = screen.getAllByRole('header').map((n) => n.props.children);
    expect(textos.indexOf('Mis comidas')).toBeLessThan(textos.indexOf('Platos frecuentes'));
    expect(screen.getByRole('button', { name: 'Bowl de la casa, 520 kilocalorías, de Mis comidas' })).toBeTruthy();
  });

  test('un texto que no está: solo el mensaje y la fila de la IA', async () => {
    await renderHoja();
    await fireEvent.changeText(screen.getByLabelText('Buscar plato'), 'xyzzy plutonio');
    await vaciar();
    expect(screen.getByText(TEXTO_SIN_RESULTADOS)).toBeTruthy();
    expect(screen.queryAllByText('aproximado')).toHaveLength(0);
    expect(screen.getByText('Calcular "xyzzy plutonio" con IA')).toBeTruthy();
  });
});

describe('CA-5: «Calcular con IA» en la hoja', () => {
  test('sin clave: aria-disabled y no llama a nada', async () => {
    const h = await renderHoja();
    await fireEvent.changeText(screen.getByLabelText('Buscar plato'), 'pozole');
    await vaciar();
    const boton = screen.getByRole('button', { name: /^Calcular "pozole" con IA\. No disponible/ });
    expect(boton).toBeDisabled();
    await fireEvent.press(boton);
    expect(h.onCalcularConIA).not.toHaveBeenCalled();
  });

  test('con clave: llama con el texto', async () => {
    conClave();
    const h = await renderHoja();
    await fireEvent.changeText(screen.getByLabelText('Buscar plato'), 'pozole');
    await vaciar();
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Calcular "pozole" con IA' }));
    });
    expect(h.onCalcularConIA).toHaveBeenCalledWith('pozole');
  });
});

describe('CA-4 (B2): quitar con «Deshacer» dentro de la hoja', () => {
  test('«Quitada · Deshacer» durante 5 s y «Deshacer» la recupera', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_MIS_COMIDAS, JSON.stringify([MIA]));
    const h = await renderHoja({ misComidas: [MIA] });
    await fireEvent.press(screen.getByRole('button', { name: 'Editar Mis comidas' }));
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Quitar Bowl de la casa de Mis comidas' }));
    });
    expect(screen.getByText('Bowl de la casa · Quitada')).toBeTruthy();
    expect(await cargarMisComidas()).toEqual([]);
    expect(h.onCambioMisComidas).toHaveBeenLastCalledWith([]);
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Deshacer: recuperar Bowl de la casa' }));
    });
    expect((await cargarMisComidas()).map((c) => c.id)).toEqual(['mia-1']);
    expect(screen.getByRole('button', { name: 'Quitar Bowl de la casa de Mis comidas' })).toBeTruthy();
  });

  test('un doble toque en «Quitar» quita una sola vez', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_MIS_COMIDAS, JSON.stringify([MIA]));
    const espia = espiar(misComidasServicio, 'quitarDeMisComidas');
    await renderHoja({ misComidas: [MIA] });
    await fireEvent.press(screen.getByRole('button', { name: 'Editar Mis comidas' }));
    const boton = screen.getByRole('button', { name: 'Quitar Bowl de la casa de Mis comidas' });
    await act(async () => {
      fireEvent.press(boton);
      fireEvent.press(boton);
    });
    await vaciar();
    expect(espia).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Bowl de la casa · Quitada')).toBeTruthy();
  });

  test('a los 5 s la fila se va', async () => {
    jest.useFakeTimers();
    try {
      await AsyncStorage.setItem(STORAGE_KEY_MIS_COMIDAS, JSON.stringify([MIA]));
      await renderHoja({ misComidas: [MIA] });
      await fireEvent.press(screen.getByRole('button', { name: 'Editar Mis comidas' }));
      await act(async () => {
        await fireEvent.press(screen.getByRole('button', { name: 'Quitar Bowl de la casa de Mis comidas' }));
      });
      expect(screen.getByText('Bowl de la casa · Quitada')).toBeTruthy();
      await act(async () => {
        jest.advanceTimersByTime(MS_DESHACER_QUITAR - 100);
      });
      expect(screen.getByText('Bowl de la casa · Quitada')).toBeTruthy();
      await act(async () => {
        jest.advanceTimersByTime(200);
      });
      expect(screen.queryByText('Bowl de la casa · Quitada')).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('CA-3 (M9): porción en HojaAnadirReciente', () => {
  const PLATO = { id: 'arroz-con-pollo', nombre: 'Arroz con pollo', porcion: '1 plato mediano, unos 350 g', kcal: 600, calorias: 600, proteinas: 35, carbohidratos: 70, grasas: 18, origen: 'comun' };

  test('1½ y «Comida» llaman a onAnadir con el factor; las kcal se actualizan', async () => {
    const onAnadir = jest.fn();
    await render(<HojaAnadirReciente visible plato={PLATO} momentoSugerido="Desayuno" conPorcion onAnadir={onAnadir} onCancelar={jest.fn()} />);
    expect(screen.getByText('Arroz con pollo · ≈ 600 kcal')).toBeTruthy();
    expect(screen.getByRole('radio', { name: '1 porción' })).toBeChecked();
    await fireEvent.press(screen.getByRole('radio', { name: '1½ porciones' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Momento del día: Comida' }));
    expect(screen.getByText('Arroz con pollo · ≈ 900 kcal')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Añadir como Comida' }));
    expect(onAnadir).toHaveBeenCalledWith('Comida', 1.5);
  });

  test('sin conPorcion todo queda como antes', async () => {
    const onAnadir = jest.fn();
    await render(<HojaAnadirReciente visible plato={PLATO} momentoSugerido="Cena" onAnadir={onAnadir} onCancelar={jest.fn()} />);
    expect(screen.queryByRole('radio', { name: '1 porción' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Añadir como Cena' }));
    expect(onAnadir).toHaveBeenCalledWith('Cena');
  });
});

describe('CA-5 (B3): cálculo al abrir en ModalComidaManual', () => {
  const props = { visible: true, nombreInicial: 'Pozole de la abuela', calcularAlAbrir: true, onCerrar: jest.fn(), onGuardar: jest.fn() };

  test('la clave llega tarde: una sola llamada, también con más renders', async () => {
    const espia = espiar(gemini, 'analizarComidaPorTexto').mockResolvedValue(RESPUESTA_IA);
    const { rerender } = await render(<ModalComidaManual {...props} conIA={false} />);
    expect(screen.getByDisplayValue('Pozole de la abuela')).toBeTruthy();
    expect(espia).not.toHaveBeenCalled();
    await rerender(<ModalComidaManual {...props} conIA />);
    await vaciar();
    await rerender(<ModalComidaManual {...props} conIA />);
    await rerender(<ModalComidaManual {...props} conIA />);
    await vaciar();
    expect(espia).toHaveBeenCalledTimes(1);
    expect(espia.mock.calls[0][0]).toBe('Pozole de la abuela');
    expect(screen.getByDisplayValue('410')).toBeTruthy();
  });

  test('en StrictMode, una llamada', async () => {
    const espia = espiar(gemini, 'analizarComidaPorTexto').mockResolvedValue(RESPUESTA_IA);
    await render(
      <StrictMode>
        <ModalComidaManual {...props} conIA />
      </StrictMode>
    );
    await vaciar();
    expect(espia).toHaveBeenCalledTimes(1);
    expect(screen.getByDisplayValue('410')).toBeTruthy();
  });

  test('sin clave, ninguna; y cerrar sin tocar no pregunta', async () => {
    const espia = espiar(gemini, 'analizarComidaPorTexto').mockResolvedValue(RESPUESTA_IA);
    const onCerrar = jest.fn();
    await render(<ModalComidaManual {...props} onCerrar={onCerrar} conIA={false} />);
    await vaciar();
    expect(espia).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Cerrar sin guardar' }));
    expect(onCerrar).toHaveBeenCalled();
    expect(espiaAlerta).not.toHaveBeenCalled();
  });
});

describe('M6: «Guardar en Mis comidas» en el modal', () => {
  const COMIDA = { id: 'c1', fecha: HOY, tipo: 'Comida', nombre: 'Lentejas', calorias: 420, proteinas: 22, carbohidratos: 50, grasas: 15 };

  test('guarda lo guardado; con cambios pide guardar antes', async () => {
    const onGuardarEnMisComidas = jest.fn().mockResolvedValue('Guardada en Mis comidas');
    await render(<ModalComidaManual visible comidaInicial={COMIDA} onCerrar={jest.fn()} onGuardar={jest.fn()} onGuardarEnMisComidas={onGuardarEnMisComidas} />);
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: /^Guardar en Mis comidas/ }));
    });
    expect(onGuardarEnMisComidas).toHaveBeenCalledWith({ nombre: 'Lentejas', calorias: 420, proteinas: 22, carbohidratos: 50, grasas: 15 });
    expect(screen.getByText('Guardada en Mis comidas')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Calorías en kilocalorías'), '500');
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: /^Guardar en Mis comidas/ }));
    });
    expect(onGuardarEnMisComidas).toHaveBeenCalledTimes(1);
    expect(espiaAlerta.mock.calls.at(-1)[0]).toBe('Guarda los cambios antes');
  });

  test('al crear no aparece', async () => {
    await render(<ModalComidaManual visible onCerrar={jest.fn()} onGuardar={jest.fn()} onGuardarEnMisComidas={jest.fn()} />);
    expect(screen.queryByRole('button', { name: /^Guardar en Mis comidas/ })).toBeNull();
  });
});

describe('Nutrición: botón, añadir, Mis comidas y «aproximado»', () => {
  const montar = async (props = {}) => {
    await render(<NutricionView perfilUsuario={PERFIL} {...props} />);
    await vaciar();
  };
  const abrirBuscar = async () => {
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Buscar plato en la lista de platos comunes' }));
    });
    await vaciar();
  };
  const esperarHojas = async () => {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 260));
    });
  };

  // Spec 293 (CA-7): «Buscar plato» es el botón de icono de la barra fija «Anotar comida» (sin texto visible).
  test('M4: «Buscar plato» se ve sin clave y con la letra más grande', async () => {
    fijarTamanoTexto('muy_grande');
    await montar();
    expect(within(screen.getByTestId('barra-anotar-comida')).getByRole('button', { name: 'Buscar plato en la lista de platos comunes' })).toBeTruthy();
  });

  test('CA-3: «Arroz con pollo» con 1½ y «Comida» guarda 900 kcal aproximadas y se ve en el día', async () => {
    await montar();
    await abrirBuscar();
    await fireEvent.changeText(screen.getByLabelText('Buscar plato'), 'pollo arroz');
    await fireEvent.press(screen.getByRole('button', { name: /^Arroz con pollo, 1 plato mediano/ }));
    await esperarHojas();
    await fireEvent.press(screen.getByRole('radio', { name: '1½ porciones' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Momento del día: Comida' }));
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Añadir como Comida' }));
    });
    await vaciar();
    const guardadas = JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_COMIDAS));
    expect(guardadas[0]).toMatchObject({
      nombre: 'Arroz con pollo',
      tipo: 'Comida',
      fecha: HOY,
      calorias: 900,
      proteinas: 52.5,
      carbohidratos: 105,
      grasas: 27,
      detalles: DETALLES_APROXIMADO,
    });
    expect(screen.getByText('aproximado')).toBeTruthy();
    expect(screen.queryByText('Nota de la IA')).toBeNull();
  });

  test('CA-5: con clave, «Calcular con IA» abre el modal manual con el nombre y calcula una vez', async () => {
    conClave();
    const espia = espiar(gemini, 'analizarComidaPorTexto').mockResolvedValue(RESPUESTA_IA);
    await montar();
    await abrirBuscar();
    await fireEvent.changeText(screen.getByLabelText('Buscar plato'), 'pozole de la abuela');
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Calcular "pozole de la abuela" con IA' }));
    });
    await esperarHojas();
    await vaciar();
    expect(screen.getByText('Registrar comida')).toBeTruthy();
    expect(screen.getByDisplayValue('pozole de la abuela')).toBeTruthy();
    expect(espia).toHaveBeenCalledTimes(1);
    expect(espia.mock.calls[0][0]).toBe('pozole de la abuela');
  });

  test('CA-4: guardar en Mis comidas, actualizar y el tope de 50', async () => {
    await AsyncStorage.setItem(
      STORAGE_KEY_COMIDAS,
      JSON.stringify([{ id: 'c1', fecha: HOY, tipo: 'Comida', nombre: 'Lentejas', descripcion: 'Lentejas', calorias: 420, proteinas: 22, carbohidratos: 50, grasas: 15, detalles: '' }])
    );
    await montar();
    const guardarMia = async () => {
      await act(async () => {
        await fireEvent.press(screen.getByRole('button', { name: 'Editar Lentejas' }));
      });
      await act(async () => {
        await fireEvent.press(screen.getByRole('button', { name: /^Guardar en Mis comidas/ }));
      });
    };
    await guardarMia();
    expect(screen.getByText('Guardada en Mis comidas')).toBeTruthy();
    expect((await cargarMisComidas()).map((c) => c.nombre)).toEqual(['Lentejas']);
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: /^Guardar en Mis comidas/ }));
    });
    expect(screen.getByText('Actualizada en Mis comidas')).toBeTruthy();
    // Con 50 otras, el aviso y nada nuevo.
    const otras = Array.from({ length: MAX_MIS_COMIDAS }, (_, i) => ({ id: `o${i}`, nombre: `Otra ${i}`, kcal: 1, proteinas: 0, carbohidratos: 0, grasas: 0 }));
    await AsyncStorage.setItem(STORAGE_KEY_MIS_COMIDAS, JSON.stringify(otras));
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: /^Guardar en Mis comidas/ }));
    });
    expect(espiaAlerta.mock.calls.at(-1)[1]).toBe(AVISO_TOPE_MIS_COMIDAS);
    expect(await cargarMisComidas()).toHaveLength(MAX_MIS_COMIDAS);
  });

  test('Mis comidas sale arriba en la hoja y se añade sin «aproximado»', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_MIS_COMIDAS, JSON.stringify([MIA]));
    await montar();
    await abrirBuscar();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Bowl de la casa, 520 kilocalorías, de Mis comidas' })).toBeTruthy());
    await fireEvent.press(screen.getByRole('button', { name: 'Bowl de la casa, 520 kilocalorías, de Mis comidas' }));
    await esperarHojas();
    await fireEvent.press(screen.getByRole('radio', { name: '2 porciones' }));
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: /^Añadir como/ }));
    });
    await vaciar();
    const guardadas = JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_COMIDAS));
    expect(guardadas[0]).toMatchObject({ nombre: 'Bowl de la casa', calorias: 1040, detalles: '' });
  });
});
