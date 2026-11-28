/**
 * Racha sin culpa: comodines y mensaje de regreso (Spec 082, CA-1 a CA-4).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { rachaDias, sumarDias } from '../src/utils/rachas';
import { diasSinActividad, hayActividad } from '../src/utils/actividadDias';
import { siguienteAccion } from '../src/utils/siguienteAccion';
import { leidoComodines, textoComodines } from '../src/utils/textosRacha';
import TarjetaMotivacion from '../src/components/TarjetaMotivacion';
import EstadisticasEstudioCard from '../src/components/EstadisticasEstudioCard';
import { resumenSemanaEntrenos } from '../src/utils/motivacionEntrenos';

const HOY = '2026-11-28';
/** `n` días seguidos que empiezan en `inicio`. */
const seguidos = (inicio, n) => Array.from({ length: n }, (_, i) => sumarDias(inicio, i));
const opc = { comodines: true };

describe('rachaDias con comodines (CA-1, CA-2)', () => {
  it('7 días + hueco + 1 día: racha 8, comodín gastado en el hueco', () => {
    const fechas = [...seguidos('2026-11-19', 7), '2026-11-27'];
    const r = rachaDias(fechas, '2026-11-27', opc);
    expect(r).toMatchObject({ actual: 8, mejor: 8, comodines: 0, diasProtegidos: ['2026-11-26'] });
  });

  it('6 días + hueco + 1 día: la racha vuelve a 1', () => {
    const fechas = [...seguidos('2026-11-20', 6), '2026-11-27'];
    expect(rachaDias(fechas, '2026-11-27', opc)).toMatchObject({ actual: 1, mejor: 6, diasProtegidos: [] });
  });

  it('14 días + 2 huecos seguidos + 1 día: racha 15', () => {
    const fechas = [...seguidos('2026-11-01', 14), '2026-11-17'];
    const r = rachaDias(fechas, '2026-11-17', opc);
    expect(r).toMatchObject({ actual: 15, comodines: 0, diasProtegidos: ['2026-11-15', '2026-11-16'] });
  });

  it('no guarda más de 2 comodines', () => {
    const r = rachaDias(seguidos('2026-10-01', 28), '2026-10-28', opc);
    expect(r.comodines).toBe(2);
  });

  it('hoy vacío no gasta ni rompe; ayer vacío sí gasta', () => {
    const fechas = seguidos('2026-11-20', 7); // 20–26
    expect(rachaDias(fechas, '2026-11-27', opc)).toMatchObject({ actual: 7, comodines: 1, diasProtegidos: [] });
    expect(rachaDias(fechas, HOY, opc)).toMatchObject({ actual: 7, comodines: 0, diasProtegidos: ['2026-11-27'] });
  });

  it('los descansos son puentes y no gastan comodín', () => {
    const fechas = [...seguidos('2026-11-19', 7), '2026-11-27'];
    const r = rachaDias(fechas, '2026-11-27', { ...opc, puentes: ['2026-11-26'] });
    expect(r).toMatchObject({ actual: 8, comodines: 1, diasProtegidos: [] });
  });

  it('sin la opción, el resultado de siempre', () => {
    const fechas = [...seguidos('2026-11-19', 7), '2026-11-27'];
    expect(rachaDias(fechas, '2026-11-27')).toEqual({ actual: 1, mejor: 7, ultimaFecha: '2026-11-27' });
    expect(rachaDias([], HOY, opc)).toEqual({ actual: 0, mejor: 0, ultimaFecha: null, comodines: 0, diasProtegidos: [] });
  });

  it('la racha actual nunca supera la mejor', () => {
    const casos = [
      [...seguidos('2026-10-01', 10), ...seguidos('2026-10-13', 5), '2026-10-20'],
      [...seguidos('2026-11-01', 3), '2026-11-05', ...seguidos('2026-11-07', 9)],
    ];
    casos.forEach((fechas) => {
      const r = rachaDias(fechas, HOY, opc);
      expect(r.actual).toBeLessThanOrEqual(r.mejor);
    });
  });
});

