/**
 * Spec 107: lógica pura de la trampa de historial (RF-2, CA-2, B3, M12), orden del día (RF-8, CA-8, I8),
 * media de Estudio (RF-9, CA-9) y `objetivoElegido` en el perfil y el respaldo (RF-5, B2).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CADUCIDAD_IGNORAR_MS, RETARDO_RECONCILIAR_MS, crearTrampaHistorial } from '../src/utils/trampaHistorial';
import { registrosDelDiaEnOrden } from '../src/utils/ordenSesionDia';
import { mediaSemanal, minutosPorSemana, primeraSemanaConDatos } from '../src/utils/estadisticasEstudio';
import { actualizarObjetivoPerfil, cargarPerfilUsuario, guardarPerfilCompletoUsuario } from '../src/services/storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('expo-audio', () => ({ createAudioPlayer: jest.fn(), setAudioModeAsync: jest.fn(async () => {}) }));

describe('CA-2: crearTrampaHistorial', () => {
  let history;
  let oyente;
  let pila;
  let trampa;

  const reconciliar = () => jest.advanceTimersByTime(RETARDO_RECONCILIAR_MS + 1);

  beforeEach(() => {
    jest.useFakeTimers({ now: 1000 });
    pila = [];
    history = {
      pushState: jest.fn(),
      back: jest.fn(() => {
        // `back()` dispara un popstate asíncrono, como en el navegador.
        setTimeout(() => oyente && oyente(), 5);
      }),
    };
    trampa = crearTrampaHistorial({
      obtenerHistory: () => history,
      escucharPopstate: (fn) => {
        oyente = fn;
      },
      esSuperior: (id) => pila[pila.length - 1] === id,
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  /** Un modal falso: registrado mientras está abierto; su `alVolver` es el que se le pase. */
  const abrir = (id, alVolver) => {
    pila = [...pila, id];
    const quitar = trampa.registrar(id, () => alVolver);
    return () => {
      pila = pila.filter((x) => x !== id);
      quitar();
    };
  };

  test('abrir el primer modal hace pushState una vez; uno anidado no hace otro', () => {
    abrir('a', jest.fn());
    reconciliar();
    abrir('b', jest.fn());
    reconciliar();
    expect(history.pushState).toHaveBeenCalledTimes(1);
  });

  test('cerrar por botón el último hace back() una vez y ese popstate se ignora', () => {
    const alVolver = jest.fn();
    const cerrar = abrir('a', alVolver);
    reconciliar();
    cerrar();
    reconciliar();
    expect(history.back).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(10);
    expect(alVolver).not.toHaveBeenCalled();
    reconciliar();
    expect(history.pushState).toHaveBeenCalledTimes(1);
  });

  test('desmontar (quitar sin cerrar antes) también quita la entrada', () => {
    const quitar = trampa.registrar('a', () => jest.fn());
    reconciliar();
    quitar();
    quitar();
    reconciliar();
    expect(history.back).toHaveBeenCalledTimes(1);
  });

  test('anidados: Atrás pregunta, Atrás cierra el diálogo y «Descartar» cierra los dos con un solo back()', () => {
    let cerrarDialogo = null;
    let cerrarEditar = null;
    // «Editar perfil»: su cierre abre el diálogo de descartar.
    const alVolverEditar = jest.fn(() => {
      cerrarDialogo = abrir('dialogo', alVolverDialogo);
    });
    // Diálogo: su Escape/Atrás es «Seguir editando» (se cierra solo él).
    const alVolverDialogo = jest.fn(() => cerrarDialogo());
    cerrarEditar = abrir('editar', alVolverEditar);
    reconciliar();
    expect(history.pushState).toHaveBeenCalledTimes(1);

    // Primer Atrás: el navegador consume la entrada; se pregunta y se vuelve a poner.
    oyente();
    expect(alVolverEditar).toHaveBeenCalledTimes(1);
    reconciliar();
    expect(history.pushState).toHaveBeenCalledTimes(2);

    // Segundo Atrás: el de arriba es el diálogo; se cierra y «Editar perfil» sigue con su entrada.
    oyente();
    expect(alVolverDialogo).toHaveBeenCalledTimes(1);
    expect(alVolverEditar).toHaveBeenCalledTimes(1);
    reconciliar();
    expect(history.pushState).toHaveBeenCalledTimes(3);

    // Otra vez la pregunta y ahora «Descartar»: cierra el diálogo y el modal en el mismo instante.
    oyente();
    reconciliar();
    expect(history.pushState).toHaveBeenCalledTimes(4);
    cerrarDialogo();
    cerrarEditar();
    reconciliar();
    expect(history.back).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(10);
    expect(alVolverEditar).toHaveBeenCalledTimes(2);
    expect(history.pushState).toHaveBeenCalledTimes(4);
  });

  test('Atrás que cierra el modal no hace back() (la entrada ya la consumió el usuario)', () => {
    let cerrar = null;
    const alVolver = jest.fn(() => cerrar());
    cerrar = abrir('a', alVolver);
    reconciliar();
    oyente();
    reconciliar();
    expect(alVolver).toHaveBeenCalledTimes(1);
    expect(history.back).not.toHaveBeenCalled();
    expect(history.pushState).toHaveBeenCalledTimes(1);
  });

  test('un cierre y una apertura en el mismo instante no hacen back() ni pushState de más', () => {
    const cerrarA = abrir('a', jest.fn());
    reconciliar();
    cerrarA();
    abrir('b', jest.fn());
    reconciliar();
    expect(history.back).not.toHaveBeenCalled();
    expect(history.pushState).toHaveBeenCalledTimes(1);
  });

  test('cierre por botón y Atrás antes de reconciliar: sin back() de más y la entrada vuelve al abrir otro', () => {
    const cerrar = abrir('a', jest.fn());
    reconciliar();
    expect(history.pushState).toHaveBeenCalledTimes(1);
    cerrar();
    jest.advanceTimersByTime(20);
    oyente();
    reconciliar();
    expect(history.back).not.toHaveBeenCalled();
    abrir('b', jest.fn());
    reconciliar();
    expect(history.pushState).toHaveBeenCalledTimes(2);
  });

  test('popstate sin modales no hace nada', () => {
    abrir('a', jest.fn())();
    reconciliar();
    expect(() => oyente && oyente()).not.toThrow();
    expect(history.pushState).not.toHaveBeenCalled();
    expect(history.back).not.toHaveBeenCalled();
  });

  test('M12: la marca de ignorar caduca y no se traga un Atrás posterior del usuario', () => {
    // back() sin popstate (p. ej. el navegador no tenía a dónde volver).
    history.back = jest.fn();
    const cerrarA = abrir('a', jest.fn());
    reconciliar();
    cerrarA();
    reconciliar();
    expect(history.back).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(CADUCIDAD_IGNORAR_MS + 10);
    const alVolverB = jest.fn();
    abrir('b', alVolverB);
    reconciliar();
    oyente();
    expect(alVolverB).toHaveBeenCalledTimes(1);
  });

  test('sin history (nativo o sin navegador) no falla', () => {
    const sinHistory = crearTrampaHistorial({ obtenerHistory: () => null, escucharPopstate: jest.fn() });
    const quitar = sinHistory.registrar('a', () => jest.fn());
    reconciliar();
    quitar();
    reconciliar();
    expect(sinHistory.tamano()).toBe(0);
  });
});

