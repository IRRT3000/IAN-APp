/** Spec 090: ánimo y sueño como áreas (CA-1 a CA-4, CA-6). */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen } from '@testing-library/react-native';
import {
  calcularAreasDia,
  calcularContextoHabitos,
  calcularScoreVaso,
  contextoDeFecha,
} from '../src/utils/waterGlassEngine';
import { STORAGE_KEY_DIAS_DESCANSO, obtenerResumenAnualHabitos } from '../src/services/storage';
import { STORAGE_KEY_CHECKIN, guardarCheckin } from '../src/services/checkin';
import * as aviso from '../src/utils/avisoHabitos';
import { diasSinActividad, hayActividad } from '../src/utils/actividadDias';
import { construirContextoConsejo } from '../src/utils/consejoDiario';
import DaySummaryModal from '../src/components/heatmap/DaySummaryModal';
import TarjetaCheckin from '../src/components/inicio/TarjetaCheckin';

const TODAS = { aguaCuenta: true, estudioCuenta: true, animoCuenta: true, suenoCuenta: true, metaAgua: 2000 };

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.restoreAllMocks();
});

describe('CA-1: motor', () => {
  it('ánimo suma por registrarlo y el sueño es proporcional con tope', () => {
    expect(calcularAreasDia({ animo: 1 }, TODAS).animo).toBe(1);
    expect(calcularAreasDia({}, TODAS).animo).toBe(0);
    expect(calcularAreasDia({ suenoHoras: 3.5 }, TODAS).sueno).toBe(0.5);
    expect(calcularAreasDia({ suenoHoras: 10 }, TODAS).sueno).toBe(1);
    expect(calcularAreasDia({}, TODAS).sueno).toBe(0);
  });

  it('sin contexto no cuentan (null)', () => {
    expect(calcularAreasDia({ animo: 4, suenoHoras: 8 }, {})).toMatchObject({ animo: null, sueno: null });
  });

  it('score con 6 áreas: agua, estudio, ánimo y sueño a 1 → 0,67', () => {
    const dia = { aguaMl: 2000, minutosEstudio: 30, animo: 3, suenoHoras: 8 };
    expect(calcularScoreVaso(dia, TODAS)).toBe(0.67);
  });

  it('el corte es el primer registro de cada campo', () => {
    const ctx = calcularContextoHabitos({
      checkins: { '2026-03-10': { suenoHoras: 7 }, '2026-03-12': { animo: 4 }, x: { animo: 1 } },
    });
    expect(ctx).toMatchObject({ primeraFechaAnimo: '2026-03-12', primeraFechaSueno: '2026-03-10' });
    expect(contextoDeFecha(ctx, '2026-03-11')).toMatchObject({ animoCuenta: false, suenoCuenta: true });
    expect(contextoDeFecha(ctx, '2026-03-12')).toMatchObject({ animoCuenta: true, suenoCuenta: true });
  });
});

describe('CA-2: resumen anual', () => {
  it('un día con solo check-in aparece; los días previos no cambian', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_DIAS_DESCANSO, JSON.stringify(['2026-03-01']));
    const antes = await obtenerResumenAnualHabitos(2026, { metaAgua: 2000 });
    await AsyncStorage.setItem(STORAGE_KEY_CHECKIN, JSON.stringify({ '2026-03-10': { animo: 4, suenoHoras: 3.5 } }));
    const r = await obtenerResumenAnualHabitos(2026, { metaAgua: 2000 });
    expect(r['2026-03-10']).toMatchObject({ animo: 4, suenoHoras: 3.5, areas: { animo: 1, sueno: 0.5 } });
    // Entreno 0, comida 0, ánimo 1, sueño 0,5 → 1,5 / 4.
    expect(r['2026-03-10'].score).toBe(0.38);
    expect(antes['2026-03-01'].score).toBe(0.5); // descanso: entreno 1, comida 0
    expect(r['2026-03-01'].score).toBe(antes['2026-03-01'].score);
  });
});

describe('CA-3: aviso al guardar', () => {
  it('avisa tras escribir y no avisa si falla', async () => {
    let guardadoAlAvisar = null;
    const espia = jest.spyOn(aviso, 'avisarCambioHabitos').mockImplementation(() => {
      guardadoAlAvisar = AsyncStorage.getItem(STORAGE_KEY_CHECKIN);
    });
    await guardarCheckin('2026-03-10', { animo: 3 });
    await Promise.resolve();
    expect(espia).toHaveBeenCalledTimes(1);
    // El aviso llega con el dato ya escrito.
    expect(JSON.parse(await guardadoAlAvisar)).toEqual({ '2026-03-10': { animo: 3 } });
    espia.mockClear();
    await expect(guardarCheckin('2026-03-10', { animo: 9 })).rejects.toThrow();
    await Promise.resolve();
    expect(espia).not.toHaveBeenCalled();
  });
});

describe('CA-4: actividad', () => {
  it('el check-in cuenta como actividad', () => {
    expect(hayActividad({ animo: 2 })).toBe(true);
    expect(hayActividad({ suenoHoras: 6 })).toBe(true);
    expect(hayActividad({ animo: null, suenoHoras: null })).toBe(false);
    expect(diasSinActividad({ '2026-11-27': { animo: 3 } }, '2026-11-29')).toBe(2);
  });

  it('el consejo no cuenta días con solo check-in', () => {
    const c = construirContextoConsejo({
      fechaHoy: '2026-11-29',
      resumenAnual: { '2026-11-27': { animo: 3, suenoHoras: 7 }, '2026-11-26': { animo: 2 } },
      hoy: {},
      metas: {},
      perfil: null,
      hora: 9,
    });
    expect(c.hayDatos).toBe(false);
  });
});

describe('CA-6: resumen del día', () => {
  it('el resumen del día muestra ánimo y sueño', async () => {
    await render(
      <DaySummaryModal
        visible
        fechaStr="2026-03-12"
        fechaHoy="2026-11-28"
        resumen={{ animo: 4, suenoHoras: 7.5, areas: { entreno: 0, comida: 0, agua: null, estudio: null, animo: 1, sueno: 1 } }}
        onClose={jest.fn()}
      />
    );
    expect(screen.getByLabelText('Ánimo: 4 de 5, Bien, aporta 25 %')).toBeTruthy();
    expect(screen.getByLabelText('Sueño: 7,5 h, aporta 25 %')).toBeTruthy();
  });

  // Spec 099, CA-5: ni compacta ni abierta habla de días seguidos.
  const sinDiasSeguidos = () => {
    expect(screen.queryByText(/registrando|racha|comod/i)).toBeNull();
    expect(screen.queryByLabelText(/registrando|racha|comod/i)).toBeNull();
  };

  it('la tarjeta no muestra días seguidos, compacta y abierta', async () => {
    await render(<TarjetaCheckin checkinHoy={{ animo: 4, suenoHoras: 7 }} onGuardar={jest.fn()} />);
    sinDiasSeguidos();
    await fireEvent.press(screen.getByRole('button', { name: 'Cambiar ánimo y sueño de hoy' }));
    expect(screen.getByRole('button', { name: 'Listo' })).toBeTruthy();
    sinDiasSeguidos();
    screen.unmount();
    await render(<TarjetaCheckin checkinHoy={{}} onGuardar={jest.fn()} />);
    sinDiasSeguidos();
  });
});
