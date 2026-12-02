/**
 * Spec 101: rutinas (CA-1 a CA-5, CA-17 del borrador y CA-18 estático).
 */
import fs from 'fs';
import path from 'path';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  MAX_RUTINAS,
  MENSAJES_RUTINA,
  esListaRutinasValida,
  esRutinaValida,
  nombreDisponible,
  rutinaDesdeRegistros,
  sanearRutinaEnCurso,
  validarNombreRutina,
} from '../src/utils/rutinas';
import { DEFINICIONES_PLANTILLA, PLANTILLAS_RUTINA, PROGRAMAS_PLANTILLA } from '../src/constants/plantillasRutina';
import { CATALOGO_EJERCICIOS_BASE } from '../src/constants/catalogoEjercicios';
import {
  STORAGE_KEY_RUTINAS,
  actualizarRutina,
  cargarRutinas,
  eliminarRutina,
  guardarRutina,
  restaurarRutina,
} from '../src/services/rutinas';
import {
  STORAGE_KEY_SESION_ACTIVA_DRAFT,
  cargarSesionActivaDraft,
  guardarSesionActivaDraft,
} from '../src/services/storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(() => ({ play: jest.fn(), seekTo: jest.fn(), volume: 1 })),
  setAudioModeAsync: jest.fn(async () => {}),
}));

const ej = (ejercicio, series = 3, repeticiones = null) => ({
  ejercicio,
  grupoMuscular: 'Pecho',
  implemento: 'Barra',
  series,
  repeticiones,
});
const rutina = (id, nombre = `Rutina ${id}`, extra = {}) => ({
  id,
  nombre,
  ejercicios: [ej('Press de banca'), ej('Remo', 4, 10)],
  creadoEn: 1,
  actualizadoEn: 1,
  ...extra,
});
const registro = (ejercicio, series, reps, creadoEn, extra = {}) => ({
  id: `${ejercicio}-${creadoEn}`,
  ejercicio,
  grupoMuscular: 'Pierna',
  implemento: 'Barra',
  fecha: '2026-11-29',
  creadoEn,
  seriesDetalle: Array.from({ length: series }, (_, i) => ({ serie: i + 1, peso: 60, repeticiones: reps })),
  ...extra,
});

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.restoreAllMocks();
});

describe('CA-1 validación', () => {
  test('nombre recortado, vacío, largo y repetido', () => {
    expect(validarNombreRutina('  Empuje  ', [])).toEqual({ valido: true, nombre: 'Empuje' });
    expect(validarNombreRutina('', []).error).toBe('Escribe un nombre para la rutina.');
    expect(validarNombreRutina('   ', []).error).toBe('Escribe un nombre para la rutina.');
    expect(validarNombreRutina('a'.repeat(41), []).error).toBe('El nombre admite hasta 40 caracteres.');
    expect(validarNombreRutina('a'.repeat(40), []).valido).toBe(true);
    const otras = [rutina('r1', 'Empuje')];
    expect(validarNombreRutina('empuje', otras).error).toBe('Ya tienes una rutina con ese nombre.');
    expect(validarNombreRutina('ÉMPUJE ', otras).error).toBe('Ya tienes una rutina con ese nombre.');
    expect(validarNombreRutina('empuje', otras, 'r1')).toEqual({ valido: true, nombre: 'empuje' });
  });

  test('esRutinaValida rechaza los límites del RF-8', () => {
    expect(esRutinaValida(rutina('r1'))).toBe(true);
    expect(esRutinaValida(rutina('r1', 'X', { ejercicios: [] }))).toBe(false);
    expect(esRutinaValida(rutina('r1', 'X', { ejercicios: Array.from({ length: 13 }, (_, i) => ej(`E${i}`)) }))).toBe(false);
    expect(esRutinaValida(rutina('r1', 'X', { ejercicios: Array.from({ length: 12 }, (_, i) => ej(`E${i}`)) }))).toBe(true);
    [0, 21, 2.5].forEach((series) => expect(esRutinaValida(rutina('r1', 'X', { ejercicios: [ej('A', series)] }))).toBe(false));
    [0, 201].forEach((reps) => expect(esRutinaValida(rutina('r1', 'X', { ejercicios: [ej('A', 3, reps)] }))).toBe(false));
    expect(esRutinaValida(rutina('r1', 'X', { ejercicios: [ej('A', 20, 200)] }))).toBe(true);
    expect(esRutinaValida(rutina('r1', 'X', { ejercicios: [ej('')] }))).toBe(false);
    expect(esRutinaValida(rutina('r1', 'X', { ejercicios: [ej('a'.repeat(121))] }))).toBe(false);
    expect(esRutinaValida(rutina('r1', 'X', { ejercicios: [ej('a'.repeat(120))] }))).toBe(true);
    expect(esRutinaValida(rutina('r1', 'X', { ejercicios: [{ ...ej('A'), grupoMuscular: 'g'.repeat(41) }] }))).toBe(false);
    expect(esRutinaValida(rutina(7))).toBe(false);
    expect(esRutinaValida(rutina('r1', 'X', { creadoEn: '1' }))).toBe(false);
  });

  test('esListaRutinasValida rechaza 21, ids repetidos y lo que no es un arreglo', () => {
    expect(esListaRutinasValida([])).toBe(true);
    expect(esListaRutinasValida(Array.from({ length: 20 }, (_, i) => rutina(`r${i}`)))).toBe(true);
    expect(esListaRutinasValida(Array.from({ length: 21 }, (_, i) => rutina(`r${i}`)))).toBe(false);
    expect(esListaRutinasValida([rutina('r1'), rutina('r1', 'Otra')])).toBe(false);
    expect(esListaRutinasValida({})).toBe(false);
    expect(esListaRutinasValida(null)).toBe(false);
  });
});

