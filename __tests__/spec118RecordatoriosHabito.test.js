/**
 * Spec 118: recordatorios por hábito. Plan, recorte, «hecho hoy», saneo, servicio con expo-notifications simulado
 * y respaldo (CA-1 a CA-4 y CA-7).
 */
import '../test-utils/setupComponentes';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as N from 'expo-notifications';
import {
  HABITOS,
  IDS_HABITOS,
  LIMITE_AVISOS,
  configHabitoValida,
  configHabitosPorDefecto,
  planHabitos,
  recortarAlLimite,
  sanearConfigHabitos,
} from '../src/utils/recordatoriosHabito';
import { planRecordatorios } from '../src/utils/recordatorios';
import { hechoHoy } from '../src/utils/hechoHoyHabitos';
import {
  CLAVE_RECORDATORIOS_HABITO,
  __reiniciarRecordatoriosParaTests,
  cancelarTodosLosRecordatorios,
  cargarConfigHabitos,
  desactivarRecordatorio,
  guardarConfigHabito,
  pedirPermisoNotificaciones,
  reprogramarRecordatorios,
} from '../src/services/recordatorios';
import { CLAVE_PREFERENCIAS } from '../src/services/sonidos';
import { construirRespaldo, exportarRespaldo, restaurarRespaldo, validarRespaldo } from '../src/services/respaldo';
import { CLAVE_ULTIMO_RESPALDO, cargarUltimoRespaldo } from '../src/services/ultimoRespaldo';
import { obtenerFechaLocal } from '../src/utils/dateUtilsLocal';
import { suscribirCambioHabitos } from '../src/utils/avisoHabitos';
import { sumarDias } from '../src/utils/tendenciaPeso';
import { borrarTodosLosDatos } from '../src/services/borrarTodo';

// 2026-11-30 es lunes.
const HOY = '2026-11-30';
const A_LAS_9 = new Date(2026, 10, 30, 9, 0);
const conHabitos = (cambios) => {
  const base = configHabitosPorDefecto();
  Object.entries(cambios).forEach(([id, c]) => {
    base[id] = { ...base[id], ...c };
  });
  return base;
};
const todosActivos = (respaldoDiario = false) =>
  conHabitos({
    ...Object.fromEntries(IDS_HABITOS.map((id) => [id, { activo: true, horas: [{ h: 20, m: 0 }] }])),
    agua: { activo: true, horas: [{ h: 10, m: 0 }, { h: 13, m: 0 }, { h: 17, m: 0 }] },
    ...(respaldoDiario ? { respaldo: { activo: true, horas: [{ h: 20, m: 0 }], dias: [0, 1, 2, 3, 4, 5, 6] } } : {}),
  });
const porFecha = (plan) => plan.reduce((acc, a) => ({ ...acc, [a.fecha]: (acc[a.fecha] || 0) + 1 }), {});

