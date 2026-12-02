/**
 * Spec 107: toques fantasma (RF-3, CA-3), objetivo sin perfil (RF-5, CA-5), cámara en la web (RF-6, CA-6),
 * contador del nombre de materia (RF-7, CA-7) y orden del día en Entrenos (RF-8, CA-8).
 */
import '../test-utils/setupComponentes';
import React, { useState } from 'react';
import { Platform, Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import ModalAccesible from '../src/components/ModalAccesible';
import { MS_SIN_TOQUES_TRAS_MODAL } from '../src/utils/ultimoCierreModal';
import BarraNavegacionInferior from '../src/components/BarraNavegacionInferior';
import CambioFisicoView from '../src/components/CambioFisicoView';
import SesionEstudioModal from '../src/components/SesionEstudioModal';
import GestionMateriasModal from '../src/components/GestionMateriasModal';
import * as storage from '../src/services/storage';
import * as accesibilidad from '../src/utils/accesibilidad';
import * as deshacer from '../src/utils/deshacer';
import { TOKENS } from '../src/theme/tokens';

const { STORAGE_KEY_PERFIL, cargarPerfilUsuario } = storage;

afterEach(() => {
  jest.restoreAllMocks();
});

describe('CA-3: sin toques fantasma tras cerrar un modal', () => {
  function Pantalla({ onCambiarVista }) {
    const [abierto, setAbierto] = useState(true);
    return (
      <>
        <ModalAccesible visible={abierto} onRequestClose={() => setAbierto(false)}>
          <Text onPress={() => setAbierto(false)}>Cerrar modal</Text>
        </ModalAccesible>
        <BarraNavegacionInferior vistaActiva="bienvenida" onCambiarVista={onCambiarVista} />
      </>
    );
  }

  test('una pestaña pulsada antes de 400 ms no cambia de vista; a los 450 ms sí', async () => {
    let ahora = 10000;
    jest.spyOn(Date, 'now').mockImplementation(() => ahora);
    const onCambiarVista = jest.fn();
    await render(<Pantalla onCambiarVista={onCambiarVista} />);
    await fireEvent.press(screen.getByText('Cerrar modal'));
    expect(MS_SIN_TOQUES_TRAS_MODAL).toBe(400);
    ahora += 390;
    await fireEvent.press(screen.getByRole('tab', { name: 'Estudio' }));
    expect(onCambiarVista).not.toHaveBeenCalled();
    ahora += 60;
    await fireEvent.press(screen.getByRole('tab', { name: 'Estudio' }));
    expect(onCambiarVista).toHaveBeenCalledWith('estudio');
  });

  test('sin ningún modal cerrado, la pestaña responde al momento', async () => {
    const onCambiarVista = jest.fn();
    await render(<BarraNavegacionInferior vistaActiva="bienvenida" onCambiarVista={onCambiarVista} />);
    await fireEvent.press(screen.getByRole('tab', { name: 'Estudio' }));
    expect(onCambiarVista).toHaveBeenCalledWith('estudio');
  });
});

describe('Físico sin perfil completo', () => {
  function Envoltorio({ perfilInicial }) {
    const [perfil, setPerfil] = useState(perfilInicial);
    return (
      <CambioFisicoView
        cambiosExternos={[]}
        entrenamientosHoy={[]}
        comidasHoy={[]}
        perfilExterno={perfil}
        perfilUsuario={perfil}
        onPerfilActualizado={setPerfil}
      />
    );
  }
  const SIN_PERFIL = { objetivo: 'Mantenimiento', onboardingSaltado: true, onboardingCompletado: false };

  const montar = async (perfil = SIN_PERFIL) => {
    await AsyncStorage.setItem(STORAGE_KEY_PERFIL, JSON.stringify(perfil));
    await render(<Envoltorio perfilInicial={perfil} />);
    await act(async () => {});
  };
  const chipsObjetivo = () =>
    screen.getAllByRole('radio').filter((r) => /^Objetivo /.test(r.props.accessibilityLabel || ''));

  beforeEach(async () => {
    await AsyncStorage.clear();
    deshacer.reiniciarDeshacerParaTests();
  });

  test('CA-5: tocar «Volumen» lo guarda con la marca y el chip queda marcado; otra vez no hace nada', async () => {
    const anunciar = jest.spyOn(accesibilidad, 'anunciar').mockImplementation(() => {});
    await montar();
    chipsObjetivo().forEach((c) => expect(c).not.toBeChecked());
    await fireEvent.press(screen.getByRole('radio', { name: 'Objetivo Ganar músculo' }));
    await act(async () => {});
    expect(await cargarPerfilUsuario()).toMatchObject({ objetivo: 'Volumen', objetivoElegido: true });
    expect(screen.getByRole('radio', { name: 'Objetivo Ganar músculo' })).toBeChecked();
    expect(anunciar).toHaveBeenCalledWith('Objetivo Ganar músculo guardado');

    const ofrecer = jest.spyOn(deshacer, 'ofrecerDeshacer');
    AsyncStorage.setItem.mockClear();
    await fireEvent.press(screen.getByRole('radio', { name: 'Objetivo Ganar músculo' }));
    await act(async () => {});
    expect(ofrecer).not.toHaveBeenCalled();
    expect(AsyncStorage.setItem).not.toHaveBeenCalledWith(STORAGE_KEY_PERFIL, expect.anything());
  });

  test('revisión: la segunda elección sin perfil ofrece Deshacer sin decir que las metas se recalculan', async () => {
    jest.spyOn(accesibilidad, 'anunciar').mockImplementation(() => {});
    const cargarMeta = jest.spyOn(storage, 'cargarMetaNutricion');
    const ofrecer = jest.spyOn(deshacer, 'ofrecerDeshacer');
    await montar();
    await fireEvent.press(screen.getByRole('radio', { name: 'Objetivo Ganar músculo' }));
    await act(async () => {});
    await fireEvent.press(screen.getByRole('radio', { name: 'Objetivo Bajar de peso' }));
    await act(async () => {});
    expect(ofrecer).toHaveBeenCalledTimes(1);
    expect(ofrecer.mock.calls[0][0].texto).toBe('Objetivo: Bajar de peso');
    expect(cargarMeta).not.toHaveBeenCalled();
  });

  test('CA-5: un perfil sin la marca no tiene ningún chip marcado', async () => {
    await montar({ ...SIN_PERFIL, objetivo: 'Volumen' });
    chipsObjetivo().forEach((c) => expect(c).not.toBeChecked());
  });

  test('CA-6: en nativo está el botón de la cámara', async () => {
    await montar();
    expect(screen.getByRole('button', { name: 'Cámara: tomar foto' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Galería: elegir fotos, hasta 10' })).toBeTruthy();
  });

  test('CA-6: en la web no hay botón de la cámara y queda la galería', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    await montar();
    expect(screen.queryByRole('button', { name: 'Cámara: tomar foto' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Galería: elegir fotos, hasta 10' })).toBeTruthy();
  });
});

describe('CA-7: contador del nombre de materia', () => {
  const MATERIAS = [{ id: 'm1', nombre: 'Matemáticas', categoria: 'Escuela' }];
  const HOY = '2026-11-29';
  const SESENTA = 'a'.repeat(60);
  const pulsar = (nombre) => fireEvent.press(screen.getByRole('button', { name: nombre }));
  const colorDe = (nodo) => [].concat(nodo.props.style).flat(Infinity).filter(Boolean).reduce((c, e) => e.color ?? c, null);

  const comprobar = async (etiquetaCampo, inicial = '0/60') => {
    const anunciar = jest.spyOn(accesibilidad, 'anunciar').mockImplementation(() => {});
    expect(screen.getByText(inicial)).toBeTruthy();
    expect(colorDe(screen.getByText(inicial))).toBe(TOKENS.colors.textMuted);
    await fireEvent.changeText(screen.getByLabelText(etiquetaCampo), SESENTA);
    expect(colorDe(screen.getByText('60/60'))).toBe(TOKENS.colors.danger);
    expect(anunciar).toHaveBeenCalledWith('Máximo 60 caracteres');
    expect(anunciar.mock.calls.filter(([m]) => m === 'Máximo 60 caracteres')).toHaveLength(1);
  };

  test('materia rápida en la sesión', async () => {
    await render(
      <SesionEstudioModal
        visible
        fechaSeleccionada={HOY}
        fechaHoy={HOY}
        materias={MATERIAS}
        onCerrar={jest.fn()}
        onGuardar={jest.fn()}
        onCrearMateria={jest.fn()}
      />
    );
    await pulsar('Nueva materia');
    await comprobar('Nombre de la nueva materia');
  });

  test('materia nueva en Gestión', async () => {
    await render(<GestionMateriasModal visible materias={MATERIAS} onCerrar={jest.fn()} onCrearMateria={jest.fn()} />);
    await pulsar('Crear nueva materia');
    await comprobar('Nombre de la nueva materia');
  });

  test('edición de una materia', async () => {
    await render(<GestionMateriasModal visible materias={MATERIAS} onCerrar={jest.fn()} onEditarMateria={jest.fn()} />);
    await pulsar('Editar materia Matemáticas');
    await comprobar('Nombre de la materia', '11/60');
  });
});