describe('CA-8: registrosDelDiaEnOrden', () => {
  const HOY = '2026-11-29';
  test('todos con creadoEn: del primero que se guardó al último (el almacén guarda el nuevo primero)', () => {
    const lista = [
      { id: 'b', fecha: HOY, creadoEn: 200 },
      { id: 'otro', fecha: '2026-11-28', creadoEn: 150 },
      { id: 'a', fecha: HOY, creadoEn: 100 },
    ];
    expect(registrosDelDiaEnOrden(lista, HOY).map((r) => r.id)).toEqual(['a', 'b']);
  });

  test('ninguno con creadoEn: por el orden inverso del almacén', () => {
    const lista = [{ id: 'c', fecha: HOY }, { id: 'b', fecha: HOY }, { id: 'a', fecha: HOY }];
    expect(registrosDelDiaEnOrden(lista, HOY).map((r) => r.id)).toEqual(['a', 'b', 'c']);
  });

  test('mezcla: los viejos sin creadoEn van antes; empate de creadoEn por índice descendente', () => {
    const lista = [
      { id: 'd', fecha: HOY, creadoEn: 300 },
      { id: 'c', fecha: HOY, creadoEn: 300 },
      { id: 'viejo2', fecha: HOY },
      { id: 'b', fecha: HOY, creadoEn: 100 },
      { id: 'viejo1', fecha: HOY },
    ];
    expect(registrosDelDiaEnOrden(lista, HOY).map((r) => r.id)).toEqual(['viejo1', 'viejo2', 'b', 'c', 'd']);
  });

  test('un registro editado conserva creadoEn y no se mueve; no muta la lista', () => {
    const lista = Object.freeze([
      { id: 'b', fecha: HOY, creadoEn: 200 },
      { id: 'a', fecha: HOY, creadoEn: 100, ejercicio: 'Editado' },
    ]);
    expect(registrosDelDiaEnOrden(lista, HOY).map((r) => r.id)).toEqual(['a', 'b']);
    expect(registrosDelDiaEnOrden(null, HOY)).toEqual([]);
  });
});