describe('plan de los hábitos', () => {
  it('CA-1: agua a las 10:00 y 17:00 todos los días, a las 9:00 → 2 hoy y 2 por día los 6 siguientes', () => {
    const config = conHabitos({ agua: { activo: true, horas: [{ h: 10, m: 0 }, { h: 17, m: 0 }] } });
    const plan = planHabitos({ hoy: HOY, ahora: A_LAS_9, config, hechoHoy: {} });
    expect(plan).toHaveLength(14);
    expect(Object.values(porFecha(plan))).toEqual([2, 2, 2, 2, 2, 2, 2]);
    expect(plan[0]).toMatchObject({ id: 'ixn-habito-agua-2026-11-30-1000', habito: 'agua', fecha: HOY });
    expect(plan[0].fechaHora).toEqual(new Date(2026, 10, 30, 10, 0));
    expect(plan[1].id).toBe('ixn-habito-agua-2026-11-30-1700');
  });

  it('una hora de hoy que ya pasó no se programa; los días fuera de `dias` tampoco', () => {
    const config = conHabitos({ agua: { activo: true, horas: [{ h: 10, m: 0 }, { h: 17, m: 0 }], dias: [1] } });
    const plan = planHabitos({ hoy: HOY, ahora: new Date(2026, 10, 30, 12, 0), config });
    expect(plan.map((a) => a.id)).toEqual(['ixn-habito-agua-2026-11-30-1700']);
  });

  it('«Hacer el respaldo» por defecto solo el domingo; 23:45 es válida', () => {
    const config = conHabitos({ respaldo: { activo: true, horas: [{ h: 23, m: 45 }] } });
    const plan = planHabitos({ hoy: HOY, ahora: A_LAS_9, config });
    expect(plan.map((a) => a.id)).toEqual(['ixn-habito-respaldo-2026-12-06-2345']);
    expect(plan[0].fechaHora.getDay()).toBe(0);
  });

  it('CA-2: con el hábito hecho hoy no sale el de hoy pero sí los siguientes (los 7 hábitos)', () => {
    const config = conHabitos(
      Object.fromEntries(IDS_HABITOS.map((id) => [id, { activo: true, dias: [0, 1, 2, 3, 4, 5, 6] }]))
    );
    IDS_HABITOS.forEach((id) => {
      const plan = planHabitos({ hoy: HOY, ahora: A_LAS_9, config, hechoHoy: { [id]: true } });
      const suyos = plan.filter((a) => a.habito === id);
      expect(suyos.some((a) => a.fecha === HOY)).toBe(false);
      expect(suyos.some((a) => a.fecha === sumarDias(HOY, 1))).toBe(true);
      // Los demás hábitos siguen avisando hoy.
      expect(plan.filter((a) => a.habito !== id && a.fecha === HOY)).toHaveLength(IDS_HABITOS.length - 1);
    });
  });

  it('respaldo del miércoles: el domingo siguiente no avisa y el de después sí (todos los días cubiertos, no solo hoy)', () => {
    const config = conHabitos({ respaldo: { activo: true } });
    const miercoles = '2026-11-25';
    // Sábado 28: el plan llega al domingo 29 (≤ miércoles + 6) y no hay aviso de respaldo.
    const antes = planHabitos({ hoy: '2026-11-28', ahora: new Date(2026, 10, 28, 9), config, ultimoRespaldo: miercoles });
    expect(antes.filter((a) => a.habito === 'respaldo')).toEqual([]);
    // Sin el último respaldo, ese domingo sí avisaría.
    expect(planHabitos({ hoy: '2026-11-28', ahora: new Date(2026, 10, 28, 9), config }).map((a) => a.id)).toEqual([
      'ixn-habito-respaldo-2026-11-29-2000',
    ]);
    // Sábado 5 de diciembre: el domingo 6 ya queda fuera de los 6 días y avisa.
    const despues = planHabitos({ hoy: '2026-12-05', ahora: new Date(2026, 11, 5, 9), config, ultimoRespaldo: miercoles });
    expect(despues.map((a) => a.id)).toEqual(['ixn-habito-respaldo-2026-12-06-2000']);
  });

  it('CA-4: un hábito apagado no programa nada', () => {
    expect(planHabitos({ hoy: HOY, ahora: A_LAS_9, config: configHabitosPorDefecto() })).toEqual([]);
  });

  it('frases neutras de 3 por hábito que rotan por fecha', () => {
    HABITOS.forEach((h) => expect(h.frases).toHaveLength(3));
    const config = conHabitos({ animo: { activo: true } });
    // Dentro de un mismo mes, tres días seguidos dan las tres frases.
    const cuerpos = planHabitos({ hoy: '2026-11-20', ahora: new Date(2026, 10, 20, 9), config }).map((a) => a.cuerpo);
    expect(new Set(cuerpos.slice(0, 3)).size).toBe(3);
    const todas = HABITOS.flatMap((h) => h.frases).join(' ');
    expect(todas).not.toMatch(/olvid|deberías|no has|otra vez|fallaste/i);
  });
});

