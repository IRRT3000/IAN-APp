/**
 * Spec 151: récords celebrados y «Inicio → Ahora».
 * CA-1 (texto de la franja con peso; háptico y «Quitar animaciones» en avisoRecord.test.js), CA-2 (tarjeta en «Ver
 * progreso», oculta con un solo registro), CA-3 (compartir con la variante «progreso»), CA-4 (récord solo si supera,
 * diferencia y caso de un solo registro).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import ModalProgresoEjercicio from '../src/components/entrenamientos/ModalProgresoEjercicio';
import ModalCompartirEntreno from '../src/components/entrenamientos/ModalCompartirEntreno';
import { VARIANTES_TARJETA, varianteTarjeta } from '../src/components/entrenamientos/TarjetaCompartirEntreno';
import { textoNuevoRecord } from '../src/components/entrenamientos/FranjaMetaCumplida';
import { historialEjercicio, registroEsRecord } from '../src/utils/progresoEjercicio';
import {
  calcularInicioAhora,
  diasEntre,
  etiquetaInicioAhora,
  textoDiferencia,
  textoPeriodo,
} from '../src/utils/inicioAhora';

const reg = (id, fecha, peso, repeticiones = 5, ejercicio = 'Sentadilla') => ({
  id,
  ejercicio,
  fecha,
  creadoEn: 1,
  grupoMuscular: 'Piernas',
  implemento: 'Barra',
  series: 1,
  repeticiones,
  pesoMaximo: peso,
  seriesDetalle: [{ serie: 1, peso, repeticiones }],
});

const LISTA = [reg('1', '2026-10-01', 60), reg('2', '2026-10-22', 65), reg('3', '2026-11-12', 70)];

const vaciar = async () => {
  await act(async () => {});
  await act(async () => {});
};

describe('CA-4: detección de récord (criterio de registroEsRecord)', () => {
  const previo = [reg('p', '2026-10-01', 60)];
  it('supera el peso máximo → récord', () => {
    expect(registroEsRecord(previo, reg('n', '2026-10-08', 62.5))).toBe(true);
  });
  it('igualarlo (mismo peso y reps) no es récord', () => {
    expect(registroEsRecord(previo, reg('n', '2026-10-08', 60))).toBe(false);
  });
  it('sin historial previo nunca es récord', () => {
    expect(registroEsRecord([], reg('n', '2026-10-08', 100))).toBe(false);
  });
});

describe('CA-1: texto de la franja', () => {
  it('con peso: «¡Nuevo récord! Sentadilla 70 kg»', () => {
    expect(textoNuevoRecord('Sentadilla', 70)).toBe('¡Nuevo récord! Sentadilla 70 kg');
    expect(textoNuevoRecord('Sentadilla', 72.5)).toBe('¡Nuevo récord! Sentadilla 72,5 kg');
  });
  it('sin peso conserva el texto de la Spec 059', () => {
    expect(textoNuevoRecord('Sentadilla')).toBe('¡Nuevo récord en Sentadilla!');
  });
});

describe('CA-4: cálculo «Inicio → Ahora»', () => {
  it('diferencia en kg y % del primer registro a la mejor marca, con el periodo', () => {
    const datos = calcularInicioAhora(historialEjercicio(LISTA, 'Sentadilla'));
    expect(datos.fechaInicio).toBe('2026-10-01');
    expect(datos.dias).toBe(42);
    expect(datos.periodo).toBe('en 6 semanas');
    expect(datos.pesoMaximo).toEqual({ inicio: 60, ahora: 70, diferenciaKg: 10, diferenciaPct: 17 });
    expect(textoDiferencia(datos.pesoMaximo)).toBe('+10 kg (+17 %)');
    // 1RM Epley: 60 × 5 → 70; 70 × 5 → 81,5 (redondeo a 0,5).
    expect(datos.mejor1RM.inicio).toBe(70);
    expect(datos.mejor1RM.ahora).toBe(81.5);
    expect(datos.mejor1RM.diferenciaKg).toBe(11.5);
  });

  it('el «ahora» es la mejor marca aunque la última sesión sea peor', () => {
    const datos = calcularInicioAhora(historialEjercicio([...LISTA, reg('4', '2026-11-19', 50)], 'Sentadilla'));
    expect(datos.pesoMaximo.ahora).toBe(70);
    expect(datos.dias).toBe(49);
  });

  it('con un solo registro no hay tarjeta', () => {
    expect(calcularInicioAhora(historialEjercicio([reg('1', '2026-10-01', 60)], 'Sentadilla'))).toBeNull();
    expect(calcularInicioAhora([])).toBeNull();
    expect(calcularInicioAhora(null)).toBeNull();
  });

  it('los días sin peso (corporal) no cuentan como inicio', () => {
    const datos = calcularInicioAhora([
      { fecha: '2026-09-01', pesoMaximo: 0, mejor1RM: 0 },
      { fecha: '2026-10-01', pesoMaximo: 20, mejor1RM: 23.5 },
      { fecha: '2026-10-03', pesoMaximo: 25, mejor1RM: 29 },
    ]);
    expect(datos.fechaInicio).toBe('2026-10-01');
    expect(datos.periodo).toBe('en 2 días');
  });

  it('periodos y días entre fechas locales', () => {
    expect(diasEntre('2026-03-28', '2026-03-30')).toBe(2);
    expect(diasEntre('2026-12-31', '2027-01-01')).toBe(1);
    expect(textoPeriodo(1)).toBe('en 1 día');
    expect(textoPeriodo(90)).toBe('en 3 meses');
    expect(textoPeriodo(365)).toBe('en 1 año');
    expect(textoPeriodo(430)).toBe('en 1 año y 2 meses');
  });

  it('sin mejora: diferencia 0', () => {
    const datos = calcularInicioAhora(historialEjercicio([reg('1', '2026-10-01', 60), reg('2', '2026-10-08', 60)], 'Sentadilla'));
    expect(textoDiferencia(datos.pesoMaximo)).toBe('0 kg (0 %)');
  });
});

describe('CA-2 y CA-3: tarjeta en «Ver progreso» y compartir', () => {
  const montar = (entrenamientos, props = {}) =>
    render(
      <ModalProgresoEjercicio visible nombreEjercicio="Sentadilla" entrenamientos={entrenamientos} onCerrar={jest.fn()} {...props} />
    );

  it('con varios registros muestra «Inicio → Ahora» con diferencia y periodo', async () => {
    await montar(LISTA);
    await vaciar();
    expect(screen.getByTestId('tarjeta-inicio-ahora')).toBeTruthy();
    expect(screen.getByText('INICIO → AHORA')).toBeTruthy();
    expect(screen.getByText('en 6 semanas')).toBeTruthy();
    expect(screen.getByText('+10 kg (+17 %)')).toBeTruthy();
    // Sin menú de compartir del sistema no hay botón.
    expect(screen.queryByRole('button', { name: 'Compartir imagen de inicio y ahora' })).toBeNull();
  });

  it('con un solo registro no se muestra', async () => {
    await montar([reg('1', '2026-10-01', 60)]);
    await vaciar();
    expect(screen.queryByTestId('tarjeta-inicio-ahora')).toBeNull();
  });

  it('con puedeCompartir abre la variante «progreso» y la captura a 1080 × 1920', async () => {
    await montar(LISTA, { puedeCompartir: true });
    await vaciar();
    await fireEvent.press(screen.getByRole('button', { name: 'Compartir imagen de inicio y ahora' }));
    await vaciar();
    expect(screen.getByTestId('tarjeta-compartir-progreso')).toBeTruthy();
    expect(screen.getByText('Compartir progreso')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Compartir imagen del progreso' }));
    await vaciar();
    expect(captureRef).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ width: 1080, height: 1920 }));
    expect(Sharing.shareAsync).toHaveBeenCalled();
  });

  it('la variante «progreso» existe (9:16) y sin datos el modal no se pinta', async () => {
    expect(varianteTarjeta('progreso')).toBe('progreso');
    expect(VARIANTES_TARJETA.progreso.captura).toEqual({ width: 1080, height: 1920 });
    expect(VARIANTES_TARJETA.progreso.alto / VARIANTES_TARJETA.progreso.ancho).toBeCloseTo(16 / 9, 2);
    await render(<ModalCompartirEntreno visible variante="progreso" progreso={{ nombre: 'Sentadilla', datos: null }} onCerrar={jest.fn()} />);
    expect(screen.queryByTestId('tarjeta-compartir-progreso')).toBeNull();
  });

  it('la etiqueta accesible lee kilos y por ciento', () => {
    const datos = calcularInicioAhora(historialEjercicio(LISTA, 'Sentadilla'));
    expect(etiquetaInicioAhora('Sentadilla', datos)).toContain('Peso máximo: de 60 a 70 kilos, +10 kilos (+17 por ciento)');
  });
});