describe('CA-2 desde un día', () => {
  test('orden por creadoEn, sin cardio y con el repetido sumado', () => {
    const cardio = { id: 'k', tipo: 'cardio', ejercicio: 'Correr', minutos: 30, creadoEn: 0, fecha: '2026-11-29' };
    const r = rutinaDesdeRegistros([cardio, registro('Press', 2, 10, 2), registro('Sentadilla', 3, 8, 1), registro('Press', 2, 6, 3)]);
    expect(r.recortados).toBe(0);
    expect(r.ejercicios).toEqual([
      { ejercicio: 'Sentadilla', grupoMuscular: 'Pierna', implemento: 'Barra', series: 3, repeticiones: 8 },
      { ejercicio: 'Press', grupoMuscular: 'Pierna', implemento: 'Barra', series: 4, repeticiones: 10 },
    ]);
  });

  test('14 distintos dan 12 y recortados 2; las series sumadas se quedan en 20', () => {
    const catorce = Array.from({ length: 14 }, (_, i) => registro(`E${i}`, 3, 10, i));
    const r = rutinaDesdeRegistros(catorce);
    expect(r.ejercicios).toHaveLength(12);
    expect(r.recortados).toBe(2);
    expect(r.ejercicios[0].ejercicio).toBe('E0');
    const sumado = rutinaDesdeRegistros([registro('Press', 15, 10, 1), registro('Press', 15, 10, 2)]);
    expect(sumado.ejercicios[0].series).toBe(20);
  });

  test('valores por defecto, reps en 0 a null y desempate por posición (la lista va de nueva a antigua)', () => {
    const r = rutinaDesdeRegistros([
      { id: 'b', ejercicio: 'Nuevo', series: 2, repeticiones: 0, peso: 0 },
      { id: 'a', ejercicio: 'Viejo', series: 3, repeticiones: 250, peso: 50 },
    ]);
    expect(r.ejercicios.map((e) => e.ejercicio)).toEqual(['Viejo', 'Nuevo']);
    expect(r.ejercicios[0]).toMatchObject({ grupoMuscular: 'General', implemento: 'Otro', series: 3, repeticiones: 200 });
    expect(r.ejercicios[1].repeticiones).toBeNull();
    r.ejercicios.forEach((e) => expect(esRutinaValida(rutina('x', 'X', { ejercicios: [e] }))).toBe(true));
  });
});