describe('recorte al límite (RF-4)', () => {
  it('CA-3: todo activo y agua con 3 horas → ≤ 60 y hoy y mañana completos', () => {
    const config = todosActivos();
    const general = planRecordatorios({ hoy: HOY, ahora: A_LAS_9, hora: 20, hayActividadHoy: false });
    const habitos = planHabitos({ hoy: HOY, ahora: A_LAS_9, config });
    const r = recortarAlLimite(general, habitos, LIMITE_AVISOS, HOY);
    const total = r.general.length + r.habitos.length;
    expect(total).toBeLessThanOrEqual(60);
    [HOY, sumarDias(HOY, 1)].forEach((fecha) => {
      expect(r.habitos.filter((a) => a.fecha === fecha)).toEqual(habitos.filter((a) => a.fecha === fecha));
      expect(r.general.filter((a) => a.fecha === fecha)).toHaveLength(1);
    });
  });

  it('peor caso (70: respaldo diario): se va el día más lejano entero y hoy/mañana se quedan', () => {
    const general = planRecordatorios({ hoy: HOY, ahora: A_LAS_9, hora: 20, hayActividadHoy: false });
    const habitos = planHabitos({ hoy: HOY, ahora: A_LAS_9, config: todosActivos(true) });
    expect(general.length + habitos.length).toBe(70);
    const r = recortarAlLimite(general, habitos, 60, HOY);
    expect(r.general.length + r.habitos.length).toBe(60);
    const ultimo = sumarDias(HOY, 6);
    expect([...r.general, ...r.habitos].some((a) => a.fecha === ultimo)).toBe(false);
    expect(porFecha([...r.general, ...r.habitos])[sumarDias(HOY, 5)]).toBe(10);
  });

  it('dentro del día: primero los hábitos en orden inverso y al final el general', () => {
    const general = planRecordatorios({ hoy: HOY, ahora: A_LAS_9, hora: 20, hayActividadHoy: false });
    const habitos = planHabitos({ hoy: HOY, ahora: A_LAS_9, config: todosActivos(true) });
    const r = recortarAlLimite(general, habitos, 65, HOY);
    const ultimo = sumarDias(HOY, 6);
    expect(r.habitos.filter((a) => a.fecha === ultimo).map((a) => a.id)).toEqual([
      `ixn-habito-agua-${ultimo}-1000`,
      `ixn-habito-agua-${ultimo}-1300`,
      `ixn-habito-agua-${ultimo}-1700`,
      `ixn-habito-peso-${ultimo}-2000`,
    ]);
    expect(r.general.some((a) => a.fecha === ultimo)).toBe(true);
    const r2 = recortarAlLimite(general, habitos, 61, HOY);
    expect(r2.habitos.some((a) => a.fecha === ultimo)).toBe(false);
    expect(r2.general.some((a) => a.fecha === ultimo)).toBe(true);
  });

  it('sin exceso no toca nada', () => {
    const r = recortarAlLimite([{ id: 'a', fecha: HOY }], [], 60, HOY);
    expect(r.general).toHaveLength(1);
  });
});