describe('textos', () => {
  it('singular y plural', () => {
    expect(textoComodines(1)).toBe('1 comodín');
    expect(textoComodines(2)).toBe('2 comodines');
    expect(leidoComodines(0)).toBe('');
    expect(leidoComodines(2, 'estudias')).toBe('Tienes 2 comodines: si un día no estudias, tu racha sigue.');
  });
});

describe('UI (CA-3)', () => {
  const props = (racha) => ({
    racha,
    semana: resumenSemanaEntrenos([], HOY, 3),
    meta: 3,
    cargado: true,
    cambiarMeta: jest.fn(),
  });

  it('TarjetaMotivacion muestra el comodín y su lectura', async () => {
    await render(<TarjetaMotivacion {...props({ actual: 8, mejor: 8, comodines: 1, diasProtegidos: [] })} />);
    expect(screen.getByText('1 comodín guardado: si un día no registras, tu racha sigue.')).toBeTruthy();
    expect(screen.getByLabelText('Tienes 1 comodín: si un día no registras, tu racha sigue.')).toBeTruthy();
  });

  it('TarjetaMotivacion sin comodines no cambia', async () => {
    await render(<TarjetaMotivacion {...props({ actual: 2, mejor: 2, comodines: 0, diasProtegidos: [] })} />);
    expect(screen.queryByText(/comod/)).toBeNull();
  });

  it('EstadisticasEstudioCard con 7 días de estudio muestra 1 comodín', async () => {
    const sesiones = seguidos('2026-11-21', 7).map((fecha) => ({ id: fecha, fecha, minutos: 30, materiaId: 'm1' }));
    await render(
      <EstadisticasEstudioCard sesiones={sesiones} obtenerMateriaPorId={(id) => ({ id, nombre: 'M' })} fechaHoy={HOY} />
    );
    expect(screen.getByText('1 comodín guardado: si un día no estudias, tu racha sigue.')).toBeTruthy();
  });
});

describe('regreso (CA-4)', () => {
  const dia = (extra) => ({ entrenamientos: [], comidasCount: 0, aguaMl: 0, minutosEstudio: 0, ...extra });

  it('diasSinActividad', () => {
    expect(diasSinActividad({}, HOY)).toBeNull();
    expect(diasSinActividad({ '2026-11-25': dia({ comidasCount: 2 }) }, HOY)).toBe(3);
    expect(diasSinActividad({ '2026-11-27': dia({ aguaMl: 250 }) }, HOY)).toBe(1);
    // Hoy y fechas futuras no cuentan; un descanso solo tampoco.
    expect(diasSinActividad({ [HOY]: dia({ aguaMl: 250 }), '2026-12-01': dia({ aguaMl: 1 }) }, HOY)).toBeNull();
    expect(hayActividad({ ...dia(), isRestDay: true })).toBe(false);
  });

  const BASE = {
    perfilCompleto: true,
    hayMeta: true,
    ejerciciosHoy: 0,
    diasEntrenadosSemana: 0,
    metaSemanal: 3,
    proteinas: 0,
    metaProteinas: 120,
    aguaMl: 0,
    metaAgua: 3000,
  };

  it('sale con 3 días o más sin nada y nada hoy', () => {
    const r = siguienteAccion({ ...BASE, hoyHayActividad: false, diasSinActividad: 3 }, 10);
    expect(r).toMatchObject({ id: 'regreso', accion: { id: 'agua', texto: '+ 250 ml' } });
    expect(r.texto).not.toMatch(/perd|romp/i);
  });

  it('no sale con algo hoy, con 2 días o sin historial; el perfil sigue ganando', () => {
    expect(siguienteAccion({ ...BASE, hoyHayActividad: true, diasSinActividad: 5 }, 10).id).not.toBe('regreso');
    expect(siguienteAccion({ ...BASE, hoyHayActividad: false, diasSinActividad: 2 }, 10).id).not.toBe('regreso');
    expect(siguienteAccion({ ...BASE, hoyHayActividad: false, diasSinActividad: null }, 10).id).not.toBe('regreso');
    expect(
      siguienteAccion({ ...BASE, perfilCompleto: false, hayMeta: false, hoyHayActividad: false, diasSinActividad: 9 }, 10)
        .id
    ).toBe('perfil');
  });
});
