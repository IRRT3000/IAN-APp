import '../test-utils/setupComponentes';
import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import EntrenamientosView from '../src/components/EntrenamientosView';
import SelectorSemanal from '../src/components/SelectorSemanal';
import { aplicarTema, TOKENS } from '../src/theme/tokens';
import { obtenerFechaLocal } from '../src/services/storage';
import { diaMasRecienteDeSemana, diasDeVentana } from '../src/utils/semanasNavegables';
import { etiquetaDiaSelector } from '../src/utils/etiquetasFecha';
import { __reiniciarPantallaParaTests, fijarTamanoTexto } from '../src/utils/estadoPantalla';

jest.mock('../src/components/MiniaturaEjercicio', () => () => null);

const HOY = obtenerFechaLocal();
const ANTERIOR = diaMasRecienteDeSemana(HOY, 1);
const FUERZA = {
  id: 'fuerza',
  fecha: HOY,
  ejercicio: 'Press banca',
  series: 2,
  seriesDetalle: [{ peso: 50, repeticiones: 10 }, { peso: 40, repeticiones: 7 }],
};
const REGISTRO_ANTERIOR = { ...FUERZA, id: 'anterior', fecha: ANTERIOR, ejercicio: 'Sentadilla' };
const MEDIDAS = TOKENS.maqueta;

const estilo = ({ props: { style } }) => StyleSheet.flatten(
  typeof style === 'function' ? style({ pressed: false }) : style,
);
const boton = (name) => screen.getByRole('button', { name });
const radioHoy = () => screen.getByRole('radio', { name: /, hoy(?:,|$)/ });

beforeEach(async () => {
  await AsyncStorage.clear();
  __reiniciarPantallaParaTests();
});

test.each(['oscuro', 'claro'])('CA-1 y CA-2: tarjeta, cabecera y acciones en tema %s', async (tema) => {
  aplicarTema(tema);
  const { tarjeta, tinta, tintaSobreAcento, botonSecundario, areas } = TOKENS.colors.maqueta;
  const acento = areas.entrenos.acento;
  const ajustes = jest.fn();
  await render(<EntrenamientosView entrenamientos={[FUERZA]} onAbrirAjustes={ajustes} />);

  const titulo = screen.getByRole('header', { name: 'Entrenos' });
  expect(estilo(titulo)).toMatchObject({ color: tinta, fontSize: MEDIDAS.tipografia.titulo });
  await fireEvent.press(boton('Abrir configuración'));
  expect(ajustes).toHaveBeenCalledTimes(1);

  const resumen = screen.getByTestId('resumen-entrenos');
  expect(estilo(resumen)).toMatchObject({
    backgroundColor: tarjeta,
    borderRadius: MEDIDAS.tarjeta.radio,
    padding: MEDIDAS.tarjeta.relleno,
  });
  expect(estilo(resumen).borderWidth).toBeUndefined();
  expect(estilo(within(resumen).getByText('Ejercicios')).color).toBe(TOKENS.colors.maqueta.tintaSecundaria);
  expect(within(resumen).getByLabelText('Ejercicios: 1')).toBeTruthy();
  expect(within(resumen).getByLabelText('Series: 2')).toBeTruthy();
  expect(within(resumen).getByLabelText('Kilos movidos: 780 kg')).toBeTruthy();
  const heroe = within(resumen).getByTestId('hero-entrenos');
  expect(estilo(within(heroe).getByText('1'))).toMatchObject({ color: acento, fontSize: MEDIDAS.tipografia.cifra });

  expect(radioHoy()).toBeChecked();
  expect(estilo(radioHoy())).toMatchObject({ backgroundColor: acento, borderRadius: MEDIDAS.semana.radio });
  for (const name of ['Rutinas: abrir la lista', 'Cardio: registrar', 'Buscar en catálogo de ejercicios']) {
    const atajo = boton(name);
    expect(estilo(atajo)).toMatchObject({
      backgroundColor: botonSecundario,
      minHeight: MEDIDAS.botones.altoSecundario,
      minWidth: TOKENS.touchTarget.minSize,
      borderRadius: MEDIDAS.botones.radio,
    });
  }
  const primaria = boton('Empezar ejercicio');
  expect(estilo(primaria)).toMatchObject({ backgroundColor: acento, minHeight: MEDIDAS.botones.altoPrimario });
  expect(estilo(within(primaria).getByText('Empezar ejercicio')).color).toBe(tintaSobreAcento);
});

