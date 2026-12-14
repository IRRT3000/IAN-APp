/** Spec 314: pulido de la ronda 4 de testers. */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { StyleSheet } from 'react-native';
import { act, render, screen, within } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ConfirmacionGuardado from '../src/components/base/ConfirmacionGuardado';
import EstadisticasEstudioCard from '../src/components/EstadisticasEstudioCard';
import NutricionView from '../src/components/NutricionView';
import ModalComidaManual from '../src/components/ModalComidaManual';
import { obtenerFechaLocal } from '../src/services/storage';
import { mostrarConfirmacion } from '../src/utils/confirmacionGuardado';
import { altoBarraPestanas } from '../src/utils/barraPestanas';
import { construirContextoSesion, construirPromptAnalisisSesion } from '../src/utils/analisisSesion';
import { TOKENS } from '../src/theme/tokens';

jest.mock('../src/utils/alertUtils', () => ({ mostrarAlerta: jest.fn() }));

const leer = (relativo) => fs.readFileSync(path.resolve(relativo), 'utf8');
const plano = (estilo) => StyleSheet.flatten(typeof estilo === 'function' ? estilo({ pressed: false }) : estilo) || {};

const PERFIL = {
  nombre: 'Ian',
  sexo: 'Hombre',
  fechaNacimiento: '1996-05-10',
  alturaCm: 178,
  pesoKgBase: 80,
  fechaInicioEntreno: '2024-02-01',
  objetivo: 'Recomposición',
  onboardingCompletado: true,
};

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('CA-1: el aviso de guardado se pinta sobre la barra de pestañas', () => {
  const montar = async (insets) => {
    const vista = await render(<ConfirmacionGuardado insetsBottom={insets} />);
    await act(async () => {
      mostrarConfirmacion('Peso guardado');
    });
    return plano(vista.toJSON().props.style);
  };

  test('con inset 24: bottom = inset y alto = área útil de la barra, centrado', async () => {
    const estilo = await montar(24);
    expect(estilo.bottom).toBe(24);
    expect(estilo.height).toBe(altoBarraPestanas(24) - 24);
    expect(estilo.height).toBe(62);
    expect(estilo.justifyContent).toBe('center');
    expect(estilo.top).toBeUndefined();
  });

  test('con inset 0: bottom mínimo de la maqueta', async () => {
    const estilo = await montar(0);
    const minimo = TOKENS.maqueta.pestanas.rellenoInferior;
    expect(estilo.bottom).toBe(minimo);
    expect(estilo.height).toBe(altoBarraPestanas(0) - minimo);
  });

  test('sigue sin bloquear los toques', async () => {
    const vista = await render(<ConfirmacionGuardado insetsBottom={0} />);
    await act(async () => {
      mostrarConfirmacion('Comida guardada');
    });
    expect(vista.toJSON().props.pointerEvents).toBe('none');
  });
});

