/**
 * Spec 297: entreno en vivo sin cajas («Tabla limpia»). CA-1 a CA-8.
 * Render de `LiveModeModal` (como spec200CasillaSerie) y lectura estática de los bloques de `StyleSheet`
 * (como spec292EntrenosSinCajas).
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import LiveModeModal from '../src/components/LiveModeModal';
import TarjetaUltimaSesion from '../src/components/entrenamientos/TarjetaUltimaSesion';
import AvisoSugerencia from '../src/components/entrenamientos/AvisoSugerencia';
import { TOKENS } from '../src/theme/tokens';

jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/services/storage', () => ({
  ...jest.requireActual('../src/services/storage'),
  guardarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  eliminarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  cargarNotasEjercicio: jest.fn(() => Promise.resolve({})),
}));

const C = TOKENS.colors;
const BANCA = { id: 'e1', nombre: 'Press de banca', grupoMuscular: 'Pecho', implemento: 'Mancuerna' };
const plano = (estilo) => StyleSheet.flatten(typeof estilo === 'function' ? estilo({ pressed: false }) : estilo) || {};
const leer = (relativo) => fs.readFileSync(path.resolve(relativo), 'utf8').replace(/\r\n/g, '\n');
const bloqueEstilo = (codigo, nombre) => {
  const una = codigo.match(new RegExp(`\\n  ${nombre}: \\{([^\\n]*)\\},\\n`));
  if (una) return una[1];
  const m = codigo.match(new RegExp(`\\n  ${nombre}: \\{\\n([\\s\\S]*?)\\n  \\},\\n`));
  return m ? m[1] : null;
};
const LIVE = leer('src/components/LiveModeModal.jsx');
const ULTIMA = leer('src/components/entrenamientos/TarjetaUltimaSesion.jsx');
const AVISO = leer('src/components/entrenamientos/AvisoSugerencia.jsx');
const SIN_CAJA = /backgroundColor|borderRadius|\bborderWidth|\bborderColor/;

beforeEach(() => AsyncStorage.clear());

const montar = async () => {
  await render(<LiveModeModal visible ejercicioActivo={BANCA} onTerminarEjercicio={jest.fn()} onDescartarEjercicio={jest.fn()} />);
  await screen.findByLabelText('Peso en kilogramos, serie 1');
  await act(async () => {});
};

describe('Spec 297: estilos sin caja', () => {
  it('CA-1: «En curso» sin píldora; el punto sigue', () => {
    expect(bloqueEstilo(LIVE, 'badgeLiveMode')).not.toMatch(SIN_CAJA);
    expect(bloqueEstilo(LIVE, 'textoBadgeLiveMode')).toMatch(/C?\.?textSecondary/);
    expect(bloqueEstilo(LIVE, 'puntoLiveAnimado')).not.toBeNull();
  });

  it('CA-2: el ejercicio sin tarjeta y sin insignias en caja', () => {
    expect(bloqueEstilo(LIVE, 'tarjetaEjercicioActivo')).not.toMatch(SIN_CAJA);
    // Las insignias se borraron: no queda estilo ni uso con caja.
    expect(bloqueEstilo(LIVE, 'badgeGrupo')).toBeNull();
    expect(bloqueEstilo(LIVE, 'badgeImplemento')).toBeNull();
    expect(LIVE).not.toMatch(/styles\.badge(Grupo|Implemento)/);
    expect(bloqueEstilo(LIVE, 'subtituloEjercicio')).not.toMatch(SIN_CAJA);
  });

  it('CA-3: tabla y filas sin caja; fila con línea fina abajo', () => {
    expect(bloqueEstilo(LIVE, 'tablaSeries')).not.toMatch(SIN_CAJA);
    expect(bloqueEstilo(LIVE, 'filaSerieHecha')).toBeNull();
    const fila = bloqueEstilo(LIVE, 'filaSerie');
    expect(fila).toMatch(/borderBottomWidth: StyleSheet\.hairlineWidth/);
    expect(fila).not.toMatch(SIN_CAJA);
    expect(bloqueEstilo(LIVE, 'circuloSerieHecha')).toMatch(/accent/);
  });

  it('CA-4: campos con raya inferior; foco en accent, error en danger sin fondo', () => {
    const input = bloqueEstilo(LIVE, 'inputSerie');
    expect(input).not.toMatch(SIN_CAJA);
    expect(input).toMatch(/borderBottomWidth: TOKENS\.borders\.widthFocus/);
    expect(input).toMatch(/borderBottomColor: TOKENS\.colors\.borderControl/);
    expect(input).toMatch(/minHeight: 52/);
    expect(bloqueEstilo(LIVE, 'inputSerieFoco')).toMatch(/borderBottomColor: TOKENS\.colors\.accent/);
    const invalido = bloqueEstilo(LIVE, 'inputSerieInvalido');
    expect(invalido).toMatch(/borderBottomColor: TOKENS\.colors\.danger/);
    expect(invalido).not.toMatch(SIN_CAJA);
  });

  it('CA-5: «La última vez» y el aviso con raya izquierda; botones sin fondo ni borde', () => {
    for (const bloque of [bloqueEstilo(ULTIMA, 'tarjeta'), bloqueEstilo(AVISO, 'caja')]) {
      expect(bloque).not.toMatch(SIN_CAJA);
      expect(bloque).toMatch(/borderLeftWidth: TOKENS\.borders\.widthFocus/);
    }
    const boton = bloqueEstilo(ULTIMA, 'boton');
    expect(boton).not.toMatch(SIN_CAJA);
    expect(boton).toMatch(/minHeight: TOKENS\.touchTarget\.minSize/);
    expect(bloqueEstilo(ULTIMA, 'botonSecundario')).toBeNull();
    expect(ULTIMA).not.toMatch(/textInverse/);
  });

  it('CA-6: descanso como pestañas de texto', () => {
    const opcion = bloqueEstilo(LIVE, 'opcionDescanso');
    expect(opcion).not.toMatch(SIN_CAJA);
    expect(opcion).toMatch(/minHeight: TOKENS\.touchTarget\.minSize/);
    const activa = bloqueEstilo(LIVE, 'opcionDescansoActiva');
    expect(activa).not.toMatch(SIN_CAJA);
    expect(activa).toMatch(/borderBottomColor: TOKENS\.colors\.accent/);
    expect(bloqueEstilo(LIVE, 'textoOpcionDescansoActiva')).toMatch(/textPrimary/);
  });

  it('CA-7: «Agregar serie» sin fondo ni borde, 48 de alto y sin height', () => {
    const b = bloqueEstilo(LIVE, 'botonSecundarioAgregar');
    expect(b).not.toMatch(SIN_CAJA);
    expect(b).toMatch(/minHeight: 48/);
    expect(b).not.toMatch(/\bheight:/);
  });

  it('CA-8: sin hex ni rgba en los estilos tocados', () => {
    const nombres = [
      [LIVE, ['badgeLiveMode', 'tarjetaEjercicioActivo', 'subtituloEjercicio', 'tablaSeries', 'filaSerie', 'inputSerie', 'inputSerieFoco', 'inputSerieInvalido', 'opcionDescanso', 'opcionDescansoActiva', 'botonSecundarioAgregar']],
      [ULTIMA, ['tarjeta', 'boton', 'textoBoton']],
      [AVISO, ['caja']],
    ];
    for (const [codigo, lista] of nombres) {
      for (const n of lista) expect(bloqueEstilo(codigo, n)).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba\(/);
    }
  });
});

describe('Spec 297: render', () => {
  it('CA-2: grupo e implemento en un solo texto', async () => {
    await montar();
    expect(screen.getByText('Pecho · Mancuerna')).toBeTruthy();
  });

  it('CA-4: el campo con foco lleva la raya en accent', async () => {
    await montar();
    const peso = screen.getByLabelText('Peso en kilogramos, serie 1');
    expect(plano(peso.props.style).borderBottomColor).toBe(C.borderControl);
    await fireEvent(peso, 'focus');
    expect(plano(screen.getByLabelText('Peso en kilogramos, serie 1').props.style).borderBottomColor).toBe(C.accent);
    expect(plano(screen.getByLabelText('Repeticiones, serie 1').props.style).borderBottomColor).toBe(C.borderControl);
    await fireEvent(screen.getByLabelText('Peso en kilogramos, serie 1'), 'blur');
    expect(plano(screen.getByLabelText('Peso en kilogramos, serie 1').props.style).borderBottomColor).toBe(C.borderControl);
  });

  it('CA-3 y CA-6: casilla y radios conservan roles y nombres', async () => {
    await montar();
    expect(screen.getByRole('checkbox', { name: 'Serie 1 hecha' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: 'Sin descanso' }));
    expect(screen.getByRole('radio', { name: 'Sin descanso' })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Agregar serie' })).toBeTruthy();
  });

  it('CA-5: «Repetir» y «Usar objetivo» conservan nombre y acción', async () => {
    const onRepetir = jest.fn();
    const onUsarObjetivo = jest.fn();
    const objetivo = { series: [{ peso: 60, repeticiones: 8 }], explicacion: 'Sube una rep.' };
    await render(
      <TarjetaUltimaSesion
        ultimaSesion={{ fecha: '2020-01-02', series: [{ peso: 60, repeticiones: 7 }] }}
        objetivo={objetivo}
        onUsarObjetivo={onUsarObjetivo}
        onRepetir={onRepetir}
      />
    );
    await fireEvent.press(screen.getByRole('button', { name: /^Repetir/ }));
    await fireEvent.press(screen.getByRole('button', { name: /^Usar el objetivo de hoy/ }));
    expect(onRepetir).toHaveBeenCalled();
    expect(onUsarObjetivo).toHaveBeenCalled();
  });

  it('CA-5: el aviso de sugerencia sigue mostrando su texto', async () => {
    await render(<AvisoSugerencia texto="Sugerencia de prueba" />);
    expect(screen.getByText('Sugerencia de prueba')).toBeTruthy();
  });
});
