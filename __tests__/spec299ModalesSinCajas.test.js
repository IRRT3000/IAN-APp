/**
 * Spec 299: modales sin cajas dentro. Parte A (Estudio y Entrenos) y Parte B (Nutrición, calendario y catálogo), CA-1 a CA-4.
 * Lectura estática de los bloques de `StyleSheet` (extractor de spec297EnVivoSinCajas) y renders mínimos.
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen } from '@testing-library/react-native';
import DetalleSesionEstudioModal from '../src/components/DetalleSesionEstudioModal';
import GestionMateriasModal from '../src/components/GestionMateriasModal';
import CalculadoraPesoModal from '../src/components/CalculadoraPesoModal';
import ModalMetaNutricion from '../src/components/ModalMetaNutricion';
import { TOKENS } from '../src/theme/tokens';

const C = TOKENS.colors;
const leer = (relativo) => fs.readFileSync(path.resolve('src/components', relativo), 'utf8').replace(/\r\n/g, '\n');
const bloqueEstilo = (codigo, nombre) => {
  const una = codigo.match(new RegExp(`\\n  ${nombre}: \\{([^\\n]*)\\},\\n`));
  if (una) return una[1];
  const m = codigo.match(new RegExp(`\\n  ${nombre}: \\{\\n([\\s\\S]*?)\\n  \\},\\n`));
  return m ? m[1] : null;
};
const plano = (estilo) => StyleSheet.flatten(estilo) || {};

const SESION = leer('SesionEstudioModal.jsx');
const DETALLE = leer('DetalleSesionEstudioModal.jsx');
const MATERIAS = leer('GestionMateriasModal.jsx');
const CALCULADORA = leer('CalculadoraPesoModal.jsx');
const PROGRESO = leer('entrenamientos/ModalProgresoEjercicio.jsx');
const HOJA_SESION = leer('entrenamientos/HojaSesionEjercicio.jsx');
const COMO_SE_HACE = leer('entrenamientos/HojaComoSeHace.jsx');
const ANALISIS = leer('ModalAnalisisComida.jsx');
const FORMULARIO = leer('nutricion/estilosFormulario.js');
const COMIDA_MANUAL = leer('ModalComidaManual.jsx');
const META_NUTRICION = leer('ModalMetaNutricion.jsx');
const RESUMEN_DIA = leer('heatmap/DaySummaryModal.jsx');
const CATALOGO = leer('CatalogoEjerciciosModal.jsx');

// Fondo de superficie, radio o borde completo: lo que hace caja.
const SIN_CAJA = /backgroundColor|borderRadius|\bborderWidth|\bborderColor/;

// [archivo, estilo] de la Parte A que quedan sin caja (null = el estilo se borró con su insignia).
const SIN_CAJA_PARTE_A = [
  [SESION, 'panelNuevaMateriaEnLinea'],
  [SESION, 'contenedorPastillasComprension'],
  [SESION, 'contenedorInputMinutosManual'],
  [SESION, 'contenedorMinutosConError'],
  [DETALLE, 'badgeCategoriaHero'],
  [DETALLE, 'badgeFechaHero'],
  [DETALLE, 'tarjetaMetrica'],
  [DETALLE, 'tarjetaSeccion'],
  [MATERIAS, 'cajaFormulario'],
  [MATERIAS, 'cajaVacia'],
  [MATERIAS, 'tarjetaMateria'],
  [CALCULADORA, 'contenedorPastilla'],
  [CALCULADORA, 'tarjetaInput'],
  [PROGRESO, 'ficha'],
  [HOJA_SESION, 'cifra'],
  [COMO_SE_HACE, 'seguridad'],
];

// Parte B. `contenedorFoto` (solo radio de la imagen) y `miniTarjetaReciente` (chip, control) se prueban aparte.
const SIN_CAJA_PARTE_B = [
  [ANALISIS, 'cajaMacro'],
  [ANALISIS, 'bloqueDetallesIA'],
  [ANALISIS, 'bloqueError'],
  [ANALISIS, 'fotoMiniatura', /backgroundColor|\bborderWidth|\bborderColor/],
  [FORMULARIO, 'cajaMacro'],
  [FORMULARIO, 'bloqueError'],
  [RESUMEN_DIA, 'seccionVaso'],
  [RESUMEN_DIA, 'contenedorDesglose'],
  [RESUMEN_DIA, 'iconoHabitoContenedor'],
  [RESUMEN_DIA, 'bloqueSoloLectura'],
  [CATALOGO, 'tarjetaEjercicio'],
];

beforeEach(() => AsyncStorage.clear());

describe('Spec 299 Parte A: estilos sin caja', () => {
  it('CA-1: ningún estilo del inventario lleva fondo, radio ni borde completo', () => {
    SIN_CAJA_PARTE_A.forEach(([codigo, nombre]) => {
      const bloque = bloqueEstilo(codigo, nombre);
      expect([nombre, bloque !== null]).toEqual([nombre, true]);
      expect([nombre, SIN_CAJA.test(bloque)]).toEqual([nombre, false]);
    });
  });

  it('CA-1: las insignias se borraron y su uso también', () => {
    expect(bloqueEstilo(DETALLE, 'tarjetaHero')).toBeNull();
    expect(bloqueEstilo(DETALLE, 'badgeEscuela')).toBeNull();
    expect(bloqueEstilo(DETALLE, 'badgePersonal')).toBeNull();
    expect(DETALLE).not.toMatch(/styles\.(tarjetaHero|badgeEscuela|badgePersonal)/);
    expect(bloqueEstilo(MATERIAS, 'badgeCategoriaItem')).toBeNull();
    expect(MATERIAS).not.toMatch(/styles\.badgeCategoriaItem/);
    expect(bloqueEstilo(DETALLE, 'textoBadgeFechaHero')).toMatch(/typography\.caption/);
    expect(bloqueEstilo(DETALLE, 'textoBadgeCategoriaHero')).toMatch(/typography\.caption/);
  });

  it('CA-1: los campos llevan raya inferior en borderControl; el error de minutos en danger', () => {
    for (const bloque of [bloqueEstilo(SESION, 'contenedorInputMinutosManual'), bloqueEstilo(CALCULADORA, 'tarjetaInput')]) {
      expect(bloque).toMatch(/borderBottomWidth: TOKENS\.borders\.widthFocus/);
      expect(bloque).toMatch(/borderBottomColor: TOKENS\.colors\.borderControl/);
    }
    expect(bloqueEstilo(SESION, 'contenedorInputMinutosManual')).toMatch(/minHeight: TOKENS\.touchTarget\.minSize/);
    expect(bloqueEstilo(SESION, 'contenedorMinutosConError')).toMatch(/borderBottomColor: TOKENS\.colors\.danger/);
    expect(SESION).toMatch(/errores\.minutos && styles\.contenedorMinutosConError/);
    expect(bloqueEstilo(SESION, 'inputMinutosManual')).not.toMatch(/marginVertical/);
    // `inputConError` sigue igual para tema y apuntes.
    expect(bloqueEstilo(SESION, 'inputConError')).toMatch(/borderColor: TOKENS\.colors\.danger/);
  });

  it('CA-1: filas con línea fina; aviso de seguridad con raya izquierda', () => {
    expect(bloqueEstilo(MATERIAS, 'tarjetaMateria')).toMatch(/borderBottomWidth: StyleSheet\.hairlineWidth/);
    expect(bloqueEstilo(DETALLE, 'tarjetaSeccion')).toMatch(/borderTopWidth: StyleSheet\.hairlineWidth/);
    expect(bloqueEstilo(COMO_SE_HACE, 'seguridad')).toMatch(/borderLeftWidth: TOKENS\.borders\.widthFocus/);
  });

  it('CA-2: contenedores de hoja, controles y botón de cerrar intactos', () => {
    expect(bloqueEstilo(SESION, 'cabeceraModal')).toMatch(/backgroundColor: TOKENS\.colors\.surface/);
    expect(bloqueEstilo(SESION, 'inputNombreMateria')).toMatch(/backgroundColor/);
    expect(bloqueEstilo(SESION, 'opcionComprension')).toMatch(/borderRadius/);
    expect(bloqueEstilo(MATERIAS, 'botonAccionMateria')).toMatch(/backgroundColor: TOKENS\.colors\.surfaceElevated/);
    expect(bloqueEstilo(CALCULADORA, 'opcionPastillaActiva')).toMatch(/backgroundColor: TOKENS\.colors\.accentWhite/);
    for (const codigo of [PROGRESO, HOJA_SESION, COMO_SE_HACE]) {
      const tarjeta = bloqueEstilo(codigo, 'tarjeta');
      expect(tarjeta).toMatch(/backgroundColor/);
      expect(tarjeta).toMatch(/borderRadius: TOKENS\.radii\.lg/);
    }
  });

  it('CA-4: sin hex ni rgba en los estilos tocados', () => {
    SIN_CAJA_PARTE_A.forEach(([codigo, nombre]) => {
      expect(bloqueEstilo(codigo, nombre)).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba\(/);
    });
  });
});

describe('Spec 299 Parte A: render', () => {
  it('CA-3: el detalle muestra categoría, fecha y métricas como texto', async () => {
    const sesion = { id: 's1', fecha: '2026-11-02', materiaId: 'm1', tema: 'Derivadas', minutos: 45, apuntes: 'Regla de la cadena' };
    await render(
      <DetalleSesionEstudioModal visible sesion={sesion} materia={{ id: 'm1', nombre: 'Cálculo', categoria: 'Escuela' }} onCerrar={jest.fn()} />
    );
    expect(screen.getByText('ESCUELA')).toBeTruthy();
    expect(screen.getByText('Cálculo')).toBeTruthy();
    expect(screen.getByText('45 min')).toBeTruthy();
    expect(screen.getByText('Tema estudiado')).toBeTruthy();
    expect(screen.getByText('Apuntes y notas')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cerrar' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Editar sesión' })).toBeTruthy();
  });

  it('CA-3: la lista de materias muestra la categoría como texto', async () => {
    await render(
      <GestionMateriasModal visible materias={[{ id: 'm1', nombre: 'Cálculo', categoria: 'Escuela' }]} onCerrar={jest.fn()} onCrearMateria={jest.fn()} />
    );
    expect(screen.getByText('Cálculo')).toBeTruthy();
    expect(screen.getByText('Escuela')).toBeTruthy();
  });

  it('CA-3: la calculadora conserva sus radios y el campo su raya', async () => {
    await render(<CalculadoraPesoModal visible onCerrar={jest.fn()} onAplicar={jest.fn()} />);
    expect(screen.getByLabelText('Sentido de la conversión')).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: 'Convertir de kilogramos a libras' }));
    expect(screen.getByRole('radio', { name: 'Convertir de kilogramos a libras' })).toBeChecked();
    expect(screen.getByLabelText('Peso en kilogramos')).toBeTruthy();
    let nodo = screen.getByLabelText('Peso en kilogramos');
    while (nodo && !plano(nodo.props.style).borderBottomWidth) nodo = nodo.parent;
    expect(plano(nodo?.props.style).borderBottomColor).toBe(C.borderControl);
  });
});

describe('Spec 299 Parte B: estilos sin caja', () => {
  it('CA-1: ningún estilo del inventario lleva fondo, radio ni borde completo', () => {
    SIN_CAJA_PARTE_B.forEach(([codigo, nombre, patron = SIN_CAJA]) => {
      const bloque = bloqueEstilo(codigo, nombre);
      expect([nombre, bloque !== null]).toEqual([nombre, true]);
      expect([nombre, patron.test(bloque)]).toEqual([nombre, false]);
    });
  });

  it('CA-1: la foto conserva solo el radio que recorta la imagen', () => {
    const foto = bloqueEstilo(ANALISIS, 'contenedorFoto');
    expect(foto).not.toMatch(/backgroundColor|\bborderWidth|\bborderColor/);
    expect(foto).toMatch(/borderRadius/);
  });

  it('CA-1: las macros llevan raya inferior en borderControl; su error, en danger', () => {
    for (const bloque of [bloqueEstilo(ANALISIS, 'cajaMacro'), bloqueEstilo(FORMULARIO, 'cajaMacro')]) {
      expect(bloque).toMatch(/borderBottomWidth: TOKENS\.borders\.widthFocus/);
      expect(bloque).toMatch(/borderBottomColor: TOKENS\.colors\.borderControl/);
    }
    expect(COMIDA_MANUAL).toMatch(/cajaConError: \{ borderBottomColor: TOKENS\.colors\.danger \}/);
  });

  it('CA-1: detalles de la IA con raya izquierda; filas y secciones con línea fina', () => {
    expect(bloqueEstilo(ANALISIS, 'bloqueDetallesIA')).toMatch(/borderLeftWidth: TOKENS\.borders\.widthFocus/);
    expect(bloqueEstilo(CATALOGO, 'tarjetaEjercicio')).toMatch(/borderBottomWidth: StyleSheet\.hairlineWidth/);
    expect(bloqueEstilo(RESUMEN_DIA, 'contenedorDesglose')).toMatch(/borderTopWidth: StyleSheet\.hairlineWidth/);
    expect(bloqueEstilo(RESUMEN_DIA, 'bloqueSoloLectura')).toMatch(/borderTopWidth: StyleSheet\.hairlineWidth/);
  });

  it('CA-1: el reciente del catálogo es un chip suave sin borde', () => {
    const chip = bloqueEstilo(CATALOGO, 'miniTarjetaReciente');
    expect(chip).toMatch(/backgroundColor: TOKENS\.colors\.surfaceElevated/);
    expect(chip).not.toMatch(/\bborderWidth|\bborderColor/);
    expect(chip).toMatch(/minHeight: TOKENS\.touchTarget\.minHeight/);
  });

  it('CA-2: contenedores de hoja, pista de la barra y botones intactos', () => {
    expect(bloqueEstilo(FORMULARIO, 'tarjetaModal')).toMatch(/backgroundColor: TOKENS\.colors\.surface/);
    expect(bloqueEstilo(FORMULARIO, 'botonCerrar')).toMatch(/backgroundColor: TOKENS\.colors\.surfaceElevated/);
    expect(bloqueEstilo(FORMULARIO, 'inputSimple')).toMatch(/borderRadius/);
    expect(bloqueEstilo(ANALISIS, 'botonCerrar')).toMatch(/backgroundColor: TOKENS\.colors\.surfaceElevated/);
    const barra = bloqueEstilo(RESUMEN_DIA, 'contenedorBarra');
    expect(barra).toMatch(/backgroundColor/);
    expect(barra).toMatch(/borderRadius/);
    expect(bloqueEstilo(RESUMEN_DIA, 'botonCerrar')).toMatch(/backgroundColor: TOKENS\.colors\.surfaceElevated/);
  });

  it('CA-3: los errores siguen con icono y texto, no solo color', () => {
    expect(bloqueEstilo(FORMULARIO, 'textoError')).toMatch(/flex: 1/);
    expect(META_NUTRICION).toMatch(/<View style=\{styles\.bloqueError\}>\s*<Feather name="alert-circle"/);
    expect(ANALISIS).toMatch(/name="alert-circle"/);
  });

  it('CA-4: sin hex ni rgba en los estilos tocados', () => {
    [...SIN_CAJA_PARTE_B, [ANALISIS, 'contenedorFoto'], [CATALOGO, 'miniTarjetaReciente']].forEach(([codigo, nombre]) => {
      expect(bloqueEstilo(codigo, nombre)).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba\(/);
    });
  });
});

describe('Spec 299 Parte B: render', () => {
  it('CA-3: el error de la meta se muestra como texto danger con su icono', async () => {
    const META = { calorias: 2760, proteinas: 160, carbohidratos: 358, grasas: 77 };
    await render(<ModalMetaNutricion visible metaActiva={META} metaAutomatica={META} onCerrar={jest.fn()} onGuardar={jest.fn()} />);
    await fireEvent.changeText(screen.getByLabelText('Meta de calorías en kilocalorías'), '100');
    await fireEvent.press(screen.getByLabelText('Guardar meta'));
    const texto = screen.getByText(/Las calorías deben estar entre/);
    expect(plano(texto.props.style).color).toBe(C.danger);
    const fila = texto.parent;
    expect(plano(fila.props.style).backgroundColor).toBeUndefined();
    // El primer hijo es el glifo de alert-circle (Feather se dibuja como Text) en danger.
    expect(fila.children).toHaveLength(2);
    expect(plano(fila.children[0].props.style).color).toBe(C.danger);
    expect(plano(fila.children[0].props.style).fontFamily).toBe('feather');
  });
});
