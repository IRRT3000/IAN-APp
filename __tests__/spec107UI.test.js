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
import * as alertUtils from '../src/utils/alertUtils';
import * as ImagePicker from 'expo-image-picker';
import { RETARDO_TRAS_ALERTA_MS } from '../src/utils/textosIA';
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
  // Spec 290 (CA-8): los objetivos están en la hoja de la fila «Objetivo»; al elegir, se cierra y se aplica después.
  const abrirHoja = () => fireEvent.press(screen.getByRole('button', { name: /^Objetivo, / }));
  const chipsObjetivo = async () => {
    await abrirHoja();
    return screen.getAllByRole('radio');
  };
  const elegir = async (nombre) => {
    await abrirHoja();
    await fireEvent.press(screen.getByRole('radio', { name: nombre }));
    await act(async () => {
      await new Promise((resolver) => setTimeout(resolver, RETARDO_TRAS_ALERTA_MS + 10));
    });
  };

  beforeEach(async () => {
    await AsyncStorage.clear();
    deshacer.reiniciarDeshacerParaTests();
  });

  test('CA-5: tocar «Volumen» lo guarda con la marca y el chip queda marcado; otra vez no hace nada', async () => {
    const anunciar = jest.spyOn(accesibilidad, 'anunciar').mockImplementation(() => {});
    await montar();
    (await chipsObjetivo()).forEach((c) => expect(c).not.toBeChecked());
    await fireEvent.press(screen.getByRole('button', { name: 'Cerrar' }));
    await elegir('Ganar músculo');
    expect(await cargarPerfilUsuario()).toMatchObject({ objetivo: 'Volumen', objetivoElegido: true });
    await abrirHoja();
    expect(screen.getByRole('radio', { name: 'Ganar músculo' })).toBeChecked();
    await fireEvent.press(screen.getByRole('button', { name: 'Cerrar' }));
    expect(anunciar).toHaveBeenCalledWith('Objetivo Ganar músculo guardado');

    const ofrecer = jest.spyOn(deshacer, 'ofrecerDeshacer');
    AsyncStorage.setItem.mockClear();
    await elegir('Ganar músculo');
    expect(ofrecer).not.toHaveBeenCalled();
    expect(AsyncStorage.setItem).not.toHaveBeenCalledWith(STORAGE_KEY_PERFIL, expect.anything());
  });

  test('revisión: la segunda elección sin perfil ofrece Deshacer sin decir que las metas se recalculan', async () => {
    jest.spyOn(accesibilidad, 'anunciar').mockImplementation(() => {});
    const cargarMeta = jest.spyOn(storage, 'cargarMetaNutricion');
    const ofrecer = jest.spyOn(deshacer, 'ofrecerDeshacer');
    await montar();
    await elegir('Ganar músculo');
    await elegir('Bajar de peso');
    expect(ofrecer).toHaveBeenCalledTimes(1);
    expect(ofrecer.mock.calls[0][0].texto).toBe('Objetivo: Bajar de peso');
    expect(cargarMeta).not.toHaveBeenCalled();
  });

  test('CA-5: un perfil sin la marca no tiene ningún chip marcado', async () => {
    await montar({ ...SIN_PERFIL, objetivo: 'Volumen' });
    expect(screen.getByRole('button', { name: 'Objetivo, Sin elegir' })).toBeTruthy();
    (await chipsObjetivo()).forEach((c) => expect(c).not.toBeChecked());
  });

  // Spec 290 (CA-6): «Nuevas» ofrece Cámara y Galería en nativo; en la web abre la galería sin preguntar.
  test('CA-6: en nativo «Nuevas» ofrece la cámara y la galería', async () => {
    const alerta = jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
    await montar();
    await fireEvent.press(screen.getByRole('button', { name: 'Nuevas fotos de progreso' }));
    expect(alerta.mock.calls[0][2].map((b) => b.text)).toEqual(['Cámara', 'Galería', 'Cancelar']);
    alerta.mockRestore();
  });

  test('CA-6: en la web no hay cámara y «Nuevas» abre la galería', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    const alerta = jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
    const galeria = jest.spyOn(ImagePicker, 'launchImageLibraryAsync').mockResolvedValue({ canceled: true });
    await montar();
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Nuevas fotos de progreso' }));
    });
    expect(alerta).not.toHaveBeenCalled();
    expect(galeria).toHaveBeenCalled();
    alerta.mockRestore();
    galeria.mockRestore();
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
