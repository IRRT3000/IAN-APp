/**
 * Spec 283: metas y perfil que respetan lo que elegiste (aviso de menor con cualquier déficit, macros con su
 * regla al cambiar las kcal, estatura redondeada en la tarjeta y «Peso de hoy» en «Editar perfil»).
 */
import '../test-utils/setupComponentes';
import React, { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import CambioFisicoView from '../src/components/CambioFisicoView';
import OnboardingBienvenidaModal from '../src/components/OnboardingBienvenidaModal';
import * as storage from '../src/services/storage';
import * as deshacer from '../src/utils/deshacer';
import * as alertUtils from '../src/utils/alertUtils';
import * as preferenciaMetaAgua from '../src/services/preferenciaMetaAgua';
import * as preferenciaMetaSemanal from '../src/services/preferenciaMetaSemanal';
import { detalleMetaNutricional, macrosParaKcal } from '../src/utils/metaNutricional';
import { avanzarTiempo, escribir, pulsarEtiqueta, pulsarTexto, rellenarPasoActual, rellenarYContinuar } from '../test-utils/altaOnboarding';
import { RETARDO_TRAS_ALERTA_MS } from '../src/utils/textosIA';

const { STORAGE_KEY_META_NUTRICION, STORAGE_KEY_PERFIL, cargarPerfilUsuario } = storage;

const TEXTO_MENOR = 'Usaremos un ajuste suave. Antes de hacer dieta, consúltalo con un profesional de la salud.';

describe('CA-1: aviso de menor con cualquier objetivo con déficit', () => {
  const anio = new Date().getFullYear();
  const MENOR = {
    nombre: 'Sofía',
    sexo: 'Mujer',
    fechaNacimiento: `${anio - 17}-01-01`,
    alturaCm: 160,
    pesoKgActual: 52,
    objetivo: 'Mantenimiento',
    nivelActividad: 'ligera',
    diasEntrenoSemana: 3,
    onboardingCompletado: true,
  };
  const ADULTO = { ...MENOR, nombre: 'Ana', fechaNacimiento: `${anio - 30}-01-01` };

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
  const montar = async (perfil) => {
    await AsyncStorage.setItem(STORAGE_KEY_PERFIL, JSON.stringify(perfil));
    await render(<Envoltorio perfilInicial={perfil} />);
    await act(async () => {});
  };
  const pulsarObjetivo = async (etiqueta) => {
    // Spec 290 (CA-8): el objetivo se elige en la hoja de la fila «Objetivo»; se aplica tras cerrarla.
    await fireEvent.press(screen.getByRole('button', { name: /^Objetivo, / }));
    await fireEvent.press(screen.getByRole('radio', { name: etiqueta }));
    await act(async () => {
      await new Promise((resolver) => setTimeout(resolver, RETARDO_TRAS_ALERTA_MS + 10));
    });
  };
  let alerta;

  beforeEach(async () => {
    await AsyncStorage.clear();
    deshacer.reiniciarDeshacerParaTests();
    alerta = jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('menor: «Perder grasa y ganar músculo» pregunta con su nombre y «Cancelar» no cambia nada', async () => {
    await montar(MENOR);
    await pulsarObjetivo('Perder grasa y ganar músculo');
    expect(alerta).toHaveBeenCalledWith(
      'Perder grasa y ganar músculo con menos de 18 años',
      TEXTO_MENOR,
      [expect.objectContaining({ text: 'Cancelar', style: 'cancel' }), expect.objectContaining({ text: 'Cambiar objetivo' })]
    );
    expect(alerta.mock.calls[0][2][0].onPress).toBeUndefined();
    expect((await cargarPerfilUsuario()).objetivo).toBe('Mantenimiento');
  });

  test('menor: «Bajar de peso» conserva el título de hoy', async () => {
    await montar(MENOR);
    await pulsarObjetivo('Bajar de peso');
    expect(alerta).toHaveBeenCalledWith('Bajar de peso con menos de 18 años', TEXTO_MENOR, expect.any(Array));
  });

  test('menor: «Ganar músculo» no pregunta', async () => {
    await montar(MENOR);
    await pulsarObjetivo('Ganar músculo');
    expect(alerta).not.toHaveBeenCalledWith(expect.stringMatching(/con menos de 18 años$/), expect.anything(), expect.anything());
    expect((await cargarPerfilUsuario()).objetivo).toBe('Volumen');
  });

  test('adulto: «Perder grasa y ganar músculo» no pregunta', async () => {
    await montar(ADULTO);
    await pulsarObjetivo('Perder grasa y ganar músculo');
    expect(alerta).not.toHaveBeenCalledWith(expect.stringMatching(/con menos de 18 años$/), expect.anything(), expect.anything());
    expect((await cargarPerfilUsuario()).objetivo).toBe('Recomposición');
  });
});

describe('CA-2: macrosParaKcal da los macros de detalleMetaNutricional', () => {
  const HOY = new Date(2026, 11, 3);
  const BASE = {
    sexo: 'Hombre',
    fechaNacimiento: '1995-03-01',
    alturaCm: 179,
    pesoKgActual: 82,
    objetivo: 'Mantenimiento',
    nivelActividad: 'ligera',
    diasEntrenoSemana: 4,
    onboardingCompletado: true,
  };
  test.each([
    ['adulto', { ...BASE, preferenciaProteina: 'alta' }],
    ['menor', { ...BASE, sexo: 'Mujer', fechaNacimiento: '2009-06-15', alturaCm: 160, pesoKgActual: 52, objetivo: 'Recomposición' }],
    ['60+ sedentario', { ...BASE, fechaNacimiento: '1960-01-01', nivelActividad: 'sedentaria', diasEntrenoSemana: 0 }],
    ['sin pesas', { ...BASE, objetivo: 'Definición', preferenciaProteina: 'sin_pesas' }],
  ])('%s', (_nombre, perfil) => {
    const detalle = detalleMetaNutricional(perfil, HOY);
    expect(macrosParaKcal(perfil, detalle.calorias, HOY)).toEqual({
      proteinas: detalle.proteinas,
      carbohidratos: detalle.carbohidratos,
      grasas: detalle.grasas,
    });
  });
});

describe('CA-3, CA-4 y CA-5: asistente', () => {
  const AHORA = new Date(2026, 11, 3, 10, 0, 0);

  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.useFakeTimers({ now: AHORA, doNotFake: ['nextTick', 'queueMicrotask'] });
    jest.spyOn(Math, 'random').mockReturnValue(0.5);
    jest.spyOn(preferenciaMetaAgua, 'guardarMetaAgua').mockResolvedValue(3000);
    jest.spyOn(preferenciaMetaSemanal, 'cargarMetaSemanal').mockResolvedValue(4);
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  describe('CA-3: bajar kcal en «Tus metas» no baja la proteína', () => {
    const RAUL = {
      nombre: 'Raúl',
      sexo: 'Hombre',
      fechaNacimiento: '1995-03-01',
      alturaCm: 179,
      pesoKgBase: 82,
      pesoKgActual: 82,
      fechaInicioEntreno: '2024-01-15',
      objetivo: 'Mantenimiento',
      nivelActividad: 'ligera',
      diasEntrenoSemana: 4,
      preferenciaProteina: 'alta',
      onboardingCompletado: true,
    };

    test('25 «Bajar 50 kilocalorías»: proteína 160 g, grasa ≥ 48 g, y así se guarda', async () => {
      await AsyncStorage.setItem(STORAGE_KEY_PERFIL, JSON.stringify(RAUL));
      await render(<OnboardingBienvenidaModal visible modo="metas" perfilInicial={RAUL} onCerrar={jest.fn()} />);
      await avanzarTiempo();
      while (!screen.queryByLabelText('Bajar 50 kilocalorías')) await pulsarTexto('Continuar');
      expect(screen.getByLabelText('Proteína: 160 gramos')).toBeTruthy();
      for (let i = 0; i < 25; i += 1) await pulsarEtiqueta('Bajar 50 kilocalorías');
      expect(screen.getByLabelText('Proteína: 160 gramos')).toBeTruthy();
      const grasa = Number(screen.getByLabelText(/^Grasa: \d+ gramos$/).props.accessibilityLabel.match(/\d+/)[0]);
      expect(grasa).toBeGreaterThanOrEqual(48);
      await pulsarTexto('Guardar metas');
      const meta = JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_META_NUTRICION));
      expect(meta.modo).toBe('manual');
      expect(meta.proteinas).toBe(160);
      expect(meta.grasas).toBe(grasa);
    });
  });

  describe('CA-4: estatura redondeada en la tarjeta del paso de medidas', () => {
    const hastaMedidas = async () => {
      await render(<OnboardingBienvenidaModal visible onCerrar={jest.fn()} />);
      await avanzarTiempo();
      await pulsarTexto('Empezar');
      await pulsarTexto('Continuar'); // nombre
      await rellenarYContinuar(2); // sexo y nacimiento
      expect(screen.getByText('Tu estatura y peso')).toBeTruthy();
    };

    test('«161,5» con 52 kg: tarjeta «162 cm», IMC 19,9 y el campo sigue en «161,5»', async () => {
      await hastaMedidas();
      await escribir('Estatura en centímetros', '161,5');
      await escribir('Peso en kilos', '52');
      expect(screen.getByText('162 cm')).toBeTruthy();
      expect(screen.queryByText('161.5 cm')).toBeNull();
      expect(screen.getByText('19,9')).toBeTruthy();
      expect(screen.getByLabelText('Estatura en centímetros').props.value).toBe('161,5');
    });

    test('«175»: «175 cm» como hoy', async () => {
      await hastaMedidas();
      await escribir('Estatura en centímetros', '175');
      expect(screen.getByText('175 cm')).toBeTruthy();
    });
  });

  describe('CA-5: «Peso de hoy» en «Editar perfil»', () => {
    const PERFIL = {
      nombre: 'Valeria',
      sexo: 'Mujer',
      fechaNacimiento: '1996-01-15',
      alturaCm: 168,
      pesoKgBase: 74.6,
      pesoKgActual: 74.3,
      fechaInicioEntreno: '2024-01-15',
      objetivo: 'Mantenimiento',
      nivelActividad: 'activa',
      diasEntrenoSemana: 4,
      onboardingCompletado: true,
    };

    const editarHastaMedidas = async () => {
      await AsyncStorage.setItem(STORAGE_KEY_PERFIL, JSON.stringify(PERFIL));
      await render(<OnboardingBienvenidaModal visible modoEdicion perfilInicial={PERFIL} onCerrar={jest.fn()} />);
      await avanzarTiempo();
      while (!screen.queryByText('Tu estatura y peso')) await pulsarTexto('Continuar');
    };
    const guardar = async () => {
      for (let i = 0; i < 8; i += 1) {
        const boton = screen.queryByText('Continuar') || screen.queryByText('Guardar cambios');
        if (!boton) break;
        await fireEvent.press(boton);
        await avanzarTiempo();
      }
    };

    test('el campo trae el peso actual (74,3)', async () => {
      await editarHastaMedidas();
      expect(screen.getByLabelText('Peso en kilos').props.value).toBe('74,3');
    });

    test('guardar sin tocar deja 74,3 de actual y 74,6 de alta', async () => {
      const espia = jest.spyOn(storage, 'guardarPerfilCompletoUsuario');
      await editarHastaMedidas();
      await guardar();
      const payload = espia.mock.calls[0][0];
      expect(payload).not.toHaveProperty('pesoKgBase');
      expect(payload).not.toHaveProperty('pesoInicialKg');
      expect(payload.actualizarPesoActual).toBe(false);
      const perfil = await cargarPerfilUsuario();
      expect(perfil.pesoKgActual).toBe(74.3);
      expect(perfil.pesoKgBase).toBe(74.6);
    });

    test('cambiar a 74 deja 74 de actual y 74,6 de alta', async () => {
      const espia = jest.spyOn(storage, 'guardarPerfilCompletoUsuario');
      await editarHastaMedidas();
      await escribir('Peso en kilos', '74');
      await guardar();
      const payload = espia.mock.calls[0][0];
      expect(payload).not.toHaveProperty('pesoKgBase');
      expect(payload).not.toHaveProperty('pesoInicialKg');
      expect(payload.pesoKgActual).toBe(74);
      const perfil = await cargarPerfilUsuario();
      expect(perfil.pesoKgActual).toBe(74);
      expect(perfil.pesoKgBase).toBe(74.6);
    });

    test('el alta nueva guarda base y actual iguales, como hoy', async () => {
      const espia = jest.spyOn(storage, 'guardarPerfilCompletoUsuario');
      await render(<OnboardingBienvenidaModal visible onCerrar={jest.fn()} />);
      await avanzarTiempo();
      await pulsarTexto('Empezar');
      await rellenarYContinuar(4); // nombre, sexo, nacimiento y medidas
      await rellenarPasoActual(); // objetivo
      await pulsarTexto('Guardar perfil');
      const payload = espia.mock.calls[0][0];
      expect(payload.pesoKgBase).toBe(74);
      expect(payload.pesoInicialKg).toBe(74);
      expect(payload).not.toHaveProperty('actualizarPesoActual');
      const perfil = await cargarPerfilUsuario();
      expect(perfil.pesoKgBase).toBe(74);
      expect(perfil.pesoKgActual).toBe(74);
    });
  });
});
