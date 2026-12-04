/**
 * Spec 158: Inicio en 4 bloques (ley de Miller).
 * CA-1 (4 bloques en orden), CA-2 (`tarjetaDelDia`: prioridad y estabilidad en el día), CA-3 («Resumen del día»
 * dentro de Siguiente acción), CA-4 (la meta semanal en «Tu constancia», check-in siempre alcanzable, «Otra») y
 * CA-5 (el final de la lista no queda bajo la barra «Registrar»).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import MenuBienvenida from '../src/components/MenuBienvenida';
import { STORAGE_KEY_META_NUTRICION, obtenerFechaLocal } from '../src/services/storage';
import { __reiniciarConstanciaParaTests } from '../src/services/constancia';
import { TOKENS } from '../src/theme/tokens';
import { ALTO_BARRA_REGISTRAR } from '../src/components/inicio/BotonRegistrar';
import { altoBarraPestanas } from '../src/utils/barraPestanas';
import {
  diaSemanaLocal,
  fijarTarjetaDelDia,
  leerTarjetaDelDia,
  ordenTarjetasDelDia,
  siguienteTarjeta,
  tarjetaDelDia,
  tarjetaVisible,
} from '../src/utils/tarjetaDelDia';

const SecureStore = require('expo-secure-store');

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);

const LUNES = '2026-11-30';
const MARTES = '2026-12-01';
const JUEVES = '2026-12-03';
const CLAVE_CHECKIN = '@fitness_tracker_checkin_v1';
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
const TODO = { regreso: true, checkinPendiente: true, semanaPasada: true, consejo: true, descubrimientos: true };

beforeEach(async () => {
  await AsyncStorage.clear();
  SecureStore.__reiniciar();
  __reiniciarConstanciaParaTests();
  await AsyncStorage.setItem(
    STORAGE_KEY_META_NUTRICION,
    JSON.stringify({ modo: 'manual', calorias: 2000, proteinas: 150, carbohidratos: 200, grasas: 60 })
  );
});

const vaciar = async () => {
  await act(async () => {});
  await act(async () => {});
  await act(async () => {});
};

const inicio = (props = {}) => (
  <MenuBienvenida
    fechaHoy={JUEVES}
    entrenamientos={[]}
    resumenAnual={{}}
    perfilUsuario={PERFIL}
    datosCargados
    onIrANutricion={jest.fn()}
    onIrAEstudio={jest.fn()}
    onIrAFitnessTracker={jest.fn()}
    onAbrirConfiguracionIA={jest.fn()}
    {...props}
  />
);

const checkinDe = (fecha) => AsyncStorage.setItem(CLAVE_CHECKIN, JSON.stringify({ [fecha]: { animo: 4, suenoHoras: 7 } }));

describe('CA-2: `tarjetaDelDia` (puro)', () => {
  test('prioridad: regreso > check-in pendiente > semana pasada (lunes y martes) > consejo > descubrimientos', () => {
    expect(tarjetaDelDia({ hoy: LUNES, ...TODO })).toBe('regreso');
    expect(tarjetaDelDia({ hoy: LUNES, ...TODO, regreso: false })).toBe('checkin');
    expect(tarjetaDelDia({ hoy: LUNES, ...TODO, regreso: false, checkinPendiente: false })).toBe('semana');
    expect(tarjetaDelDia({ hoy: MARTES, ...TODO, regreso: false, checkinPendiente: false })).toBe('semana');
    expect(tarjetaDelDia({ hoy: JUEVES, ...TODO, regreso: false, checkinPendiente: false })).toBe('consejo');
    expect(tarjetaDelDia({ hoy: JUEVES, descubrimientos: true, semanaPasada: true })).toBe('descubrimientos');
    expect(tarjetaDelDia({ hoy: JUEVES, semanaPasada: true })).toBe('semana');
    expect(tarjetaDelDia({ hoy: JUEVES })).toBeNull();
    expect(tarjetaDelDia({ hoy: 'x', semanaPasada: true, consejo: true })).toBe('consejo');
  });

  test('de miércoles a domingo la semana pasada queda al final (solo con «Otra»)', () => {
    expect(ordenTarjetasDelDia({ hoy: JUEVES, ...TODO })).toEqual(['regreso', 'checkin', 'consejo', 'descubrimientos', 'semana']);
    expect(ordenTarjetasDelDia({ hoy: LUNES, ...TODO })).toEqual(['regreso', 'checkin', 'semana', 'consejo', 'descubrimientos']);
    expect(diaSemanaLocal(LUNES)).toBe(0);
    expect(diaSemanaLocal('2026-12-06')).toBe(6);
  });

  test('un descarte pasa a la siguiente que se pueda pintar; «Otra» rota y da la vuelta', () => {
    expect(tarjetaVisible('regreso', ['regreso', 'consejo'])).toBe('regreso');
    expect(tarjetaVisible('regreso', ['consejo', 'descubrimientos'])).toBe('consejo');
    expect(tarjetaVisible('descubrimientos', ['semana'])).toBe('semana');
    expect(tarjetaVisible('consejo', [])).toBeNull();
    expect(siguienteTarjeta('consejo', ['consejo', 'descubrimientos', 'semana'])).toBe('descubrimientos');
    expect(siguienteTarjeta('semana', ['consejo', 'descubrimientos', 'semana'])).toBe('consejo');
    expect(siguienteTarjeta('consejo', ['consejo'])).toBeNull();
    expect(siguienteTarjeta('checkin', ['consejo'])).toBe('consejo');
    // Con el orden del día, la sustituta sale de esa prioridad (no del orden fijo).
    expect(tarjetaVisible('regreso', ['checkin', 'consejo', 'semana'], ['semana', 'consejo'])).toBe('semana');
    expect(tarjetaVisible('consejo', ['descubrimientos', 'semana'], ['semana', 'consejo', 'descubrimientos'])).toBe(
      'descubrimientos'
    );
  });

  test('la memoria es por fecha local', () => {
    fijarTarjetaDelDia(JUEVES, 'consejo');
    expect(leerTarjetaDelDia(JUEVES)).toBe('consejo');
    expect(leerTarjetaDelDia(LUNES)).toBeUndefined();
  });
});

describe('CA-1 y CA-3: Inicio en 4 bloques', () => {
  test('anillos, Tu constancia, Siguiente acción (con «Resumen del día») y una sola tarjeta del día', async () => {
    await checkinDe(JUEVES);
    await render(inicio({ resumenAnual: { [LUNES]: { fecha: LUNES, comidasCount: 2, calorias: 1500, entrenamientos: [] } } }));
    await vaciar();
    const textos = JSON.stringify(screen.toJSON());
    const posicion = (t) => textos.indexOf(t);
    // Spec 294 (CA-6): anillos → siguiente acción → «Hoy te falta» → constancia → tarjeta del día.
    expect(screen.getByTestId('anillos-fila')).toBeTruthy();
    expect(screen.getByTestId('hoy-te-falta')).toBeTruthy();
    expect(posicion('anillos-fila')).toBeLessThan(posicion('siguiente-accion'));
    expect(posicion('siguiente-accion')).toBeLessThan(posicion('hoy-te-falta'));
    expect(posicion('hoy-te-falta')).toBeLessThan(posicion('tarjeta-constancia'));
    expect(posicion('tarjeta-constancia')).toBeLessThan(posicion('boton-consejo-ia'));
    // Una sola tarjeta del día (sin clave: el consejo sin clave), sin check-in a la vez ni «Esta semana» suelta.
    expect(screen.getByTestId('boton-consejo-ia')).toBeTruthy();
    expect(screen.queryByTestId('animos')).toBeNull();
    expect(screen.queryByText('Esta semana')).toBeNull();
    expect(screen.queryByTestId('tarjeta-semana-pasada')).toBeNull();
    // CA-3: «Resumen del día» va dentro de la tarjeta de Siguiente acción y abre la hoja.
    const resumen = screen.getByRole('button', { name: 'Resumen del día' });
    expect(posicion('siguiente-accion')).toBeLessThan(posicion('Resumen del día'));
    expect(posicion('Resumen del día')).toBeLessThan(posicion('boton-consejo-ia'));
    await fireEvent.press(resumen);
    await vaciar();
    expect(screen.getByTestId('texto-resumen-dia')).toBeTruthy();
  });

  test('mientras no hay datos, la tarjeta del día reserva su alto (sin texto para el lector)', async () => {
    await render(inicio({ datosCargados: false }));
    await vaciar();
    expect(screen.getByTestId('reserva-tarjeta-del-dia', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByTestId('boton-consejo-ia')).toBeNull();
  });
});

describe('CA-2: estable durante el día', () => {
  test('pedido desde «Hoy te falta», el check-in sale; registrarlo no lo cambia en la visita y la siguiente vuelve a la prioridad', async () => {
    // El check-in se guarda en la fecha real del toque: Inicio va en esa misma fecha.
    const hoy = obtenerFechaLocal();
    const vista = await render(inicio({ fechaHoy: hoy }));
    await vaciar();
    // Spec 301 (CA-1): pendiente ya no sale solo; se pide desde «Hoy te falta».
    expect(screen.queryByTestId('animos')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Falta ánimo: anotar ánimo y sueño' }));
    expect(screen.getByTestId('animos')).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: 'Ánimo: 4 de 5, Bien' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Dormir media hora más' }));
    await vaciar();
    // Sigue en el check-in durante esta visita (sin parpadeo bajo el dedo).
    expect(screen.getByRole('radio', { name: 'Ánimo: 4 de 5, Bien' })).toBeTruthy();
    expect(screen.queryByTestId('boton-consejo-ia')).toBeNull();
    await vista.unmount();

    await render(inicio({ fechaHoy: hoy }));
    await vaciar();
    expect(screen.getByTestId('boton-consejo-ia')).toBeTruthy();
    expect(screen.queryByTestId('animos')).toBeNull();
  });

  test('volver a Inicio no cambia la elección aunque cambien las candidatas', async () => {
    await checkinDe(JUEVES);
    const vista = await render(inicio());
    await vaciar();
    expect(screen.getByTestId('boton-consejo-ia')).toBeTruthy();
    expect(leerTarjetaDelDia(JUEVES)).toBe('consejo');
    await vista.unmount();
    // La semana pasada ahora tiene datos (candidata nueva): la tarjeta sigue siendo la misma.
    await render(inicio({ resumenAnual: { '2026-11-24': { fecha: '2026-11-24', comidasCount: 3, calorias: 1900, entrenamientos: [] } } }));
    await vaciar();
    expect(screen.getByTestId('boton-consejo-ia')).toBeTruthy();
    expect(screen.queryByTestId('tarjeta-semana-pasada')).toBeNull();
  });
});

describe('CA-4: nada se pierde', () => {
  test('la meta semanal vive en «Tu constancia» con «Cambiar meta»', async () => {
    await render(inicio({ resumenAnual: { [LUNES]: { fecha: LUNES, comidasCount: 2, calorias: 1500, entrenamientos: [] } } }));
    await vaciar();
    const bloque = screen.getByTestId('meta-semanal-constancia');
    expect(within(bloque).getByText(/esta semana$/)).toBeTruthy();
    const boton = within(bloque).getByRole('button', { name: 'Cambiar meta semanal' });
    await fireEvent.press(boton);
    expect(within(bloque).getAllByRole('radio')).toHaveLength(7);
    // El botón no queda anidado dentro de la zona que abre el mapa de calor.
    expect(within(screen.getByTestId('tarjeta-constancia')).queryByTestId('meta-semanal-constancia')).toBeNull();
  });

  test('el check-in es alcanzable desde el anillo aunque la tarjeta del día sea otra', async () => {
    await checkinDe(JUEVES);
    await render(inicio());
    await vaciar();
    expect(screen.getByTestId('boton-consejo-ia')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Ánimo: 4 de 5, Bien. Registrar ánimo y sueño' }));
    await vaciar();
    expect(screen.getByRole('radio', { name: 'Ánimo: 4 de 5, Bien' })).toBeTruthy();
  });

  test('con el check-in pedido desde el anillo, «Otra» vuelve a la tarjeta elegida del día', async () => {
    await checkinDe(JUEVES);
    await render(inicio());
    await vaciar();
    await fireEvent.press(screen.getByRole('button', { name: 'Ánimo: 4 de 5, Bien. Registrar ánimo y sueño' }));
    await vaciar();
    expect(screen.queryByTestId('boton-consejo-ia')).toBeNull();
    // Spec 206 (CA-1): el botón dice qué cambia.
    expect(screen.getByText('Ver otro consejo')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Ver otro consejo del día' }));
    await vaciar();
    expect(screen.getByTestId('boton-consejo-ia')).toBeTruthy();
    expect(leerTarjetaDelDia(JUEVES)).toBe('consejo');
  });

  test('«Otra» pasa a la siguiente candidata y la recuerda en la sesión', async () => {
    await checkinDe(JUEVES);
    const resumenAnual = { '2026-11-24': { fecha: '2026-11-24', comidasCount: 3, calorias: 1900, entrenamientos: [] } };
    const vista = await render(inicio({ resumenAnual }));
    await vaciar();
    expect(screen.getByTestId('boton-consejo-ia')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Ver otro consejo del día' }));
    await vaciar();
    expect(screen.getByTestId('tarjeta-semana-pasada')).toBeTruthy();
    expect(screen.queryByTestId('boton-consejo-ia')).toBeNull();
    await vista.unmount();
    await render(inicio({ resumenAnual }));
    await vaciar();
    expect(screen.getByTestId('tarjeta-semana-pasada')).toBeTruthy();
  });
});

describe('CA-5: el final no queda bajo la barra «Registrar»', () => {
  // Alto real de la barra: botón grande (crece si la letra no cabe) + padding vertical + borde de 1 px.
  const altoBarra = (escala) =>
    Math.max(TOKENS.touchTarget.ctaHeight, Math.ceil(TOKENS.typography.headline.lineHeight * escala)) +
    TOKENS.spacing.md * 2 +
    TOKENS.borders.width;

  test.each([
    ['360, letra normal', 1],
    ['390, letra normal', 1],
    ['360, «Más grande»', TOKENS.escalaTexto.max],
    ['390, «Más grande»', TOKENS.escalaTexto.max],
  ])('%s', async (_caso, escala) => {
    await render(inicio({ onRegistrar: jest.fn() }));
    await vaciar();
    const contenido = StyleSheet.flatten(screen.getByTestId('scroll-inicio').props.contentContainerStyle);
    // Insets simulados: abajo 34 (setupComponentes). El hueco no depende del ancho.
    expect(contenido.paddingBottom).toBeGreaterThanOrEqual(altoBarraPestanas(34) + altoBarra(escala));
    expect(ALTO_BARRA_REGISTRAR).toBeGreaterThanOrEqual(altoBarra(escala) - TOKENS.borders.width);
  });
});
