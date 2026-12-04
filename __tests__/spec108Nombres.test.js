/**
 * Spec 108 (RF-6, CA-6): el nombre accesible de cada botón empieza por su texto visible.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen } from '@testing-library/react-native';
import NutricionView from '../src/components/NutricionView';
import { abrirHojaAnotar } from '../test-utils/anotarComida';
import TarjetaAgua from '../src/components/nutricion/TarjetaAgua';
import HojaRegistro from '../src/components/inicio/HojaRegistro';
import TarjetaSiguienteAccion from '../src/components/inicio/TarjetaSiguienteAccion';
import EntrenamientosView from '../src/components/EntrenamientosView';
import MenuBienvenida from '../src/components/MenuBienvenida';
import EstudioConCrono from '../test-utils/EstudioConCrono';
import BotonesAjusteSerie from '../src/components/entrenamientos/BotonesAjusteSerie';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import * as sonidos from '../src/services/sonidos';
import { obtenerFechaLocal } from '../src/services/storage';

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);
jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
jest.mock('../src/components/SesionEstudioModal', () => () => null);
jest.mock('../src/components/GestionMateriasModal', () => () => null);
jest.mock('../src/components/DetalleSesionEstudioModal', () => () => null);

const HOY = obtenerFechaLocal();
const PERFIL = {
  nombre: 'Ian',
  sexo: 'Hombre',
  pesoKgActual: 80,
  pesoKgBase: 80,
  alturaCm: 180,
  fechaNacimiento: '1996-01-01',
  objetivo: 'Mantenimiento',
  onboardingCompletado: true,
};

/** Texto visible de un nodo: los textos de sus hijos, sin los que se ocultan al lector. */
const textoVisible = (nodo) => {
  if (typeof nodo === 'string' || typeof nodo === 'number') return String(nodo);
  if (!nodo || !nodo.children) return '';
  if (nodo.props?.['aria-hidden'] || nodo.props?.importantForAccessibility === 'no') return '';
  return nodo.children.map(textoVisible).join('');
};

// Los iconos se pintan con glifos del área privada de Unicode: no son texto que se lea.
const normalizar = (t) =>
  String(t || '')
    .replace(/[\uE000-\uF8FF]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

/** Cada botón con texto visible tiene un nombre que empieza por ese texto. */
const comprobarBotones = (nombres) => {
  nombres.forEach((nombre) => {
    const boton = screen.getByRole('button', { name: nombre });
    const visible = normalizar(textoVisible(boton));
    expect(visible).not.toBe('');
    // `nombre` es el nombre accesible con el que RNTL encontró el botón.
    expect(normalizar(nombre).startsWith(visible)).toBe(true);
  });
};

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

describe('CA-6: el nombre empieza por el texto visible', () => {
  test('Nutrición: Foto de la comida, Galería y Manual', async () => {
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue('clave-ficticia-de-prueba');
    await render(<NutricionView perfilUsuario={PERFIL} />);
    await act(async () => {});
    // Spec 293 (CA-7): las tres opciones viven en la hoja «Anotar comida».
    await abrirHojaAnotar();
    comprobarBotones([
      'Foto de la comida: escanear con la cámara',
      'Galería: elegir foto de comida',
      'Manual: registrar comida a mano, sin foto',
    ]);
  });

  test('Agua de Nutrición: + 250 ml y − 250 ml', async () => {
    await render(<TarjetaAgua fecha={HOY} metaGuardada={2000} />);
    await act(async () => {});
    comprobarBotones(['+ 250 ml: añadir un vaso de agua', '− 250 ml: quitar un vaso de agua']);
  });

  test('Hoja de registro: 250 ml', async () => {
    await render(<HojaRegistro visible fechaHoy={HOY} onCerrar={jest.fn()} onElegir={jest.fn()} />);
    await act(async () => {});
    comprobarBotones(['250 ml: sumar un vaso de agua']);
  });

  test('Siguiente acción: + 250 ml', async () => {
    const sugerencia = { id: 'agua', texto: 'Te falta agua.', accion: { id: 'agua', texto: '+ 250 ml', icono: 'droplet' } };
    await render(<TarjetaSiguienteAccion sugerencia={sugerencia} fechaHoy={HOY} />);
    await act(async () => {});
    comprobarBotones(['+ 250 ml: sumar un vaso de agua']);
  });

  test('Entrenos: Empezar ejercicio, Rutinas y Registrar cardio', async () => {
    await render(<EntrenamientosView entrenamientos={[]} diasConActividad={[]} onEntrenamientosActualizados={jest.fn()} />);
    await act(async () => {});
    comprobarBotones(['Empezar ejercicio', 'Rutinas: abrir la lista', 'Cardio: registrar']);
  });

  test('Inicio: Ver año', async () => {
    await render(
      <MenuBienvenida
        fechaHoy={HOY}
        entrenamientos={[]}
        resumenAnual={{}}
        perfilUsuario={PERFIL}
        onIrAFitnessTracker={jest.fn()}
        onIrANutricion={jest.fn()}
        onIrAHeatmap={jest.fn()}
        onAbrirConfiguracion={jest.fn()}
        onAbrirEdicionPerfil={jest.fn()}
      />
    );
    await act(async () => {});
    comprobarBotones(['Ver año completo']);
  });

  test('Estudio: Nueva sesión y Cronómetro', async () => {
    await render(
      <EstudioConCrono
        sesionesExternas={[]}
        materiasExternas={[{ id: 'm1', nombre: 'Historia', categoria: 'Escuela' }]}
        datosCargados
        onSesionesActualizadas={jest.fn()}
        onMateriasActualizadas={jest.fn()}
      />
    );
    await act(async () => {});
    // Spec 308 (CA-2): con letra grande (fontScale 2 del entorno de pruebas) «Cronómetro» va solo con icono
    // y conserva su nombre accesible.
    comprobarBotones(['Nueva sesión de estudio']);
    expect(screen.getByRole('button', { name: 'Cronómetro de estudio: iniciar' })).toBeTruthy();
  });

  test('Sesión en vivo (Spec 120): ± del peso y de las reps', async () => {
    const { rerender } = await render(<BotonesAjusteSerie campo="peso" serie={2} onAjustar={jest.fn()} />);
    comprobarBotones(['+2,5\u00A0kg: sumar a la serie 2', '\u22122,5\u00A0kg: restar a la serie 2']);
    await rerender(<BotonesAjusteSerie campo="repeticiones" serie={1} onAjustar={jest.fn()} />);
    comprobarBotones(['+1\u00A0rep: sumar a la serie 1', '\u22121\u00A0rep: restar a la serie 1']);
  });
});