test('CA-2: las reps de registros antiguos se redondean, no se truncan', () => {
  const r = rutinaDesdeRegistros([
    { id: 'a', ejercicio: 'Legado', series: 3, repeticiones: 8.6, peso: 50, creadoEn: 1 },
    { id: 'b', ejercicio: 'Texto', series: 2, repeticiones: '7,5', peso: 40, creadoEn: 2 },
    { id: 'c', ejercicio: 'Detalle', creadoEn: 3, seriesDetalle: [{ serie: 1, peso: 40, repeticiones: '9.4' }] },
  ]);
  expect(r.ejercicios.map((e) => [e.ejercicio, e.series, e.repeticiones])).toEqual([
    ['Legado', 3, 9],
    ['Texto', 2, 8],
    ['Detalle', 1, 9],
  ]);
});

describe('CA-3 plantillas', () => {
  test('Spec 201: 7 plantillas en 3 programas, resueltas contra el catálogo', () => {
    expect(PLANTILLAS_RUTINA).toHaveLength(7);
    expect(PROGRAMAS_PLANTILLA).toHaveLength(3);
    expect(PROGRAMAS_PLANTILLA.flatMap((p) => p.plantillas).sort()).toEqual(PLANTILLAS_RUTINA.map((p) => p.id).sort());
    const porId = new Map(CATALOGO_EJERCICIOS_BASE.map((e) => [e.id, e]));
    DEFINICIONES_PLANTILLA.forEach((d, i) => {
      const resuelta = PLANTILLAS_RUTINA[i];
      expect(resuelta.ejercicios).toHaveLength(d.items.length);
      d.items.forEach((item, j) => {
        const base = porId.get(item.idCatalogo);
        expect(base).toBeTruthy();
        expect(resuelta.ejercicios[j]).toMatchObject({
          ejercicio: base.nombre,
          grupoMuscular: base.grupoMuscular,
          implemento: base.implemento,
          series: 3,
        });
      });
    });
  });

  test('todas son válidas, con ids «plantilla-» y nombres sin repetir', () => {
    PLANTILLAS_RUTINA.forEach((p) => {
      expect(esRutinaValida(p)).toBe(true);
      expect(p.id.startsWith('plantilla-')).toBe(true);
    });
    expect(new Set(PLANTILLAS_RUTINA.map((p) => p.id)).size).toBe(7);
    expect(new Set(PLANTILLAS_RUTINA.map((p) => p.nombre)).size).toBe(7);
  });

  test('nombres literales del RF-3', () => {
    const texto = (id) => PLANTILLAS_RUTINA.find((p) => p.id === id).ejercicios.map((e) => `${e.ejercicio} ${e.repeticiones}`);
    // Spec 201 (CA-1): todo con mancuernas.
    expect(texto('plantilla-cuerpo-mancuernas')).toEqual([
      'Sentadilla con mancuerna al pecho 10',
      'Press de banca plano con mancuernas 10',
      'Remo unilateral con mancuerna 10',
      'Press militar sentado con mancuernas 10',
      'Zancadas caminando con mancuernas 10',
    ]);
    expect(texto('plantilla-cuerpo-completo')).toEqual([
      'Sentadilla con mancuerna al pecho 10',
      'Press de banca plano con mancuernas 10',
      'Jalón al pecho en polea 10',
      'Press militar sentado con mancuernas 10',
      'Peso muerto rumano 10',
    ]);
    expect(texto('plantilla-torso')).toEqual([
      'Press de banca plano con barra 8',
      'Remo con barra pronado 8',
      'Press militar sentado con mancuernas 10',
      'Jalón al pecho en polea 10',
      'Curl de bíceps con barra Z 12',
      'Extensiones de tríceps en polea alta (Cuerda) 12',
    ]);
    expect(texto('plantilla-pierna-a')).toEqual([
      'Sentadilla libre con barra 8',
      'Peso muerto rumano 10',
      'Prensa de piernas 45° 12',
      'Curl femoral acostado 12',
      'Elevación de talones de pie (Gemelos) 15',
    ]);
    expect(texto('plantilla-empuje')).toEqual([
      'Press de banca plano con barra 8',
      'Press inclinado con mancuernas 10',
      'Press militar de pie con barra 8',
      'Elevaciones laterales con mancuernas 15',
      'Extensiones de tríceps en polea alta (Cuerda) 12',
    ]);
    expect(texto('plantilla-tiron')).toEqual([
      'Dominadas pronadas 8',
      'Remo con barra pronado 8',
      'Remo en polea baja 10',
      'Jalón a la cara en polea alta 15',
      'Curl martillo con mancuernas 12',
    ]);
    expect(texto('plantilla-pierna-b')).toEqual([
      'Sentadilla libre con barra 8',
      'Prensa de piernas 45° 12',
      'Peso muerto rumano 10',
      'Extensiones de cuádriceps 12',
      'Elevación de talones de pie (Gemelos) 15',
    ]);
    expect(PLANTILLAS_RUTINA.map((p) => p.nombre)).toEqual(['Cuerpo completo', 'Cuerpo completo con mancuernas', 'Torso', 'Pierna A', 'Empuje', 'Tirón', 'Pierna B']);
  });
});