describe('CA-9: media semanal desde la primera semana con datos', () => {
  const HOY = '2026-11-29'; // domingo; la semana empieza el lunes 23
  const s = (fecha, minutos) => ({ fecha, minutos });

  test('una sola semana de 120 min (la actual) da 120, no 15', () => {
    const sesiones = [s('2026-11-24', 120)];
    const semanas = minutosPorSemana(sesiones, HOY, 8);
    expect(mediaSemanal(semanas)).toBe(15);
    expect(mediaSemanal(semanas, { desde: primeraSemanaConDatos(sesiones, HOY) })).toBe(120);
  });

  test('con un registro de hace 3 semanas divide entre 4', () => {
    const sesiones = [s('2026-11-03', 100), s('2026-11-25', 100)];
    const desde = primeraSemanaConDatos(sesiones, HOY);
    expect(desde).toBe('2026-11-02');
    expect(mediaSemanal(minutosPorSemana(sesiones, HOY, 8), { desde })).toBe(50);
  });

  test('sin registros válidos no hay primera semana', () => {
    expect(primeraSemanaConDatos([s('2026-12-05', 30), s('2026-11-20', 0)], HOY)).toBeNull();
    expect(primeraSemanaConDatos(null, HOY)).toBeNull();
  });
});

describe('RF-5 (B2): objetivoElegido', () => {
  beforeEach(() => AsyncStorage.clear());

  test('elegir el objetivo sin perfil guarda la marca; un perfil sin ella la carga en false', async () => {
    expect((await cargarPerfilUsuario()).objetivoElegido).toBe(false);
    const perfil = await actualizarObjetivoPerfil('Volumen');
    expect(perfil).toMatchObject({ objetivo: 'Volumen', objetivoElegido: true });
    expect(await cargarPerfilUsuario()).toMatchObject({ objetivo: 'Volumen', objetivoElegido: true });
  });

  test('solo `true` cuenta como marca', async () => {
    await AsyncStorage.setItem('@fitness_tracker_perfil_v1', JSON.stringify({ objetivoElegido: 'sí' }));
    expect((await cargarPerfilUsuario()).objetivoElegido).toBe(false);
  });

  test('el alta completa no la borra', async () => {
    await actualizarObjetivoPerfil('Definición');
    await guardarPerfilCompletoUsuario({ nombre: 'Ana', objetivo: 'Definición' });
    expect((await cargarPerfilUsuario()).objetivoElegido).toBe(true);
  });

  test('viaja en el respaldo de ida y vuelta', async () => {
    const respaldo = require('../src/services/respaldo');
    await actualizarObjetivoPerfil('Volumen');
    const { datos } = await respaldo.construirRespaldo();
    await AsyncStorage.clear();
    const validado = respaldo.validarRespaldo({ app: respaldo.APP_RESPALDO, version: respaldo.VERSION_RESPALDO, datos });
    expect(validado.ok).toBe(true);
    await respaldo.restaurarRespaldo(validado);
    expect(await cargarPerfilUsuario()).toMatchObject({ objetivo: 'Volumen', objetivoElegido: true });
  });
});
