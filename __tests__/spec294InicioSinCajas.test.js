/**
 * Spec 294: Inicio sin cajas («Anillos y frase»). Parte A: frase sin caja (CA-1), «Hoy te falta» (CA-2),
 * constancia y meta semanal sin caja (CA-3) y orden nuevo (CA-6). Parte B: tarjetas del día (CA-4) y mes (CA-5)
 * sin caja.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import fs from 'fs';
import path from 'path';
import { StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import MenuBienvenida from '../src/components/MenuBienvenida';
import TarjetaConstancia from '../src/components/inicio/TarjetaConstancia';
import MetaSemanalConstancia from '../src/components/inicio/MetaSemanalConstancia';
import TarjetaConsejoDelDia from '../src/components/inicio/TarjetaConsejoDelDia';
import TarjetaCheckin from '../src/components/inicio/TarjetaCheckin';
import * as storage from '../src/services/storage';
import { STORAGE_KEY_META_NUTRICION, STORAGE_KEY_SESION_ACTIVA_DRAFT } from '../src/services/storage';
import * as planCeroServicio from '../src/services/planCero';
import { STORAGE_KEY_PLAN_CERO } from '../src/services/planCero';
import { __reiniciarConstanciaParaTests } from '../src/services/constancia';
import { pendientesDeHoy } from '../src/utils/pendientesHoy';
import { TOKENS } from '../src/theme/tokens';

const SecureStore = require('expo-secure-store');

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);

const MIERCOLES = '2026-12-02';
const JUEVES = '2026-12-03';
const CLAVE_CHECKIN = '@fitness_tracker_checkin_v1';
const TODAS = ['entreno', 'comida', 'agua', 'estudio', 'animo', 'sueno'];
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
const leer = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

beforeEach(async () => {
  await AsyncStorage.clear();
  SecureStore.__reiniciar();
  __reiniciarConstanciaParaTests();
  await AsyncStorage.setItem(
    STORAGE_KEY_META_NUTRICION,
    JSON.stringify({ modo: 'manual', calorias: 2000, proteinas: 150, carbohidratos: 200, grasas: 60 })
  );
});

afterEach(() => jest.restoreAllMocks());

const vaciar = async () => {
  await act(async () => {});
  await act(async () => {});
  await act(async () => {});
};

const manejadores = () => ({ onIrANutricion: jest.fn(), onIrAEstudio: jest.fn(), onIrAFitnessTracker: jest.fn() });

const inicio = (props = {}) => (
  <MenuBienvenida
    fechaHoy={JUEVES}
    entrenamientos={[]}
    resumenAnual={{}}
    perfilUsuario={PERFIL}
    areasActivas={TODAS}
    datosCargados
    comidasHoy={0}
    onAbrirConfiguracionIA={jest.fn()}
    {...manejadores()}
    {...props}
  />
);

const checkinHoy = (dato) => AsyncStorage.setItem(CLAVE_CHECKIN, JSON.stringify({ [JUEVES]: dato }));
const etiquetasFilas = () =>
  within(screen.getByTestId('hoy-te-falta'))
    .getAllByRole('button')
    .map((b) => b.props.accessibilityLabel);

describe('CA-2: `pendientesDeHoy` (puro)', () => {
  const base = {
    areas: TODAS,
    cargado: true,
    entrenoHecho: false,
    descansoPlanHoy: false,
    comidasHoy: 0,
    faltaAnimo: true,
    faltaSueno: true,
  };

  test('orden fijo entreno, comida, animo, sueno', () => {
    expect(pendientesDeHoy(base)).toEqual(['entreno', 'comida', 'animo', 'sueno']);
  });

  test('sin cargar no hay pendientes', () => {
    expect(pendientesDeHoy({ ...base, cargado: false })).toEqual([]);
  });

  test('entreno en curso o hecho, o descanso del plan, no cuentan como pendiente', () => {
    expect(pendientesDeHoy({ ...base, entrenoHecho: true })).not.toContain('entreno');
    expect(pendientesDeHoy({ ...base, descansoPlanHoy: true })).not.toContain('entreno');
  });

  test('comida solo con 0 comidas (null es «aún no se sabe»)', () => {
    expect(pendientesDeHoy({ ...base, comidasHoy: null })).not.toContain('comida');
    expect(pendientesDeHoy({ ...base, comidasHoy: 2 })).not.toContain('comida');
  });

  test('solo sueño y áreas apagadas', () => {
    expect(pendientesDeHoy({ ...base, entrenoHecho: true, comidasHoy: 1, faltaAnimo: false })).toEqual(['sueno']);
    expect(pendientesDeHoy({ ...base, areas: ['agua', 'estudio'] })).toEqual([]);
    expect(pendientesDeHoy({ ...base, areas: ['comida', 'sueno'] })).toEqual(['comida', 'sueno']);
  });
});

describe('CA-2: «Hoy te falta» en Inicio', () => {
  test('una fila por pendiente con su etiqueta y el mismo manejador que su anillo', async () => {
    const m = manejadores();
    await render(inicio(m));
    await vaciar();
    expect(within(screen.getByTestId('hoy-te-falta')).getByText('Hoy te falta')).toBeTruthy();
    expect(etiquetasFilas()).toEqual([
      'Falta entreno: ir a Entrenos',
      'Falta comida: ir a Nutrición',
      'Falta ánimo: anotar ánimo y sueño',
      'Falta sueño: anotar ánimo y sueño',
    ]);
    await fireEvent.press(screen.getByRole('button', { name: 'Falta entreno: ir a Entrenos' }));
    expect(m.onIrAFitnessTracker).toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Falta comida: ir a Nutrición' }));
    expect(m.onIrANutricion).toHaveBeenCalled();
    // Ánimo y sueño abren el editor de hoy (como tocar su anillo).
    await fireEvent.press(screen.getByRole('button', { name: 'Falta sueño: anotar ánimo y sueño' }));
    await vaciar();
    expect(screen.getByTestId('animos')).toBeTruthy();
  });

  test('solo sueño', async () => {
    await checkinHoy({ animo: 4 });
    await render(inicio({ totalEjerciciosHoy: 3, comidasHoy: 2 }));
    await vaciar();
    expect(etiquetasFilas()).toEqual(['Falta sueño: anotar ánimo y sueño']);
  });

  test('sin pendientes no se pinta', async () => {
    await checkinHoy({ animo: 4, suenoHoras: 7 });
    await render(inicio({ totalEjerciciosHoy: 3, comidasHoy: 2 }));
    await vaciar();
    expect(screen.queryByTestId('hoy-te-falta')).toBeNull();
  });

  test('entreno a medias no cuenta como pendiente', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_SESION_ACTIVA_DRAFT, JSON.stringify({ ejercicio: 'Sentadilla' }));
    await render(inicio());
    await vaciar();
    expect(etiquetasFilas()).not.toContain('Falta entreno: ir a Entrenos');
  });

  test('día de descanso del plan no cuenta como pendiente', async () => {
    await AsyncStorage.setItem(
      STORAGE_KEY_PLAN_CERO,
      JSON.stringify({ planId: 'cero-casa', inicio: MIERCOLES, sesionesHechas: 1, ultimaFecha: MIERCOLES })
    );
    await render(inicio());
    await vaciar();
    expect(etiquetasFilas()).not.toContain('Falta entreno: ir a Entrenos');
    expect(etiquetasFilas()).toContain('Falta comida: ir a Nutrición');
  });

  test('áreas apagadas no salen', async () => {
    await render(inicio({ areasActivas: ['agua', 'estudio', 'sueno'] }));
    await vaciar();
    expect(etiquetasFilas()).toEqual(['Falta sueño: anotar ánimo y sueño']);
  });

  test('mientras cargan los datos de App no se pinta', async () => {
    await render(inicio({ datosCargados: false }));
    await vaciar();
    expect(screen.queryByTestId('hoy-te-falta')).toBeNull();
  });

  test('con el borrador del entreno sin leer no se pinta', async () => {
    jest.spyOn(storage, 'cargarSesionActivaDraft').mockReturnValue(new Promise(() => {}));
    await render(inicio());
    await vaciar();
    expect(screen.queryByTestId('hoy-te-falta')).toBeNull();
  });

  test('con el plan sin leer no se pinta', async () => {
    jest.spyOn(planCeroServicio, 'cargarPlanCero').mockReturnValue(new Promise(() => {}));
    await render(inicio());
    await vaciar();
    expect(screen.queryByTestId('hoy-te-falta')).toBeNull();
  });
});

describe('CA-1: la frase sin caja', () => {
  test('sin Tarjeta, en headline, acción fantasma y sin marca de IA', async () => {
    await render(inicio());
    await vaciar();
    const frase = screen.getByTestId('siguiente-accion');
    expect(StyleSheet.flatten(frase.props.style).fontSize).toBe(TOKENS.typography.headline.fontSize);
    expect(String(frase.props.children)).not.toMatch(/✦|\bIA\b/);
    expect(screen.getByRole('button', { name: 'Resumen del día' })).toBeTruthy();
    const fuente = leer('src/components/inicio/TarjetaSiguienteAccion.jsx');
    expect(fuente).not.toMatch(/import \{[^}]*\bTarjeta\b[^}]*\} from '\.\.\/base'/);
    expect(fuente).not.toMatch(/<Tarjeta/);
    expect(fuente).not.toMatch(/backgroundColor/);
    expect(fuente).toMatch(/variante="fantasma"[\s\S]*variante="fantasma"/);
    expect(fuente).not.toMatch(/variante="secundario"/);
  });
});

describe('CA-3: constancia y meta semanal sin caja', () => {
  const fechas = [JUEVES, MIERCOLES];

  test('sin Tarjeta en los archivos ni fondo o raya de arriba', () => {
    const constancia = leer('src/components/inicio/TarjetaConstancia.jsx');
    const meta = leer('src/components/inicio/MetaSemanalConstancia.jsx');
    expect(constancia).not.toMatch(/\bTarjeta\b(?!Constancia)/);
    expect(meta).not.toMatch(/\bTarjeta\b/);
    expect(meta).not.toMatch(/borderTop/);
  });

  test('la zona pulsable conserva rol, nombre y testID y abre el mapa', async () => {
    const onAbrir = jest.fn();
    await render(<TarjetaConstancia fechas={fechas} hoy={JUEVES} onAbrir={onAbrir} pie={null} />);
    const zona = screen.getByTestId('tarjeta-constancia');
    expect(zona.props.accessibilityRole).toBe('button');
    expect(zona.props.accessibilityLabel).toMatch(/^Constancia\. .*Abrir el mapa de calor$/);
    expect(StyleSheet.flatten(zona.props.style)?.backgroundColor).toBeUndefined();
    expect(StyleSheet.flatten(zona.props.style)?.minHeight).toBeGreaterThanOrEqual(TOKENS.touchTarget.minSize);
    expect(screen.getByTestId('dias-activos-constancia')).toBeTruthy();
    const celdas = screen.getByTestId('mapa-constancia', { includeHiddenElements: true }).children.reduce((n, col) => n + col.children.length, 0);
    expect(celdas).toBe(56);
    await fireEvent.press(zona);
    expect(onAbrir).toHaveBeenCalled();
  });

  test('sin acción de abrir, la zona no es botón', async () => {
    await render(<TarjetaConstancia fechas={fechas} hoy={JUEVES} />);
    expect(screen.getByTestId('tarjeta-constancia').props.accessibilityRole).toBeUndefined();
  });

  test('opciones 1–7 sin fondo ni borde; la elegida con raya de 2 px accent', async () => {
    await render(
      <MetaSemanalConstancia
        cargado
        meta={3}
        semana={{ meta: 3, diasEntrenados: 1, cuenta: 'entreno', cumplida: false }}
        cambiarMeta={jest.fn()}
      />
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Cambiar meta semanal' }));
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(7);
    radios.forEach((r) => {
      const e = StyleSheet.flatten(r.props.style);
      expect(e.backgroundColor).toBeUndefined();
      expect(e.borderWidth).toBeUndefined();
      expect(e.borderRadius).toBeUndefined();
      expect(e.borderBottomWidth).toBe(TOKENS.borders.widthFocus);
    });
    const elegida = screen.getByRole('radio', { name: '3 días por semana' });
    expect(StyleSheet.flatten(elegida.props.style).borderBottomColor).toBe(TOKENS.colors.accent);
    const otra = screen.getByRole('radio', { name: '4 días por semana' });
    expect(StyleSheet.flatten(otra.props.style).borderBottomColor).toBe('transparent');
  });
});

describe('CA-6: orden nuevo', () => {
  test('anillos → frase → «Hoy te falta» → constancia → tarjeta del día', async () => {
    await render(
      inicio({ resumenAnual: { [MIERCOLES]: { fecha: MIERCOLES, comidasCount: 2, calorias: 1500, entrenamientos: [] } } })
    );
    await vaciar();
    // Spec 301 (CA-2): el check-in solo sale al pedirlo desde «Hoy te falta».
    await fireEvent.press(screen.getByRole('button', { name: 'Falta ánimo: anotar ánimo y sueño' }));
    const textos = JSON.stringify(screen.toJSON());
    const posicion = (t) => textos.indexOf(t);
    ['anillos-fila', 'siguiente-accion', 'hoy-te-falta', 'tarjeta-constancia'].forEach((id) =>
      expect(posicion(id)).toBeGreaterThan(-1)
    );
    expect(posicion('anillos-fila')).toBeLessThan(posicion('siguiente-accion'));
    expect(posicion('siguiente-accion')).toBeLessThan(posicion('hoy-te-falta'));
    expect(posicion('hoy-te-falta')).toBeLessThan(posicion('tarjeta-constancia'));
    expect(posicion('tarjeta-constancia')).toBeLessThan(posicion('animos'));
  });
});

// Parte B: tarjeta del día (CA-4) y mes (CA-5).
const ARCHIVOS_DIA = [
  'src/components/inicio/TarjetaConsejoDelDia.jsx',
  'src/components/inicio/TarjetaCheckin.jsx',
  'src/components/inicio/TarjetaRegreso.jsx',
  'src/components/inicio/TarjetaSemanaPasada.jsx',
  'src/components/inicio/TarjetaDescubrimientos.jsx',
];

describe('CA-4: tarjetas del día sin caja', () => {
  test('ninguna usa Tarjeta ni fondo de caja', () => {
    ARCHIVOS_DIA.forEach((rel) => {
      const fuente = leer(rel);
      expect(fuente).not.toMatch(/<Tarjeta\b/);
      expect(fuente).not.toMatch(/import \{[^}]*\bTarjeta\b[^}]*\} from '\.\.\/base'/);
      expect(fuente).not.toMatch(/backgroundColor/);
    });
  });

  test('el consejo de IA lleva «✦ Consejo del día»', async () => {
    await render(
      <TarjetaConsejoDelDia
        consejo={{ area: 'entreno', accion: 'entreno', titulo: 'Toca moverse', consejo: 'Haz 20 minutos.' }}
        fechaHoy={JUEVES}
        manejadores={{ entreno: jest.fn() }}
      />
    );
    const tarjeta = screen.getByTestId('consejo-del-dia');
    expect(within(tarjeta).getByTestId('destello-ia', { includeHiddenElements: true })).toBeTruthy();
    expect(within(tarjeta).getByText('Consejo del día')).toBeTruthy();
  });

  test('ánimo 1–5 sin fondo ni borde; el elegido con raya de 2 px accent', async () => {
    await render(<TarjetaCheckin checkinHoy={{ animo: 4 }} fechaHoy={JUEVES} onGuardar={jest.fn()} />);
    const radios = within(screen.getByTestId('animos')).getAllByRole('radio');
    expect(radios).toHaveLength(5);
    radios.forEach((r) => {
      const e = StyleSheet.flatten(r.props.style);
      expect(e.backgroundColor).toBeUndefined();
      expect(e.borderWidth).toBeUndefined();
      expect(e.borderRadius).toBeUndefined();
      expect(e.borderBottomWidth).toBe(TOKENS.borders.widthFocus);
    });
    const elegido = screen.getByRole('radio', { name: 'Ánimo: 4 de 5, Bien' });
    expect(StyleSheet.flatten(elegido.props.style).borderBottomColor).toBe(TOKENS.colors.accent);
    const otro = screen.getByRole('radio', { name: /^Ánimo: 3 de 5/ });
    expect(StyleSheet.flatten(otro.props.style).borderBottomColor).toBe('transparent');
    expect(screen.getByText('Dormiste')).toBeTruthy();
  });
});

describe('CA-5: el mes de Inicio sin caja', () => {
  const MonthBlockReal = jest.requireActual('../src/components/heatmap/MonthBlock').default;
  const estiloRaiz = async (props) => {
    await render(<MonthBlockReal year={2026} monthIndex={11} fechaHoy={JUEVES} {...props} />);
    return StyleSheet.flatten(screen.toJSON().props.style);
  };

  test('con anchoCompleto no tiene fondo ni borde exterior', async () => {
    const e = await estiloRaiz({ anchoCompleto: true, tamanoGrande: true });
    expect(e.backgroundColor).toBe('transparent');
    expect(e.borderWidth).toBe(0);
    expect(e.paddingVertical).toBe(TOKENS.spacing.ms);
    expect(e.paddingHorizontal).toBe(TOKENS.spacing.sm);
  });

  test('sin anchoCompleto no cambia', async () => {
    const e = await estiloRaiz({});
    expect(e.backgroundColor).toBe(TOKENS.colors.surface);
    expect(e.borderWidth).toBe(1);
    expect(e.borderColor).toBe(TOKENS.colors.borderDefault);
  });
});

describe('CA-7: sin hex ni números sueltos en lo tocado (Parte B)', () => {
  test('los estilos nuevos usan tokens', () => {
    const consejo = leer('src/components/inicio/TarjetaConsejoDelDia.jsx');
    expect(consejo).toMatch(/encabezadoIA: \{[^}]*TOKENS\.spacing\.xs[^}]*\}/);
    expect(consejo).not.toMatch(/#[0-9a-fA-F]{3,6}\b/);
    const mes = leer('src/components/heatmap/MonthBlock.jsx');
    const completo = mes.match(/contenedorMesCompleto: \{[^}]*\}/)[0];
    expect(completo).not.toMatch(/: [1-9]\d*(\.\d+)?,/);
    expect(completo).not.toMatch(/#[0-9a-fA-F]{3,6}\b/);
  });
});