describe('CA-2: anillo de foco web de dos tonos', () => {
  test('outline oscuro, offset y box-shadow claro', () => {
    const html = leer('public/index.html');
    expect(html).toMatch(/outline:\s*2px solid #1A1917;\s*outline-offset:\s*2px;\s*box-shadow:\s*0 0 0 2px #EDEBE6;/);
  });
});

describe('CA-3: sin «Media semanal» con una sola semana de datos', () => {
  const montar = (sesiones) =>
    render(
      <EstadisticasEstudioCard
        sesiones={sesiones}
        obtenerMateriaPorId={(id) => ({ id, nombre: 'Matemáticas' })}
        fechaHoy="2026-11-28"
      />
    );

  test('una semana: solo la cifra de la semana', async () => {
    await montar([{ id: 's1', fecha: '2026-11-27', minutos: 45, materiaId: 'm1' }]);
    expect(screen.getByText('Esta semana')).toBeTruthy();
    expect(screen.queryByText('Media semanal')).toBeNull();
  });

  test('dos semanas: las dos cifras', async () => {
    await montar([
      { id: 's0', fecha: '2026-11-18', minutos: 30, materiaId: 'm1' },
      { id: 's1', fecha: '2026-11-27', minutos: 90, materiaId: 'm1' },
    ]);
    expect(screen.getByText('Esta semana')).toBeTruthy();
    expect(screen.getByText('Media semanal')).toBeTruthy();
  });
});

describe('CA-4: «Editar meta» en Nutrición', () => {
  test('texto con icono, 44 de alto y la misma etiqueta accesible', async () => {
    const vista = await render(<NutricionView comidasExternas={[]} perfilUsuario={PERFIL} />);
    await act(async () => {});
    expect(screen.getByText('Editar meta')).toBeTruthy();
    const boton = screen.getByRole('button', { name: 'Editar meta diaria' });
    const estilo = plano(boton.props.style);
    expect(estilo.minHeight).toBe(TOKENS.touchTarget.minSize);
    expect(estilo.justifyContent).toBe('center');
    const comidas = [{ id: 'c1', fecha: obtenerFechaLocal(), tipo: 'Comida', nombre: 'Pollo', calorias: 400 }];
    await vista.rerender(<NutricionView comidasExternas={comidas} perfilUsuario={PERFIL} />);
    const tarjeta = screen.getByTestId('nutricion-tarjeta-calorias');
    const meta = within(tarjeta).getByRole('button', { name: 'Editar meta diaria' });
    expect(plano(meta.props.style).minHeight).toBe(TOKENS.touchTarget.minSize);
    expect(plano(meta.props.style).justifyContent).toBe('center');
    expect(plano(within(meta).getByText('Meta').props.style).color).toBe(TOKENS.colors.maqueta.areas.nutricion.acento);
    const codigo = leer('src/components/NutricionView.jsx');
    expect(codigo).toMatch(/sinComidasDia \? <Feather name="edit-2" size=\{TOKENS\.fontSize\.md\} color=\{C\.textPrimary\}/);
    expect(codigo).toMatch(/!sinComidasDia \? <Feather name="chevron-right" size=\{TOKENS\.fontSize\.lg\} color=\{acento\}/);
  });
});

describe('CA-5: los macros vacíos no van en negrita', () => {
  test('vacío con fontWeight 400; con valor, como antes', async () => {
    await render(<ModalComidaManual visible tipoInicial="Comida" onCerrar={jest.fn()} onGuardar={jest.fn()} />);
    const campo = screen.getByLabelText('Calorías en kilocalorías');
    expect(campo.props.value).toBe('');
    expect(plano(campo.props.style).fontWeight).toBe('400');
    expect(leer('src/components/ModalComidaManual.jsx')).toMatch(
      /style=\{\[styles\.inputMacro, valores\[campo\.clave\] === '' && propios\.inputMacroVacio\]\}/
    );
  });
});

describe('CA-6: ir al check-in deja ver el título bajo la cabecera compacta', () => {
  test('irACheckin resta barHeight y spacing.md', () => {
    expect(leer('src/components/MenuBienvenida.jsx')).toMatch(
      /yCheckinRef\.current - TOKENS\.touchTarget\.barHeight - TOKENS\.spacing\.md/
    );
  });
});

describe('CA-7: reglas 9 y 11 del análisis de sesión', () => {
  test('el prompt lleva el texto nuevo', () => {
    const registro = {
      id: 'h',
      ejercicio: 'Press banca',
      fecha: '2026-12-04',
      creadoEn: 1,
      grupoMuscular: 'Pecho',
      series: 1,
      repeticiones: 8,
      pesoMaximo: 60,
      seriesDetalle: [{ serie: 1, peso: 60, repeticiones: 8 }],
    };
    const prompt = construirPromptAnalisisSesion(construirContextoSesion([registro], [registro], '2026-12-04'));
    expect(prompt).toContain('9. Si citas el peso de una serie, cítalo tal como está en los datos;');
    expect(prompt).toContain('(por ejemplo, «llegaste a 16 repeticiones de fondos»)');
    expect(prompt).not.toContain('hiciste 16, 16 y 15 repeticiones');
  });
});

describe('CA-8: la etiqueta de «Convertir» contiene su texto visible', () => {
  test('empieza por «Convertir»', () => {
    const codigo = leer('src/components/LiveModeModal.jsx');
    expect(codigo).toContain('accessibilityLabel="Convertir: abrir la calculadora de peso"');
    expect(codigo).not.toContain('Abrir calculadora de conversión de peso');
  });
});

describe('CA-10: la pista «Desliza para ver más» no va bajo la franja «Sumaste…»', () => {
  test('solo se pinta sin franja', () => {
    expect(leer('src/components/inicio/HojaRegistro.jsx')).toMatch(/\{quedaMas && !sumado \? \(\s*<View style=\{styles\.pistaMas\} testID="pista-desliza">/);
  });
});