describe('CA-4 almacenamiento', () => {
  const leerClave = async () => JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_RUTINAS));

  test('guardarRutina deja la rutina en el índice 0 con id y marcas', async () => {
    await guardarRutina({ nombre: 'Primera', ejercicios: [ej('A')] });
    const lista = await guardarRutina({ nombre: ' Segunda ', ejercicios: [ej('B', 4, 8)] });
    expect(lista[0]).toMatchObject({ nombre: 'Segunda', ejercicios: [ej('B', 4, 8)] });
    expect(typeof lista[0].id).toBe('string');
    expect(typeof lista[0].creadoEn).toBe('number');
    expect(typeof lista[0].actualizadoEn).toBe('number');
    expect((await leerClave()).map((r) => r.nombre)).toEqual(['Segunda', 'Primera']);
  });

  test('la rutina 21 lanza y no escribe', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_RUTINAS, JSON.stringify(Array.from({ length: MAX_RUTINAS }, (_, i) => rutina(`r${i}`))));
    await expect(guardarRutina({ nombre: 'Otra', ejercicios: [ej('A')] })).rejects.toThrow(
      'Ya tienes 20 rutinas. Borra una para guardar otra.'
    );
    expect(await leerClave()).toHaveLength(20);
  });

  test('un setItem que falla lanza (INC-014)', async () => {
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disco lleno'));
    await expect(guardarRutina({ nombre: 'A', ejercicios: [ej('A')] })).rejects.toThrow('disco lleno');
  });

  test('actualizarRutina conserva id, creadoEn y posición; lanza si no existe', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_RUTINAS, JSON.stringify([rutina('r1', 'Uno'), rutina('r2', 'Dos'), rutina('r3', 'Tres')]));
    const lista = await actualizarRutina('r2', { nombre: 'Dos bis', ejercicios: [ej('Z', 5)] });
    expect(lista.map((r) => r.id)).toEqual(['r1', 'r2', 'r3']);
    expect(lista[1]).toMatchObject({ id: 'r2', nombre: 'Dos bis', creadoEn: 1, ejercicios: [ej('Z', 5)] });
    expect(lista[1].actualizadoEn).not.toBe(1);
    await expect(actualizarRutina('nada', { nombre: 'X' })).rejects.toThrow(MENSAJES_RUTINA.noExiste);
    await expect(actualizarRutina('r1', { nombre: 'tres' })).rejects.toThrow(MENSAJES_RUTINA.nombreRepetido);
  });

  test('eliminar entrega item e índice; restaurar reinserta sin duplicar y lanza con 20', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_RUTINAS, JSON.stringify([rutina('r1'), rutina('r2'), rutina('r3')]));
    let borrado = null;
    const tras = await eliminarRutina('r2', { alBorrar: (d) => (borrado = d) });
    expect(tras.map((r) => r.id)).toEqual(['r1', 'r3']);
    expect(borrado).toEqual({ item: rutina('r2'), indice: 1 });
    const restaurada = await restaurarRutina(borrado.item, borrado.indice);
    expect(restaurada.map((r) => r.id)).toEqual(['r1', 'r2', 'r3']);
    const otraVez = await restaurarRutina(borrado.item, borrado.indice);
    expect(otraVez.map((r) => r.id)).toEqual(['r1', 'r2', 'r3']);

    await AsyncStorage.setItem(STORAGE_KEY_RUTINAS, JSON.stringify(Array.from({ length: 20 }, (_, i) => rutina(`x${i}`))));
    await expect(restaurarRutina(rutina('r2'), 0)).rejects.toThrow('No se pudo recuperar: ya tienes 20 rutinas.');
  });

  test('cargarRutinas filtra las dañadas y da [] con un JSON roto', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_RUTINAS, JSON.stringify([rutina('r1'), { id: 'mal' }, rutina('r3'), rutina('r1', 'Dup')]));
    expect((await cargarRutinas()).map((r) => r.id)).toEqual(['r1', 'r3']);
    await AsyncStorage.setItem(STORAGE_KEY_RUTINAS, '{roto');
    expect(await cargarRutinas()).toEqual([]);
  });
});

