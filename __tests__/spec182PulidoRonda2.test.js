/**
 * Spec 182: pulido de la ronda 2 (textos neutros, constancia en una cifra, «Primera sesión hecha» e interruptores).
 * Las pestañas sin números y la tarjeta en Entrenos se prueban en barraYTiraV2, barraPestanas y spec139Rutinas.
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import { PASOS_EJERCICIO } from '../src/constants/pasosEjercicio';
import { textoDiasActivosVentana, textoVentana } from '../src/utils/constancia';
import { textoRecordsRutina, textoResumenRutina } from '../src/components/entrenamientos/TarjetaResumenRutina';
import { sanearResumenRutina } from '../src/services/resumenRutina';

describe('Spec 182', () => {
  test('textos de ejercicios sin masculino genérico', () => {
    const todos = Object.values(PASOS_EJERCICIO).flatMap((p) => [...(p.pasos ?? []), p.seguridad ?? '']).join(' ');
    expect(todos).not.toMatch(/estés cómodo|de pie o sentado/i);
  });

  test('constancia: con un solo día, «1 día activo»; la ventana corta dice «desde tu primer registro»', () => {
    expect(textoDiasActivosVentana(['2026-12-02'], '2026-12-02', '2026-12-02')).toBe('1 día activo');
    expect(textoVentana({ activos: 3, total: 5, desdeInicio: true })).toBe('Activo 3 días desde tu primer registro'); // Spec 282 (CA-4)
  });

  test('«Primera sesión hecha» sin récords en la primera sesión; con récords, los récords', () => {
    expect(textoRecordsRutina([], true)).toBe('Primera sesión hecha');
    expect(textoRecordsRutina([], false)).toBe('Sin récords hoy');
    expect(textoRecordsRutina(['Remo'], true)).toBe('Récords: Remo');
    const base = { fecha: '2026-12-02', nombre: 'Casa', minutos: 20, ejercicios: 3, series: 9, volumen: 0, records: [] };
    expect(sanearResumenRutina({ ...base, primera: true }).primera).toBe(true);
    expect(sanearResumenRutina({ ...base, primera: 'sí' })).not.toHaveProperty('primera');
    expect(textoResumenRutina({ ...base, primera: true })).toContain('Primera sesión hecha');
  });

  test('Spec 213: interruptor encendido: botón claro también en la web (no el verde azulado de RN-web)', () => {
    const fuente = fs.readFileSync(path.resolve('src/components/base/InterruptorFila.jsx'), 'utf8');
    expect(fuente).toMatch(/activeThumbColor=\{C\.textPrimary\}/);
  });
});
