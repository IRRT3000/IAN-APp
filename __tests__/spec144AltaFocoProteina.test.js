/**
 * Spec 144: fecha de nacimiento que salta sola, año medio, anillo de foco más grueso en la web y proteína
 * prudente para 60+ sedentarios (CA-1 a CA-9).
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { Platform } from 'react-native';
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
import {
  GROSOR_FOCO_GRANDE,
  GROSOR_FOCO_NORMAL,
  ID_ESTILO_ANILLO_FOCO,
  cssAnilloFoco,
  useAnilloFocoWeb,
} from '../src/utils/anilloFocoWeb';
import { __reiniciarPantallaParaTests, fijarTamanoTexto } from '../src/utils/estadoPantalla';
import ModalMetaNutricion from '../src/components/ModalMetaNutricion';
import { TOKENS } from '../src/theme/tokens';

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

describe('proteína prudente (CA-5 a CA-9)', () => {
  test('constantes', () => {
    expect(EDAD_PRUDENTE).toBe(60);
    expect(PROTEINA_PRUDENTE_G_KG).toBe(1.2);
  });

  test('CA-5: 63 años, sedentario, Definición y automática → 111 g y nota', () => {
    const d = detalleMetaNutricional(RAMON, HOY);
    expect(d.proteinas).toBe(Math.round(92.5 * 1.2));
    expect(d.proteinas).toBe(111);
    expect(d.consultarMedico).toBe(true);
  });

  test('CA-6: misma persona con actividad «ligera» → 185 g, con nota', () => {
    const d = detalleMetaNutricional({ ...RAMON, nivelActividad: 'ligera' }, HOY);
    expect(d.proteinas).toBe(185);
    expect(d.consultarMedico).toBe(true);
  });

  test('CA-7: sedentario con preferencia «alta» → 185 g, con nota', () => {
    const d = detalleMetaNutricional({ ...RAMON, preferenciaProteina: 'alta' }, HOY);
    expect(d.proteinas).toBe(185);
    expect(d.consultarMedico).toBe(true);
  });

  test('CA-8: 59 años, sedentario → como hoy y sin nota', () => {
    const p = { ...RAMON, fechaNacimiento: '1967-03-15' };
    const d = detalleMetaNutricional(p, HOY);
    expect(d.proteinas).toBe(185);
    expect(d.consultarMedico).toBe(false);
    // Cumple 60 justo el día de referencia: ya es prudente.
    const cumple = { ...RAMON, fechaNacimiento: '1966-11-30' };
    expect(proteinaPrudente(cumple, HOY)).toBe(true);
    expect(proteinaPrudente({ ...RAMON, fechaNacimiento: '1966-12-01' }, HOY)).toBe(false);
  });

  test('CA-9: las calorías no cambian; los carbohidratos absorben la diferencia', () => {
    const prudente = detalleMetaNutricional(RAMON, HOY);
    const comoAntes = repartoMacros({ peso: 92.5, objetivo: 'Definición', preferencia: 'auto', calorias: prudente.calorias });
    expect(prudente.calorias).toBe(detalleMetaNutricional({ ...RAMON, preferenciaProteina: 'alta' }, HOY).calorias);
    expect(prudente.grasas).toBe(comoAntes.grasas);
    expect(prudente.carbohidratos).toBe(comoAntes.carbohidratos + (comoAntes.proteinas - prudente.proteinas));
  });

  test('perfil sin preferencia (legado 2,0 g/kg) y 60+ sedentario → 1,2 g/kg', () => {
    const { preferenciaProteina, ...sinPref } = RAMON;
    expect(preferenciaProteina).toBe('auto');
    expect(detalleMetaNutricional(sinPref, HOY).proteinas).toBe(111);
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
    expect(propuesta.proteinas).toBe(111);
    const conAlta = metaPropuesta({
      estimacion: { gasto: 2600 },
      perfil: { ...perfil, preferenciaProteina: 'alta' },
      metaActiva: null,
      fechaReferencia: HOY,
    });
    expect(conAlta.proteinas).toBe(185);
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
    expect(screen.getByLabelText('Día de nacimiento').props.maxLength).toBe(10);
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

describe('anillo de foco web (CA-4)', () => {
  const crearDocumento = () => {
    const nodos = {};
    const head = {
      hijos: [],
      appendChild(n) {
        this.hijos.push(n);
        n.parentNode = this;
        nodos[n.id] = n;
      },
      removeChild(n) {
        this.hijos = this.hijos.filter((h) => h !== n);
        delete nodos[n.id];
        n.parentNode = null;
      },
    };
    return {
      head,
      getElementById: (id) => nodos[id] ?? null,
      createElement: () => ({ id: '', textContent: '', parentNode: null }),
    };
  };
  let osOriginal;
  let docOriginal;
  beforeEach(() => {
    osOriginal = Platform.OS;
    docOriginal = global.document;
    __reiniciarPantallaParaTests();
  });
  afterEach(() => {
    Platform.OS = osOriginal;
    global.document = docOriginal;
    __reiniciarPantallaParaTests();
  });

  test('regla CSS: 2 px o 3 px, blanco cálido, separada 2 px y con !important', () => {
    expect(GROSOR_FOCO_NORMAL).toBe(2);
    expect(GROSOR_FOCO_GRANDE).toBe(3);
    const css = cssAnilloFoco(2);
    expect(css).toContain(':focus-visible');
    expect(css).toContain(`outline: 2px solid ${TOKENS.colors.accentWhite} !important`);
    expect(css).toContain('outline-offset: 2px !important');
  });

  test('botón: 2 px con letra normal y 3 px con «Más grande»; se limpia al desmontar', async () => {
    Platform.OS = 'web';
    global.document = crearDocumento();
    const { unmount } = await renderHook(() => useAnilloFocoWeb());
    const estilo = global.document.getElementById(ID_ESTILO_ANILLO_FOCO);
    expect(estilo.textContent).toContain('outline: 2px solid');
    await act(async () => fijarTamanoTexto('muy_grande'));
    expect(global.document.getElementById(ID_ESTILO_ANILLO_FOCO).textContent).toContain('outline: 3px solid');
    await act(async () => fijarTamanoTexto('grande'));
    expect(global.document.getElementById(ID_ESTILO_ANILLO_FOCO).textContent).toContain('outline: 2px solid');
    await unmount();
    expect(global.document.getElementById(ID_ESTILO_ANILLO_FOCO)).toBeNull();
  });

  test('en nativo no toca el documento', async () => {
    Platform.OS = 'ios';
    global.document = crearDocumento();
    await renderHook(() => useAnilloFocoWeb());
    expect(global.document.getElementById(ID_ESTILO_ANILLO_FOCO)).toBeNull();
  });

  test('título: la regla de public/index.html gana al anillo (más específica y con !important)', () => {
    const html = fs.readFileSync(path.join(process.cwd(), 'public', 'index.html'), 'utf8');
    ['h1:focus-visible', 'h2:focus-visible', 'h3:focus-visible', '[role="heading"][tabindex="-1"]:focus-visible'].forEach(
      (sel) => expect(html).toContain(sel)
    );
    expect(html).toMatch(/\[role="heading"\]\[tabindex="-1"\]:focus-visible\s*\{\s*outline: none !important;/);
  });

  test('App.js monta el anillo una vez', () => {
    const app = fs.readFileSync(path.join(process.cwd(), 'App.js'), 'utf8');
    expect(app.match(/useAnilloFocoWeb\(\)/g)).toHaveLength(1);
  });
});