describe('hecho hoy (RF-3)', () => {
  const base = { hoy: HOY, metaAgua: 2000 };
  it('cada hábito con su condición', () => {
    expect(hechoHoy({ ...base, agua: { [HOY]: 1999 } }).agua).toBe(false);
    expect(hechoHoy({ ...base, agua: { [HOY]: 2000 } }).agua).toBe(true);
    expect(hechoHoy({ ...base, cambiosFisicos: [{ fecha: HOY, pesoKg: 10 }] }).peso).toBe(false);
    expect(hechoHoy({ ...base, cambiosFisicos: [{ fecha: HOY, pesoKg: '72,5' }] }).peso).toBe(false);
    expect(hechoHoy({ ...base, cambiosFisicos: [{ fecha: HOY, pesoKg: 72.5 }] }).peso).toBe(true);
    expect(hechoHoy({ ...base, cambiosFisicos: [{ fecha: '2026-11-29', pesoKg: 72.5 }] }).peso).toBe(false);
    expect(hechoHoy({ ...base, comidas: [{ fecha: HOY }] }).comida).toBe(true);
    expect(hechoHoy({ ...base, sesiones: [{ fecha: HOY, minutos: 0 }] }).estudio).toBe(false);
    expect(hechoHoy({ ...base, sesiones: [{ fecha: HOY, minutos: 25 }] }).estudio).toBe(true);
    expect(hechoHoy({ ...base, checkins: { [HOY]: { animo: 3 } } }).animo).toBe(true);
    expect(hechoHoy({ ...base, checkins: { [HOY]: {} } }).animo).toBe(false);
    expect(hechoHoy({ ...base, entrenamientos: [{ fecha: HOY, tipo: 'cardio' }] }).entreno).toBe(true);
    expect(hechoHoy({ ...base, ultimoRespaldo: sumarDias(HOY, -6) }).respaldo).toBe(true);
    expect(hechoHoy({ ...base, ultimoRespaldo: sumarDias(HOY, -7) }).respaldo).toBe(false);
    expect(hechoHoy({ ...base, ultimoRespaldo: 'ayer' }).respaldo).toBe(false);
  });
  it('sin datos, nada hecho', () => {
    expect(Object.values(hechoHoy({ hoy: HOY })).every((v) => v === false)).toBe(true);
    expect(Object.values(hechoHoy({ hoy: 'x' })).every((v) => v === false)).toBe(true);
  });
});

describe('saneo (B3)', () => {
  it('config hostil: horas fuera de rango, días inválidos, __proto__ y claves ajenas', () => {
    const hostil = JSON.parse(
      JSON.stringify({
        agua: {
          activo: true,
          horas: [{ h: 5, m: 0 }, { h: 24, m: 0 }, { h: 10, m: 7 }, { h: 12, m: 0 }, { h: 10, m: 0 }, { h: 10, m: 0 }, { h: 11, m: 0 }, { h: 13, m: 0 }],
          dias: [7, -1, '1', 1.5],
        },
        peso: { activo: 'si', horas: [{ h: 8, m: 0 }, { h: 9, m: 0 }], dias: [3, 3, 1] },
        hack: { activo: true },
      }).replace('"hack"', '"__proto__":{"activo":true},"hack"')
    );
    const s = sanearConfigHabitos(hostil);
    expect(Object.keys(s)).toEqual(IDS_HABITOS);
    expect(s.agua).toEqual({ activo: true, horas: [{ h: 10, m: 0 }, { h: 11, m: 0 }, { h: 12, m: 0 }], dias: [0, 1, 2, 3, 4, 5, 6] });
    expect(s.peso).toEqual({ activo: false, horas: [{ h: 8, m: 0 }], dias: [1, 3] });
    expect({}.activo).toBeUndefined();
    IDS_HABITOS.forEach((id) => expect(configHabitoValida(id, s[id])).toBe(true));
    expect(sanearConfigHabitos(null)).toEqual(configHabitosPorDefecto());
    expect(sanearConfigHabitos([1, 2])).toEqual(configHabitosPorDefecto());
  });
  it('por defecto: todo apagado, agua a las 11:00, respaldo el domingo, el resto a las 20:00 todos los días', () => {
    const d = configHabitosPorDefecto();
    expect(d.agua).toEqual({ activo: false, horas: [{ h: 11, m: 0 }], dias: [0, 1, 2, 3, 4, 5, 6] });
    expect(d.respaldo).toEqual({ activo: false, horas: [{ h: 20, m: 0 }], dias: [0] });
    expect(d.estudio.horas).toEqual([{ h: 20, m: 0 }]);
    expect(configHabitoValida('agua', { activo: true, horas: [{ h: 10, m: 0 }, { h: 10, m: 0 }], dias: [1] })).toBe(false);
    expect(configHabitoValida('peso', { activo: true, horas: [{ h: 10, m: 0 }, { h: 11, m: 0 }], dias: [1] })).toBe(false);
    expect(configHabitoValida('__proto__', { activo: true, horas: [{ h: 10, m: 0 }], dias: [1] })).toBe(false);
  });
});

