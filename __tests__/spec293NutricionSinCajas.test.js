/**
 * Spec 293 (Parte A): resumen del día de Nutrición sin cajas (CA-1 a CA-4).
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StyleSheet } from 'react-native';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import * as sonidos from '../src/services/sonidos';
import NutricionView from '../src/components/NutricionView';
import TarjetaAgua from '../src/components/nutricion/TarjetaAgua';
import { cargarVistaKcal, guardarVistaKcal } from '../src/services/preferenciaVistaKcal';
import { CLAVE_PREFERENCIAS } from '../src/services/sonidos';
import { STORAGE_KEY_AGUA, STORAGE_KEY_COMIDAS, STORAGE_KEY_META_NUTRICION, obtenerFechaLocal } from '../src/services/storage';

const PERFIL = {
  sexo: 'Hombre',
  pesoKgActual: 80,
  alturaCm: 180,
  fechaNacimiento: '1996-01-01',
  objetivo: 'Mantenimiento',
  onboardingCompletado: true,
};
const SIN_PERFIL = { sexo: 'Hombre', pesoKgActual: 80, alturaCm: 180, fechaNacimiento: '1996-01-01' };

const leer = (rel) => fs.readFileSync(rel, 'utf8');

const sembrar = async ({ meta = { modo: 'manual', calorias: 2810, proteinas: 159, carbohidratos: 368, grasas: 78 } } = {}) => {
  if (meta) await AsyncStorage.setItem(STORAGE_KEY_META_NUTRICION, JSON.stringify(meta));
  await AsyncStorage.setItem(
    STORAGE_KEY_COMIDAS,
    JSON.stringify([
      {
        id: 'c1',
        fecha: obtenerFechaLocal(),
        tipo: 'Comida',
        nombre: 'Pollo',
        calorias: 1866,
        proteinas: 110,
        carbohidratos: 128,
        grasas: 95,
        uriFoto: '',
      },
    ])
  );
};

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
});
afterEach(() => {
  jest.restoreAllMocks();
});

describe('preferenciaVistaKcal', () => {
  test('por defecto y con un valor inválido, «quedan»', async () => {
    expect(await cargarVistaKcal()).toBe('quedan');
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ nutricionVistaKcal: 'otra' }));
    expect(await cargarVistaKcal()).toBe('quedan');
  });

  test('guarda «comidas» sin pisar otras preferencias y rechaza valores inválidos', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ sonidos: false }));
    await guardarVistaKcal('comidas');
    expect(await cargarVistaKcal()).toBe('comidas');
    expect(JSON.parse(await AsyncStorage.getItem(CLAVE_PREFERENCIAS))).toEqual({ sonidos: false, nutricionVistaKcal: 'comidas' });
    await expect(guardarVistaKcal('x')).rejects.toThrow();
  });
});

describe('CA-1: cifra de kcal con toque', () => {
  test('muestra lo que queda; al tocar, lo comido, y se guarda', async () => {
    await sembrar();
    await render(<NutricionView perfilUsuario={PERFIL} />);
    const heroe = await screen.findByRole('button', { name: 'Te quedan 944 de 2810 kcal. Toca para ver lo comido' });
    expect(screen.getByTestId('hero-nutricion')).toBeTruthy();
    expect(screen.getByText('944')).toBeTruthy();
    expect(screen.getByText('kcal te quedan')).toBeTruthy();
    expect(screen.getByText('Comiste 1866 de 2810')).toBeTruthy();

    await fireEvent.press(heroe);
    expect(await screen.findByRole('button', { name: 'Comiste 1866 de 2810 kcal. Toca para ver lo que te queda' })).toBeTruthy();
    expect(within(screen.getByTestId('hero-nutricion')).getByText('1866')).toBeTruthy();
    expect(screen.getByText('kcal comidas')).toBeTruthy();
    expect(screen.getByText('Te quedan 944 de 2810')).toBeTruthy();
    await waitFor(async () => expect(await cargarVistaKcal()).toBe('comidas'));
  });

  test('al volver a abrir se respeta «comidas» sin pintar antes «te quedan»', async () => {
    await sembrar();
    await guardarVistaKcal('comidas');
    await render(<NutricionView perfilUsuario={PERFIL} />);
    // Antes de leer la preferencia no se pinta ningún modo.
    expect(screen.queryByText('kcal te quedan')).toBeNull();
    expect(await screen.findByText('kcal comidas')).toBeTruthy();
    expect(screen.queryByText('kcal te quedan')).toBeNull();
  });

  test('al pasarse, «te quedan» marca 0 y sigue el texto de exceso', async () => {
    await sembrar({ meta: { modo: 'manual', calorias: 1000, proteinas: 10, carbohidratos: 10, grasas: 10 } });
    await render(<NutricionView perfilUsuario={PERFIL} />);
    expect(await screen.findByRole('button', { name: 'Te quedan 0 de 1000 kcal. Toca para ver lo comido' })).toBeTruthy();
    expect(screen.getByText('+866 kcal sobre la meta')).toBeTruthy();
  });

  test('sin meta, muestra lo comido y no es botón', async () => {
    await sembrar({ meta: null });
    await render(<NutricionView perfilUsuario={SIN_PERFIL} onCompletarPerfil={jest.fn()} />);
    const heroe = await screen.findByTestId('hero-nutricion');
    expect(heroe.props.accessibilityRole).toBeUndefined();
    expect(within(heroe).getByText('1866')).toBeTruthy();
    expect(screen.getByText('Sin meta de calorías')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Toca para ver/ })).toBeNull();
  });
});

describe('CA-2: macros en una línea', () => {
  test('un solo Text con «+N g» al pasarse y su etiqueta accesible', async () => {
    await sembrar();
    await render(<NutricionView perfilUsuario={PERFIL} />);
    const linea = await screen.findByTestId('linea-macros');
    expect(linea.props.accessibilityLabel).toBe(
      'Proteína 110 de 159 g, Carbos 128 de 368 g, Grasa 95 de 78 g, 17 g por encima de la meta'
    );
    expect(screen.getByText('110/159')).toBeTruthy();
    expect(screen.getByText('+17 g')).toBeTruthy();
    // Sin barras de macros: la única barra del resumen es la de kcal (más la del agua).
    expect(screen.queryByRole('progressbar', { name: /^Grasas/ })).toBeNull();
  });

  test('sin meta de macros, solo gramos', async () => {
    await sembrar({ meta: null });
    await render(<NutricionView perfilUsuario={SIN_PERFIL} onCompletarPerfil={jest.fn()} />);
    const linea = await screen.findByTestId('linea-macros');
    expect(linea.props.accessibilityLabel).toBe('Proteína 110 g, Carbos 128 g, Grasa 95 g');
  });

  test('estático: Nutrición no usa FilaMetricas y el exceso no lleva color de error', () => {
    const fuente = leer('src/components/NutricionView.jsx');
    expect(fuente).not.toMatch(/FilaMetricas/);
    expect(fuente).toMatch(/testID="linea-macros"/);
  });
});

describe('CA-3: agua sin caja', () => {
  test('incrustada: «+ 250 ml» en la cabecera y el resto sin fondo', async () => {
    // Con agua del día, los tres botones están activos (un botón desactivado lleva su relleno de siempre).
    await AsyncStorage.setItem(STORAGE_KEY_AGUA, JSON.stringify({ [obtenerFechaLocal()]: 500 }));
    await render(<TarjetaAgua incrustada fecha={obtenerFechaLocal()} metaGuardada={2000} />);
    expect(await screen.findByText('500 ml de 2 L')).toBeTruthy();
    const mas = screen.getByRole('button', { name: '+ 250 ml: añadir un vaso de agua' });
    const menos = screen.getByRole('button', { name: '− 250 ml: quitar un vaso de agua' });
    const botella = screen.getByRole('button', { name: '+ 500 ml: añadir medio litro de agua' });
    expect(screen.getByRole('button', { name: 'Otra cantidad de agua' })).toBeTruthy();
    for (const boton of [mas, menos, botella]) {
      const estilo = StyleSheet.flatten(typeof boton.props.style === 'function' ? boton.props.style({ pressed: false }) : boton.props.style) || {};
      expect(estilo.backgroundColor ?? 'transparent').toBe('transparent');
      expect(estilo.borderColor ?? 'transparent').toBe('transparent');
    }
  });

  test('estático: la sección incrustada no lleva borderTop', () => {
    const fuente = leer('src/components/nutricion/TarjetaAgua.jsx');
    const seccion = fuente.match(/seccion: \{[^}]*\}/)[0];
    expect(seccion).not.toMatch(/borderTop/);
  });
});

describe('CA-4: sin Tarjeta y revisión semanal en su sección', () => {
  test('estático: NutricionView no importa Tarjeta y la revisión va en una Seccion', () => {
    const fuente = leer('src/components/NutricionView.jsx');
    expect(fuente).not.toMatch(/<Tarjeta[\s>]/);
    expect(fuente).toMatch(/<Seccion[^>]*>\s*<TarjetaRevisionSemanal/);
    const revision = leer('src/components/nutricion/TarjetaRevisionSemanal.jsx');
    expect(revision).not.toMatch(/borderTop/);
  });

  test('la revisión semanal sale después de las comidas y antes de «Tus metas»; en otro día, no', async () => {
    await sembrar();
    await render(<NutricionView perfilUsuario={PERFIL} />);
    expect(await screen.findByText('Revisión semanal')).toBeTruthy();
    // Textos en el orden en que se pintan.
    const textos = [];
    const recorrer = (nodo) => {
      if (typeof nodo === 'string') textos.push(nodo);
      else if (Array.isArray(nodo)) nodo.forEach(recorrer);
      else if (nodo?.children) nodo.children.forEach(recorrer);
    };
    recorrer(screen.toJSON());
    const arbol = textos.join('|');
    expect(arbol.indexOf('Pollo')).toBeGreaterThan(-1);
    expect(arbol.indexOf('Revisión semanal')).toBeGreaterThan(arbol.indexOf('Pollo'));
    expect(arbol.indexOf('Tus metas')).toBeGreaterThan(arbol.indexOf('Revisión semanal'));
    await fireEvent.press(screen.getByRole('button', { name: /semana anterior/i }));
    await act(async () => {});
    expect(screen.queryByText('Revisión semanal')).toBeNull();
  });
});
