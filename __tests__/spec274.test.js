/**
 * Spec 274: meta propia con mínimo para menores, pregunta antes de «Bajar de peso» siendo menor
 * y aviso de meta solo con cambios de 50 kcal o más.
 */
import '../test-utils/setupComponentes';
import React, { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import ModalMetaNutricion, { validarMetaEditada } from '../src/components/ModalMetaNutricion';
import CambioFisicoView from '../src/components/CambioFisicoView';
import * as storage from '../src/services/storage';
import * as deshacer from '../src/utils/deshacer';
import * as alertUtils from '../src/utils/alertUtils';
import { esMenorConPerfilReal, kcalMinimaMetaPropia } from '../src/utils/metaNutricional';
import {
  UMBRAL_AVISO_META_KCAL,
  avisoMetaPorPeso,
  resolverMetaParaMostrar,
} from '../src/utils/useMetaNutricionActiva';
import { RETARDO_TRAS_ALERTA_MS } from '../src/utils/textosIA';

const { PERFIL_USUARIO_BASE, STORAGE_KEY_PERFIL, cargarPerfilUsuario } = storage;

const HOY = new Date(2026, 11, 3);
const SOFIA = {
  nombre: 'Sofía',
  sexo: 'Mujer',
  fechaNacimiento: '2009-06-15',
  alturaCm: 160,
  pesoKgActual: 52,
  objetivo: 'Mantenimiento',
  nivelActividad: 'ligera',
  diasEntrenoSemana: 3,
  onboardingCompletado: true,
};
const ADULTO = { ...SOFIA, nombre: 'Ana', fechaNacimiento: '1990-01-01' };
const SIN_FECHA = (() => {
  const { fechaNacimiento, ...resto } = SOFIA;
  return resto;
})();

// Fechas relativas para que los tests de render no caduquen.
const anio = new Date().getFullYear();
const fecha17 = `${anio - 17}-01-01`;
const fecha30 = `${anio - 30}-01-01`;
const MENOR_HOY = { ...SOFIA, fechaNacimiento: fecha17 };
const ADULTO_HOY = { ...SOFIA, nombre: 'Ana', fechaNacimiento: fecha30 };

describe('CA-1: kcalMinimaMetaPropia y esMenorConPerfilReal', () => {
  test('Sofía (17 años): más de 1000 y múltiplo de 10', () => {
    const min = kcalMinimaMetaPropia(SOFIA, HOY);
    expect(min).toBeGreaterThan(1000);
    expect(min % 10).toBe(0);
  });
  test('adulto, sin perfil, sin fecha o sin alta: 800', () => {
    expect(kcalMinimaMetaPropia(ADULTO, HOY)).toBe(800);
    expect(kcalMinimaMetaPropia(null, HOY)).toBe(800);
    expect(kcalMinimaMetaPropia(SIN_FECHA, HOY)).toBe(800);
    expect(kcalMinimaMetaPropia({ ...PERFIL_USUARIO_BASE }, HOY)).toBe(800);
  });
  test('esMenorConPerfilReal: true solo con alta, fecha real y menos de 18', () => {
    expect(esMenorConPerfilReal(SOFIA, HOY)).toBe(true);
    expect(esMenorConPerfilReal(ADULTO, HOY)).toBe(false);
    expect(esMenorConPerfilReal(null, HOY)).toBe(false);
    expect(esMenorConPerfilReal(SIN_FECHA, HOY)).toBe(false);
    expect(esMenorConPerfilReal({ ...SOFIA, fechaNacimiento: '2009-13-40' }, HOY)).toBe(false);
    expect(esMenorConPerfilReal({ ...PERFIL_USUARIO_BASE }, HOY)).toBe(false);
  });
});

describe('CA-2: validarMetaEditada con kcalMin', () => {
  const valores = (calorias) => ({ calorias, proteinas: '80', carbohidratos: '150', grasas: '50' });
  test('por debajo del mínimo de menor: mensaje de menor', () => {
    expect(validarMetaEditada(valores('1000'), { kcalMin: 1400 })).toBe(
      'Por tener menos de 18 años, la meta no baja de 1400 kcal.'
    );
  });
  test('en el mínimo o sin kcalMin: sin error', () => {
    expect(validarMetaEditada(valores('1400'), { kcalMin: 1400 })).toBe('');
    expect(validarMetaEditada(valores('1000'))).toBe('');
  });
});

describe('CA-2, CA-3 y CA-4: editor de la meta', () => {
  const META = { calorias: 2000, proteinas: 100, carbohidratos: 250, grasas: 60 };
  const montar = async (perfilUsuario) => {
    const onGuardar = jest.fn();
    await render(
      <ModalMetaNutricion
        visible
        metaActiva={{ ...META, modo: 'auto' }}
        metaAutomatica={META}
        onCerrar={jest.fn()}
        onGuardar={onGuardar}
        perfilUsuario={perfilUsuario}
      />
    );
    return onGuardar;
  };
  const guardar1000 = async () => {
    await fireEvent.changeText(screen.getByLabelText('Meta de calorías en kilocalorías'), '1000');
    await fireEvent.press(screen.getByLabelText('Guardar meta'));
  };

  test('menor: línea de aviso y 1000 kcal no se guardan', async () => {
    const onGuardar = await montar(MENOR_HOY);
    const min = kcalMinimaMetaPropia(MENOR_HOY);
    expect(screen.getByTestId('linea-meta-menor')).toHaveTextContent(
      `Tienes menos de 18 años: tu meta no baja de ${min} kcal. Antes de hacer dieta, consúltalo con un profesional de la salud.`
    );
    await guardar1000();
    expect(screen.getByText(`Por tener menos de 18 años, la meta no baja de ${min} kcal.`)).toBeTruthy();
    expect(onGuardar).not.toHaveBeenCalled();
  });

  test('menor con el mínimo: guarda como hoy', async () => {
    const onGuardar = await montar(MENOR_HOY);
    const min = kcalMinimaMetaPropia(MENOR_HOY);
    await fireEvent.changeText(screen.getByLabelText('Meta de calorías en kilocalorías'), String(min));
    await fireEvent.press(screen.getByLabelText('Guardar meta'));
    expect(onGuardar.mock.calls[0][0]).toMatchObject({ meta: { modo: 'manual', calorias: min } });
  });

  test.each([
    ['adulto', ADULTO_HOY],
    ['sin perfil', null],
    ['con alta y sin fecha', SIN_FECHA],
    ['perfil sin completar', { ...PERFIL_USUARIO_BASE }],
  ])('%s: sin línea y 1000 kcal se guardan', async (_nombre, perfil) => {
    const onGuardar = await montar(perfil);
    expect(screen.queryByTestId('linea-meta-menor')).toBeNull();
    await guardar1000();
    expect(onGuardar.mock.calls[0][0]).toMatchObject({ meta: { modo: 'manual', calorias: 1000 } });
  });

  test.each([
    ['menor', MENOR_HOY],
    ['adulto', ADULTO_HOY],
  ])('%s: «Usar meta automática» no cambia', async (_nombre, perfil) => {
    const onGuardar = await montar(perfil);
    await fireEvent.press(screen.getByLabelText('Usar meta automática'));
    expect(onGuardar).toHaveBeenCalledWith({ meta: { modo: 'auto' }, aguaMl: null });
  });
});

describe('CA-5: pregunta antes de «Bajar de peso» siendo menor', () => {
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
  const pulsarBajar = async () => {
    // Spec 290 (CA-8): el objetivo se elige en la hoja de la fila «Objetivo»; se aplica tras cerrarla.
    await fireEvent.press(screen.getByRole('button', { name: /^Objetivo, / }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Bajar de peso' }));
    await act(async () => {
      await new Promise((resolver) => setTimeout(resolver, RETARDO_TRAS_ALERTA_MS + 10));
    });
  };
  const espias = [];
  const espiar = (...args) => {
    const espia = jest.spyOn(...args);
    espias.push(espia);
    return espia;
  };

  beforeEach(async () => {
    await AsyncStorage.clear();
    deshacer.reiniciarDeshacerParaTests();
  });
  afterEach(() => {
    while (espias.length) espias.pop().mockRestore();
  });

  test('menor: sale la pregunta y «Cancelar» no guarda', async () => {
    const alerta = espiar(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
    const ofrecer = espiar(deshacer, 'ofrecerDeshacer');
    await montar(MENOR_HOY);
    await pulsarBajar();
    expect(alerta).toHaveBeenCalledWith(
      'Bajar de peso con menos de 18 años',
      'Usaremos un ajuste suave. Antes de hacer dieta, consúltalo con un profesional de la salud.',
      [expect.objectContaining({ text: 'Cancelar', style: 'cancel' }), expect.objectContaining({ text: 'Cambiar objetivo' })]
    );
    const cancelar = alerta.mock.calls[0][2][0];
    expect(cancelar.onPress).toBeUndefined();
    expect((await cargarPerfilUsuario()).objetivo).toBe('Mantenimiento');
    expect(ofrecer).not.toHaveBeenCalled();
  });

  test('menor: «Cambiar objetivo» guarda y ofrece «Deshacer»', async () => {
    const alerta = espiar(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
    const ofrecer = espiar(deshacer, 'ofrecerDeshacer');
    await montar(MENOR_HOY);
    await pulsarBajar();
    await act(async () => {
      await alerta.mock.calls[0][2][1].onPress();
    });
    expect((await cargarPerfilUsuario()).objetivo).toBe('Definición');
    expect(ofrecer).toHaveBeenCalledTimes(1);
  });

  test.each([
    ['adulto', ADULTO_HOY],
    ['perfil sin alta', { ...MENOR_HOY, onboardingCompletado: false }],
    ['con alta y sin fecha', SIN_FECHA],
  ])('%s: sin pregunta', async (_nombre, perfil) => {
    const alerta = espiar(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
    await montar(perfil);
    await pulsarBajar();
    expect(alerta).not.toHaveBeenCalledWith('Bajar de peso con menos de 18 años', expect.anything(), expect.anything());
    expect((await cargarPerfilUsuario()).objetivo).toBe('Definición');
  });
});

describe('CA-6: aviso de meta solo con 50 kcal o más', () => {
  const BASE = { ...ADULTO, objetivo: 'Definición', pesoKgActual: 72 };
  const kcal = (perfil) => resolverMetaParaMostrar(perfil, { modo: 'auto' }).calorias;
  test('umbral exportado', () => {
    expect(UMBRAL_AVISO_META_KCAL).toBe(50);
  });
  test('cambio pequeño (≈10 kcal): null', () => {
    const despues = { ...BASE, pesoKgActual: 72.6 };
    const diferencia = Math.abs(kcal(despues) - kcal(BASE));
    expect(diferencia).toBeGreaterThan(0);
    expect(diferencia).toBeLessThan(50);
    expect(avisoMetaPorPeso(BASE, despues, { modo: 'auto' })).toBeNull();
  });
  test('cambio de 50 kcal o más: aviso', () => {
    const despues = { ...BASE, pesoKgActual: 66 };
    expect(Math.abs(kcal(despues) - kcal(BASE))).toBeGreaterThanOrEqual(50);
    expect(avisoMetaPorPeso(BASE, despues, { modo: 'auto' })).toBe(
      `Tu meta se ajustó a ${kcal(despues)} kcal por tu nuevo peso`
    );
  });
});