describe('servicio con expo-notifications simulado', () => {
  const datos = (extra = {}) => ({ hoy: HOY, ahora: A_LAS_9, hora: 20, hayActividadHoy: false, hechoHoy: {}, ...extra });
  const guardar = (config) => AsyncStorage.setItem(CLAVE_RECORDATORIOS_HABITO, JSON.stringify(config));

  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    __reiniciarRecordatoriosParaTests();
    N.getPermissionsAsync.mockResolvedValue({ granted: true });
  });
  afterEach(() => {
    N.getPermissionsAsync.mockReset();
    N.getPermissionsAsync.mockResolvedValue({ granted: false });
    Platform.OS = 'ios';
  });

  it('CA-1: con el general apagado programa los 14 de agua (disparador de fecha y canal)', async () => {
    await guardar(conHabitos({ agua: { activo: true, horas: [{ h: 10, m: 0 }, { h: 17, m: 0 }] } }));
    expect(await reprogramarRecordatorios(async () => datos())).toBe(true);
    expect(N.scheduleNotificationAsync).toHaveBeenCalledTimes(14);
    const primero = N.scheduleNotificationAsync.mock.calls[0][0];
    expect(primero).toMatchObject({ identifier: 'ixn-habito-agua-2026-11-30-1000', content: { title: 'IXN' } });
    expect(primero.trigger).toMatchObject({ type: 'date', channelId: 'recordatorios', date: new Date(2026, 10, 30, 10) });
  });

  it('primero cancela lo que sobra (de los dos prefijos) y luego programa', async () => {
    await guardar(conHabitos({ agua: { activo: true } }));
    N.getAllScheduledNotificationsAsync.mockResolvedValueOnce([
      { identifier: 'ixn-habito-agua-2026-11-20-1100' },
      { identifier: 'ixn-recordatorio-2026-11-29' },
      { identifier: 'ajeno' },
    ]);
    await reprogramarRecordatorios(async () => datos());
    expect(N.cancelScheduledNotificationAsync.mock.calls).toEqual([
      ['ixn-habito-agua-2026-11-20-1100'],
      ['ixn-recordatorio-2026-11-29'],
    ]);
    expect(Math.max(...N.cancelScheduledNotificationAsync.mock.invocationCallOrder)).toBeLessThan(
      Math.min(...N.scheduleNotificationAsync.mock.invocationCallOrder)
    );
  });

  it('CA-2 en el servicio: `hechoHoy` quita solo el de hoy', async () => {
    await guardar(conHabitos({ agua: { activo: true } }));
    await reprogramarRecordatorios(async () => datos({ hechoHoy: { agua: true } }));
    const ids = N.scheduleNotificationAsync.mock.calls.map((c) => c[0].identifier);
    expect(ids).toHaveLength(6);
    expect(ids.some((id) => id.includes(HOY))).toBe(false);
  });

  it('CA-3: todo activo + general → 60 o menos programados', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ recordatorioDiario: { activo: true, hora: 20 } }));
    await guardar(todosActivos(true));
    await reprogramarRecordatorios(async () => datos());
    expect(N.scheduleNotificationAsync.mock.calls.length).toBe(60);
  });

  it('CA-4: apagar un hábito cancela solo los suyos; el general solo los suyos', async () => {
    await guardar(conHabitos({ agua: { activo: true }, peso: { activo: true } }));
    const programados = [
      { identifier: 'ixn-habito-agua-2026-11-30-1100' },
      { identifier: 'ixn-habito-peso-2026-11-30-2000' },
      { identifier: 'ixn-recordatorio-2026-11-30' },
    ];
    N.getAllScheduledNotificationsAsync.mockResolvedValueOnce(programados);
    const config = await guardarConfigHabito('agua', { activo: false });
    expect(config.agua.activo).toBe(false);
    expect(config.peso.activo).toBe(true);
    expect(N.cancelScheduledNotificationAsync.mock.calls).toEqual([['ixn-habito-agua-2026-11-30-1100']]);

    jest.clearAllMocks();
    N.getAllScheduledNotificationsAsync.mockResolvedValueOnce(programados);
    await desactivarRecordatorio();
    expect(N.cancelScheduledNotificationAsync.mock.calls).toEqual([['ixn-recordatorio-2026-11-30']]);

    jest.clearAllMocks();
    N.getAllScheduledNotificationsAsync.mockResolvedValueOnce(programados);
    await cancelarTodosLosRecordatorios();
    expect(N.cancelScheduledNotificationAsync).toHaveBeenCalledTimes(3);
  });

  it('el servicio pasa `ultimoRespaldo` al plan', async () => {
    await guardar(conHabitos({ respaldo: { activo: true } }));
    await reprogramarRecordatorios(async () => datos({ ultimoRespaldo: '2026-11-30' }));
    expect(N.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('guardar con función: dos cambios seguidos se aplican sobre lo último guardado', async () => {
    const mas15 = (c) => ({ horas: [{ h: c.horas[0].h, m: c.horas[0].m + 15 }] });
    await Promise.all([guardarConfigHabito('agua', mas15), guardarConfigHabito('agua', mas15)]);
    expect((await cargarConfigHabitos()).agua.horas).toEqual([{ h: 11, m: 30 }]);
  });

  it('«Borrar todo» con avisos de hábitos programados los cancela todos y deja los hábitos apagados', async () => {
    await guardar(conHabitos({ agua: { activo: true }, peso: { activo: true } }));
    N.getAllScheduledNotificationsAsync.mockResolvedValue([
      { identifier: 'ixn-habito-agua-2026-11-30-1100' },
      { identifier: 'ixn-habito-peso-2026-11-30-2000' },
      { identifier: 'ixn-recordatorio-2026-11-30' },
      { identifier: 'ajeno' },
    ]);
    await borrarTodosLosDatos();
    const cancelados = N.cancelScheduledNotificationAsync.mock.calls.map((c) => c[0]);
    expect(cancelados).toEqual(
      expect.arrayContaining(['ixn-habito-agua-2026-11-30-1100', 'ixn-habito-peso-2026-11-30-2000', 'ixn-recordatorio-2026-11-30'])
    );
    expect(cancelados).not.toContain('ajeno');
    expect(N.scheduleNotificationAsync).not.toHaveBeenCalled();
    expect((await AsyncStorage.getAllKeys()).filter((k) => k.startsWith('@fitness_tracker_'))).toEqual([]);
    N.getAllScheduledNotificationsAsync.mockResolvedValue([]);
  });

  it('una reprogramación encolada justo después de cancelarlo todo (antes de borrar las claves) no programa', async () => {
    await guardar(conHabitos({ agua: { activo: true } }));
    const cancelar = cancelarTodosLosRecordatorios();
    const reprogramar = reprogramarRecordatorios(async () => datos());
    await cancelar;
    expect(await reprogramar).toBe(false);
    expect(N.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('guardar sanea y una clave ajena no se guarda', async () => {
    const c = await guardarConfigHabito('agua', { horas: [{ h: 30, m: 0 }], dias: [] });
    expect(c.agua).toEqual(configHabitosPorDefecto().agua);
    expect(await guardarConfigHabito('__proto__', { activo: true })).toEqual(configHabitosPorDefecto());
    expect(await cargarConfigHabitos()).toEqual(c);
    await AsyncStorage.setItem(CLAVE_RECORDATORIOS_HABITO, '{roto');
    expect(await cargarConfigHabitos()).toEqual(configHabitosPorDefecto());
  });

  it('el permiso se pide aparte, con el canal antes, sin tocar la preferencia del general', async () => {
    Platform.OS = 'android';
    N.getPermissionsAsync.mockResolvedValue({ granted: false });
    N.requestPermissionsAsync.mockResolvedValueOnce({ granted: true });
    expect(await pedirPermisoNotificaciones()).toBe(true);
    expect(N.setNotificationChannelAsync.mock.invocationCallOrder[0]).toBeLessThan(
      N.requestPermissionsAsync.mock.invocationCallOrder[0]
    );
    expect(await AsyncStorage.getItem(CLAVE_PREFERENCIAS)).toBeNull();
  });

  it('CA-6: en la web no se llama a expo-notifications', async () => {
    Platform.OS = 'web';
    await guardar(conHabitos({ agua: { activo: true } }));
    expect(await reprogramarRecordatorios(async () => datos())).toBe(false);
    expect(await pedirPermisoNotificaciones()).toBe(false);
    await guardarConfigHabito('agua', { activo: false });
    Object.values(N).forEach((f) => {
      if (typeof f === 'function' && f.mock) expect(f).not.toHaveBeenCalled();
    });
  });

  it('todo apagado al arrancar: no carga el módulo', async () => {
    expect(await reprogramarRecordatorios(async () => datos())).toBe(false);
    expect(N.getPermissionsAsync).not.toHaveBeenCalled();
  });
});

describe('respaldo (CA-7) y último respaldo (B1)', () => {
  const base = { app: 'mi-fitness-app', version: 1, creado: '2026-11-29', fotos: [] };
  beforeEach(async () => {
    await AsyncStorage.clear();
    Platform.OS = 'ios';
  });

  it('ida y vuelta conserva la configuración', async () => {
    const config = conHabitos({ agua: { activo: true, horas: [{ h: 10, m: 0 }, { h: 17, m: 30 }], dias: [1, 3] } });
    await AsyncStorage.setItem(CLAVE_RECORDATORIOS_HABITO, JSON.stringify(config));
    const respaldo = await construirRespaldo();
    await AsyncStorage.clear();
    const validado = validarRespaldo(JSON.parse(JSON.stringify(respaldo)));
    expect(validado.ok).toBe(true);
    await restaurarRespaldo(validado);
    expect(JSON.parse(await AsyncStorage.getItem(CLAVE_RECORDATORIOS_HABITO))).toEqual(config);
    expect(await cargarConfigHabitos()).toEqual(config);
  });

  it('una configuración hostil se sanea al importar y el resto del respaldo sigue', async () => {
    const hostil = '{"__proto__":{"activo":true},"agua":{"activo":true,"horas":[{"h":99,"m":0}],"dias":[9]},"x":1}';
    const validado = validarRespaldo({
      ...base,
      datos: { [CLAVE_RECORDATORIOS_HABITO]: hostil, '@fitness_tracker_entrenamientos_v1': '[]' },
    });
    expect(validado.ok).toBe(true);
    const guardado = JSON.parse(validado.datos[CLAVE_RECORDATORIOS_HABITO]);
    expect(Object.keys(guardado)).toEqual(IDS_HABITOS);
    expect(guardado.agua).toEqual({ ...configHabitosPorDefecto().agua, activo: true });
    await restaurarRespaldo(validado);
    expect((await cargarConfigHabitos()).agua.activo).toBe(true);
  });

  it('una lista en lugar de objeto marca el respaldo como dañado (forma laxa: objeto)', () => {
    expect(validarRespaldo({ ...base, datos: { [CLAVE_RECORDATORIOS_HABITO]: '[1]' } }).ok).toBe(false);
  });

  it('el último respaldo se anota al exportar (web), avisa y no viaja en el respaldo', async () => {
    Platform.OS = 'web';
    const enlace = { click: jest.fn(), remove: jest.fn() };
    global.document = { createElement: () => enlace, body: { appendChild: jest.fn() } };
    global.URL.createObjectURL = jest.fn(() => 'blob:x');
    global.URL.revokeObjectURL = jest.fn();
    const oyente = jest.fn();
    const quitar = suscribirCambioHabitos(oyente);
    try {
      await exportarRespaldo();
    } finally {
      quitar();
      delete global.document;
    }
    expect(await cargarUltimoRespaldo()).toBe(obtenerFechaLocal());
    expect(oyente).toHaveBeenCalled();
    const { datos } = await construirRespaldo();
    expect(datos[CLAVE_ULTIMO_RESPALDO]).toBeUndefined();
  });

  it('el último respaldo se anota al compartir en nativo', async () => {
    await exportarRespaldo();
    expect(await cargarUltimoRespaldo()).toBe(obtenerFechaLocal());
  });
});