test('CA-1: navegar a una semana anterior enseña sus datos y acciones de registro', async () => {
  await render(<EntrenamientosView entrenamientos={[FUERZA, REGISTRO_ANTERIOR]} />);
  expect(screen.getByText('Press banca')).toBeTruthy();
  await fireEvent.press(boton('Semana anterior'));
  expect(screen.getByText('Sentadilla')).toBeTruthy();
  expect(screen.queryByText('Press banca')).toBeNull();
  expect(screen.getByRole('radio', { name: etiquetaDiaSelector({ fecha: ANTERIOR, tieneActividad: true }) })).toBeChecked();
  expect(boton(/^Añadir ejercicio al /)).toBeTruthy();
  await fireEvent.press(boton('Semana siguiente'));
  expect(screen.getByText('Press banca')).toBeTruthy();
});

test('CA-3: el selector usa 44 pt y envuelve los siete días en 320 px', async () => {
  fijarTamanoTexto('muy_grande');
  const elegir = jest.fn();
  await render(<SelectorSemanal areaMaqueta="entrenos" navegable fechaSeleccionada={ANTERIOR} onSeleccionarFecha={elegir} />);
  const ancho = 320 - MEDIDAS.pantalla.margenHorizontal * 2;
  await fireEvent(screen.getByTestId('tira-dias'), 'layout', { nativeEvent: { layout: { width: ancho } } });

  const radios = screen.getAllByRole('radio');
  expect(radios).toHaveLength(7);
  expect(estilo(screen.getByTestId('tira-dias')).flexWrap).toBe('wrap');
  for (const radio of radios) {
    expect(estilo(radio).minHeight).toBeGreaterThanOrEqual(TOKENS.touchTarget.minSize);
    expect(estilo(radio.parent).minWidth).toBeGreaterThanOrEqual(TOKENS.touchTarget.minSize);
    expect(estilo(radio.parent).flexBasis).toBe((ancho - 3 * MEDIDAS.semana.separacion) / 4);
  }
  await fireEvent.press(radios[0]);
  expect(elegir).toHaveBeenCalledWith(diasDeVentana(HOY, 1)[0]);
  expect(estilo(boton('Semana anterior'))).toMatchObject({ minHeight: 44, minWidth: 44 });
});

test('CA-3: con texto grande los tres atajos pasan a filas y mantienen su área de toque', async () => {
  fijarTamanoTexto('muy_grande');
  await render(<EntrenamientosView entrenamientos={[FUERZA]} />);
  for (const nombre of ['Rutinas: abrir la lista', 'Cardio: registrar', 'Buscar en catálogo de ejercicios']) {
    const accion = boton(nombre);
    expect(estilo(accion.parent)).toMatchObject({ flexBasis: '100%' });
    expect(estilo(accion).minHeight).toBeGreaterThanOrEqual(TOKENS.touchTarget.minSize);
  }
});

test('CA-3: Espacio elige un día en la web sin desplazar la página ni repetir el cambio', async () => {
  const plataforma = jest.replaceProperty(Platform, 'OS', 'web');
  try {
    const elegir = jest.fn();
    await render(<SelectorSemanal areaMaqueta="entrenos" navegable fechaSeleccionada={ANTERIOR} onSeleccionarFecha={elegir} />);
    const lunes = screen.getAllByRole('radio')[0];
    const preventDefault = jest.fn();
    await fireEvent(lunes, 'keyDown', { key: ' ', preventDefault });
    await fireEvent(lunes, 'keyDown', { key: ' ', preventDefault, repeat: true });
    expect(preventDefault).toHaveBeenCalledTimes(2);
    expect(elegir).toHaveBeenCalledTimes(1);
    expect(elegir).toHaveBeenCalledWith(diasDeVentana(HOY, 1)[0]);
    await screen.unmount();
  } finally {
    plataforma.restore();
  }
});
