/**
 * Spec 144: fecha de nacimiento que salta sola, año medio y proteína prudente para 60+ sedentarios (CA-1 a CA-3, CA-5 a CA-9).
 * El anillo de foco (CA-4) se retiró al integrar: lo cubre la Spec 163.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';
import { crearRenderPasoNacimiento } from '../src/components/onboarding/renderPasoNacimiento';
import { EDAD_REFERENCIA, useAccionesOnboarding } from '../src/components/onboarding/useAccionesOnboarding';
import {
  EDAD_PRUDENTE,
  PROTEINA_PRUDENTE_G_KG,
  TEXTO_CONSULTAR_MEDICO,
  consultarMedico,
  detalleMetaNutricional,
  proteinaPrudente,
  repartoMacros,
} from '../src/utils/metaNutricional';
import { metaPropuesta } from '../src/utils/gastoAdaptativo';
import ModalMetaNutricion from '../src/components/ModalMetaNutricion';

// Fecha fija: 30/11/2026 (fechas locales, sin UTC).
const HOY = new Date(2026, 10, 30, 12, 0, 0);

const RAMON = {
  sexo: 'Hombre',
  fechaNacimiento: '1963-03-15', // 63 años el 30/11/2026
  alturaCm: 175,
  pesoKgBase: 92.5,
  objetivo: 'Definición',
  nivelActividad: 'sedentaria',
  diasEntrenoSemana: 0,
  preferenciaProteina: 'auto',
};
// Spec 257: proteína con el peso de referencia (IMC 25 para 175 cm = 76,5625 kg; antes 92,5 kg).
const REF_KG = 25 * 1.75 ** 2;

describe('proteína prudente (CA-5 a CA-9)', () => {
  test('constantes', () => {
    expect(EDAD_PRUDENTE).toBe(60);
    expect(PROTEINA_PRUDENTE_G_KG).toBe(1.2);
  });

  test('CA-5: 63 años, sedentario, Definición y automática → 92 g y nota', () => {
    const d = detalleMetaNutricional(RAMON, HOY);
    expect(d.proteinas).toBe(Math.round(REF_KG * 1.2));
    expect(d.proteinas).toBe(92);
    expect(d.consultarMedico).toBe(true);
  });

  test('CA-6: misma persona con actividad «ligera» → 153 g, con nota', () => {
    const d = detalleMetaNutricional({ ...RAMON, nivelActividad: 'ligera' }, HOY);
    // Spec 267 (CA-1): con 0 días de entreno, sin pesas (1,6 g/kg en Definición; antes 2,0 → 153 g).
    expect(d.proteinas).toBe(123);
    expect(d.consultarMedico).toBe(true);
  });

  test('CA-7: sedentario con preferencia «alta» → 153 g, con nota', () => {
    const d = detalleMetaNutricional({ ...RAMON, preferenciaProteina: 'alta' }, HOY);
    expect(d.proteinas).toBe(153);
    expect(d.consultarMedico).toBe(true);
  });

  test('CA-8: 59 años, sedentario → como hoy y sin nota', () => {
    const p = { ...RAMON, fechaNacimiento: '1967-03-15' };
    const d = detalleMetaNutricional(p, HOY);
    // Spec 267 (CA-1): con 0 días de entreno, sin pesas (1,6 g/kg en Definición; antes 2,0 → 153 g).
    expect(d.proteinas).toBe(123);
    expect(d.consultarMedico).toBe(false);
    // Cumple 60 justo el día de referencia: ya es prudente.
    const cumple = { ...RAMON, fechaNacimiento: '1966-11-30' };
    expect(proteinaPrudente(cumple, HOY)).toBe(true);
    expect(proteinaPrudente({ ...RAMON, fechaNacimiento: '1966-12-01' }, HOY)).toBe(false);
  });

  test('CA-9: las calorías no cambian; los carbohidratos absorben la diferencia', () => {
    const prudente = detalleMetaNutricional(RAMON, HOY);
    const comoAntes = repartoMacros({ peso: 92.5, pesoRef: REF_KG, objetivo: 'Definición', preferencia: 'auto', calorias: prudente.calorias });
    expect(prudente.calorias).toBe(detalleMetaNutricional({ ...RAMON, preferenciaProteina: 'alta' }, HOY).calorias);
    expect(prudente.grasas).toBe(comoAntes.grasas);
    expect(prudente.carbohidratos).toBe(comoAntes.carbohidratos + (comoAntes.proteinas - prudente.proteinas));
  });

  test('perfil sin preferencia (legado 2,0 g/kg) y 60+ sedentario → 1,2 g/kg', () => {
    const { preferenciaProteina, ...sinPref } = RAMON;
    expect(preferenciaProteina).toBe('auto');
    expect(detalleMetaNutricional(sinPref, HOY).proteinas).toBe(92);
    expect(repartoMacros({ peso: 92.5, objetivo: 'Definición', calorias: 2000 }).proteinas).toBe(185);
  });

  test('sin nivelActividad o sin fechaNacimiento: ni prudente ni nota', () => {
    const { nivelActividad, ...sinNivel } = RAMON;
    expect(nivelActividad).toBe('sedentaria');
    expect(proteinaPrudente(sinNivel, HOY)).toBe(false);
    expect(consultarMedico(sinNivel, HOY)).toBe(true);
    const { fechaNacimiento, ...sinFecha } = RAMON;
    expect(fechaNacimiento).toBeTruthy();
    expect(proteinaPrudente(sinFecha, HOY)).toBe(false);
    expect(consultarMedico(sinFecha, HOY)).toBe(false);
    expect(consultarMedico({ ...RAMON, fechaNacimiento: '1963-02-30' }, HOY)).toBe(false);
    expect(consultarMedico(null, HOY)).toBe(false);
    expect(detalleMetaNutricional(sinFecha, HOY).consultarMedico).toBe(false);
  });

  test('revisión semanal (gastoAdaptativo) usa la misma regla', () => {
    const perfil = { ...RAMON, pesoKgActual: 92.5, onboardingCompletado: true };
    const propuesta = metaPropuesta({ estimacion: { gasto: 2600 }, perfil, metaActiva: null, fechaReferencia: HOY });
    expect(propuesta).not.toBeNull();
    expect(propuesta.proteinas).toBe(92);
    const conAlta = metaPropuesta({
      estimacion: { gasto: 2600 },
      perfil: { ...perfil, preferenciaProteina: 'alta' },
      metaActiva: null,
      fechaReferencia: HOY,
    });
    expect(conAlta.proteinas).toBe(153);
    expect(conAlta.calorias).toBe(propuesta.calorias);
  });

  test('modal de la meta: nota solo con 60 años o más', async () => {
    jest.useFakeTimers({ now: HOY, doNotFake: ['nextTick', 'queueMicrotask'] });
    try {
      const meta = { calorias: 2000, proteinas: 111, carbohidratos: 200, grasas: 60 };
      const props = { visible: true, metaActiva: meta, metaAutomatica: meta, onCerrar: jest.fn(), onGuardar: jest.fn() };
      const vista = await render(<ModalMetaNutricion {...props} perfilUsuario={RAMON} />);
      expect(screen.getByText(TEXTO_CONSULTAR_MEDICO)).toBeTruthy();
      expect(TEXTO_CONSULTAR_MEDICO).toContain('Consúltalo con tu médico');
      await vista.rerender(<ModalMetaNutricion {...props} perfilUsuario={{ ...RAMON, fechaNacimiento: '1990-01-01' }} />);
      expect(screen.queryByText(TEXTO_CONSULTAR_MEDICO)).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('fecha que salta sola (CA-1, CA-2)', () => {
  const montarPaso = async () => {
    const cambiarCampo = jest.fn();
    const refsCampos = { current: { mesNac: { focus: jest.fn() }, anioNac: { focus: jest.fn() } } };
    const ctx = {
      ajustarAnioNacimiento: jest.fn(),
      ajustarDiaNacimiento: jest.fn(),
      ajustarMesNacimiento: jest.fn(),
      anioNac: null,
      diaNac: null,
      mesNac: null,
      cambiarCampo,
      edadCalculada: null,
      erroresCampos: {},
      fechaNacimientoLegible: '',
      refsCampos,
      registrarCampo: jest.fn(),
    };
    const Paso = () => crearRenderPasoNacimiento(ctx)();
    await render(<Paso />);
    return { cambiarCampo, refsCampos };
  };
  const escribir = async (etiqueta, texto) => {
    await act(async () => {
      fireEvent.changeText(screen.getByLabelText(etiqueta), texto);
    });
  };

  test('CA-1: «15» en el día enfoca el mes; «03» en el mes enfoca el año', async () => {
    const { cambiarCampo, refsCampos } = await montarPaso();
    await escribir('Día de nacimiento', '1');
    expect(refsCampos.current.mesNac.focus).not.toHaveBeenCalled();
    await escribir('Día de nacimiento', '15');
    expect(refsCampos.current.mesNac.focus).toHaveBeenCalledTimes(1);
    expect(cambiarCampo).toHaveBeenLastCalledWith('diaNac', 15);
    await escribir('Mes de nacimiento', '0');
    expect(refsCampos.current.anioNac.focus).not.toHaveBeenCalled();
    await escribir('Mes de nacimiento', '03');
    expect(refsCampos.current.anioNac.focus).toHaveBeenCalledTimes(1);
    expect(cambiarCampo).toHaveBeenLastCalledWith('mesNac', 3);
  });

  test('borrar no salta', async () => {
    const { refsCampos } = await montarPaso();
    await escribir('Día de nacimiento', '15');
    await escribir('Día de nacimiento', '1');
    await escribir('Día de nacimiento', '');
    expect(refsCampos.current.mesNac.focus).toHaveBeenCalledTimes(1);
    // Volver a 2 cifras escribiendo sí salta otra vez.
    await escribir('Día de nacimiento', '1');
    await escribir('Día de nacimiento', '12');
    expect(refsCampos.current.mesNac.focus).toHaveBeenCalledTimes(2);
  });

  test('CA-2: «15031963» en el día reparte 15 / 3 / 1963 y enfoca el año', async () => {
    const { cambiarCampo, refsCampos } = await montarPaso();
    expect(screen.getByLabelText('Día de nacimiento').props.maxLength).toBe(8);
    expect(screen.getByLabelText('Mes de nacimiento').props.maxLength).toBe(2);
    await escribir('Día de nacimiento', '15031963');
    expect(cambiarCampo).toHaveBeenCalledWith('diaNac', 15);
    expect(cambiarCampo).toHaveBeenCalledWith('mesNac', 3);
    expect(cambiarCampo).toHaveBeenCalledWith('anioNac', 1963);
    expect(refsCampos.current.anioNac.focus).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('Día de nacimiento').props.value).toBe('15');
  });

  test('ceros a la izquierda («01031963») y pegado con separadores', async () => {
    const { cambiarCampo } = await montarPaso();
    await escribir('Día de nacimiento', '01/03/1963');
    expect(cambiarCampo).toHaveBeenCalledWith('diaNac', 1);
    expect(cambiarCampo).toHaveBeenCalledWith('mesNac', 3);
    expect(cambiarCampo).toHaveBeenCalledWith('anioNac', 1963);
  });

  test('entre 3 y 7 cifras en el día se recorta a 2', async () => {
    const { cambiarCampo } = await montarPaso();
    await escribir('Día de nacimiento', '150');
    expect(screen.getByLabelText('Día de nacimiento').props.value).toBe('15');
    expect(cambiarCampo).toHaveBeenLastCalledWith('diaNac', 15);
  });
});

describe('año medio (CA-3)', () => {
  test('con el año vacío, «+» pone el año actual − 40', async () => {
    expect(EDAD_REFERENCIA).toBe(40);
    let anio = null;
    const setAnioNac = jest.fn((fn) => {
      anio = typeof fn === 'function' ? fn(anio) : fn;
    });
    const { result } = await renderHook(() =>
      useAccionesOnboarding({
        flujo: [],
        escena: 0,
        anioActual: 2026,
        anioNac: null,
        minAnioPermitido: 1900,
        maxAnioPermitido: 2026,
        setAnioNac,
        setErroresCampos: jest.fn(),
        setErrorValidacion: jest.fn(),
        refsCampos: { current: {} },
      })
    );
    await act(async () => result.current.ajustarAnioNacimiento(1));
    expect(anio).toBe(1986);
    await act(async () => result.current.ajustarAnioNacimiento(1));
    expect(anio).toBe(1987);
  });
});

// CA-4 (anillo de foco) se retiró al integrar: la Spec 163 ya da un solo anillo de foco con teclado.