describe('CA-5 nombres', () => {
  test('sufijo libre y tope de 40', () => {
    expect(nombreDisponible('Torso', [rutina('a', 'Torso')])).toBe('Torso 2');
    expect(nombreDisponible('Torso', [rutina('a', 'Torso'), rutina('b', 'Torso 2')])).toBe('Torso 3');
    expect(nombreDisponible('Torso', [])).toBe('Torso');
    const base = 'a'.repeat(38) + ' b';
    const r = nombreDisponible(base, [rutina('a', base)]);
    expect(Array.from(r).length).toBeLessThanOrEqual(40);
    expect(r.endsWith(' 2')).toBe(true);
    expect(r).not.toMatch(/\s{2}/);
  });
});

describe('CA-17 y RF-12: rutina en el borrador', () => {
  const rc = { id: 'plantilla-empuje', nombre: 'Empuje', ejercicios: [ej('A'), ej('B')], indice: 1 };
  const base = { idEjercicio: 'x', ejercicio: 'B', grupoMuscular: 'Pecho', implemento: 'Barra', seriesDetalle: [], fecha: '2026-11-29' };

  test('sin rutina no escribe la propiedad `rutina`', async () => {
    await guardarSesionActivaDraft(base);
    const crudo = JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_SESION_ACTIVA_DRAFT));
    expect(crudo).not.toHaveProperty('rutina');
    expect(await cargarSesionActivaDraft()).not.toHaveProperty('rutina');
  });

  test('con rutina la guarda saneada; una incoherente se quita al cargar', async () => {
    await guardarSesionActivaDraft({ ...base, rutina: rc });
    expect((await cargarSesionActivaDraft()).rutina).toEqual(rc);
    await AsyncStorage.setItem(STORAGE_KEY_SESION_ACTIVA_DRAFT, JSON.stringify({ ...base, rutina: { ...rc, indice: 2 } }));
    expect(await cargarSesionActivaDraft()).not.toHaveProperty('rutina');
    expect(sanearRutinaEnCurso({ ...rc, indice: 1.5 })).toBeNull();
    expect(sanearRutinaEnCurso({ ...rc, indice: -1 })).toBeNull();
  });
});

describe('CA-18 estático', () => {
  const ARCHIVOS = [
    'src/utils/rutinas.js',
    'src/services/rutinas.js',
    'src/constants/plantillasRutina.js',
    'src/components/entrenamientos/TarjetaRutina.jsx',
    'src/components/entrenamientos/EditorRutina.jsx',
    'src/components/entrenamientos/ModalRutinas.jsx',
  ];
  test.each(ARCHIVOS)('%s sin accessibilityState, toISOString, new Date(\' ni console.warn', (relativo) => {
    const texto = fs.readFileSync(path.resolve(relativo), 'utf8');
    expect(texto).not.toMatch(/accessibilityState/);
    expect(texto).not.toMatch(/toISOString/);
    expect(texto).not.toMatch(/new Date\('/);
    expect(texto).not.toMatch(/console\.warn/);
  });

  test.each(ARCHIVOS.filter((a) => a.endsWith('.jsx')))('%s: todo lo táctil tiene rol y nombre', (relativo) => {
    const texto = fs.readFileSync(path.resolve(relativo), 'utf8');
    const aperturas = texto.match(/<(TouchableOpacity|Tocable|Pressable|Pulsable)\b[^>]*>/gs) || [];
    aperturas.forEach((a) => {
      expect(a).toMatch(/accessibilityRole=/);
      expect(a).toMatch(/accessibilityLabel=/);
    });
  });
});
