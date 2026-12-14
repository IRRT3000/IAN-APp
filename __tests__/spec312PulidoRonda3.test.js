/**
 * Spec 312: pulido de la ronda 3 (CA-1 a CA-8).
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from '../src/components/base/Texto';
import EncabezadoSeccion from '../src/components/base/EncabezadoSeccion';
import ConfirmacionGuardado from '../src/components/base/ConfirmacionGuardado';
import BotonInfo from '../src/components/base/BotonInfo';
import SelectorMomento from '../src/components/nutricion/SelectorMomento';
import TarjetaUltimaSesion from '../src/components/entrenamientos/TarjetaUltimaSesion';
import { mostrarConfirmacion } from '../src/utils/confirmacionGuardado';
import { altoBarraPestanas } from '../src/utils/barraPestanas';
import { ORDEN_MOMENTO_DIA } from '../src/utils/momentoComida';
import { TOKENS } from '../src/theme/tokens';

jest.mock('../src/utils/alertUtils', () => ({ mostrarAlerta: jest.fn() }));

const leer = (relativo) => fs.readFileSync(path.resolve(relativo), 'utf8');
const plano = (estilo) => StyleSheet.flatten(typeof estilo === 'function' ? estilo({ pressed: false }) : estilo) || {};

describe('CA-1: texto completo en Android', () => {
  const original = Platform.OS;
  afterEach(() => {
    Platform.OS = original;
  });

  test('en Android, Text ya no añade textBreakStrategy', async () => {
    Platform.OS = 'android';
    await render(<Text testID="t">Sesiones de hoy</Text>);
    expect(screen.getByTestId('t').props.textBreakStrategy).toBeUndefined();
    expect(leer('src/components/base/Texto.jsx')).not.toMatch(/textBreakStrategy|CORTE_ANDROID/);
  });

  test('EncabezadoSeccion usa una sola línea', async () => {
    await render(<EncabezadoSeccion etiqueta="Sesiones de hoy" />);
    expect(screen.getByText('Sesiones de hoy').props.numberOfLines).toBe(1);
  });
});

describe('CA-2: el aviso de guardado va abajo, sobre la barra fija', () => {
  test('Spec 314: bottom = inset (mín. 8) y alto visible de la barra de pestañas, sin top', async () => {
    const vista = await render(<ConfirmacionGuardado insetsBottom={16} />);
    await act(async () => {
      mostrarConfirmacion('Peso guardado');
    });
    const estilo = plano(vista.toJSON().props.style);
    // Spec 314 (CA-1): ahora se pinta sobre la barra de pestañas, en su alto visible.
    expect(estilo.bottom).toBe(16);
    expect(estilo.height).toBe(altoBarraPestanas(16) - 16);
    expect(estilo.top).toBeUndefined();
  });
});

describe('CA-3: iconos con su texto', () => {
  test('BotonInfo con textoBoton muestra el texto junto a la «i»', async () => {
    await render(<BotonInfo texto="Explicación" titulo="Sobre tu meta" textoBoton="Sobre tu meta" etiqueta="Más información sobre tu meta" />);
    expect(screen.getByText('Sobre tu meta')).toBeTruthy();
  });

  test('Nutrición, Estudio, Anotar comida y modo en vivo llevan texto o icono propio', () => {
    expect(leer('src/components/NutricionView.jsx')).toMatch(/textoBoton="Sobre tu meta"/);
    const barraNutricion = leer('src/components/nutricion/BarraAnotarComida.jsx');
    expect(barraNutricion).toMatch(/icono="search"\s+texto=\{maqueta \? undefined : 'Buscar'\}\s+etiqueta="Buscar plato en la lista de platos comunes"/);
    expect(leer('src/components/EstudioView.jsx')).toMatch(/texto=\{cronoAbreviado \? 'Crono' : 'Cronómetro'\}/);
    const hoja = leer('src/components/nutricion/HojaAnotarComida.jsx');
    expect(hoja).toMatch(/icono: 'camera'/);
    expect(hoja).toMatch(/icono: 'image'/);
    expect(leer('src/components/LiveModeModal.jsx')).toMatch(/styles\.textoCalculadoraCabecera\}>Convertir</);
  });
});

describe('CA-4: botones de Inicio claros', () => {
  test('«Ver otro consejo» en lugar de «Otra tarjeta»; «Listo» con su propio estilo', () => {
    const menu = leer('src/components/MenuBienvenida.jsx');
    expect(menu).toMatch(/texto="Ver otro consejo"/);
    expect(menu).not.toMatch(/Otra tarjeta/);
    // Spec 315 (CA-2): «Listo» pasa a ser un Boton secundario pequeño con el mismo estilo propio.
    expect(leer('src/components/inicio/TarjetaCheckin.jsx')).toMatch(/etiqueta="Listo" onPress=\{\(\) => setAbierta\(false\)\} style=\{styles\.listo\}/);
  });
});

describe('CA-5: hoja «Registrar» con pista', () => {
  test('mide el desplazable y pinta «Desliza para ver más» con chevron-down', () => {
    const fuente = leer('src/components/inicio/HojaRegistro.jsx');
    expect(fuente).toMatch(/onContentSizeChange/);
    expect(fuente).toMatch(/Desliza para ver más/);
    expect(fuente).toMatch(/name="chevron-down"/);
  });
});

describe('CA-6: un solo orden de comidas', () => {
  test('el selector pinta en el orden de ORDEN_MOMENTO_DIA', async () => {
    await render(<SelectorMomento valor="Comida" onCambiar={() => {}} />);
    const nombres = screen.getAllByRole('radio').map((r) => r.props.accessibilityLabel ?? '');
    const orden = ORDEN_MOMENTO_DIA.map((m) => nombres.findIndex((n) => n.includes(m)));
    expect(orden.every((i) => i >= 0)).toBe(true);
    expect([...orden].sort((a, b) => a - b)).toEqual(orden);
  });
});

describe('CA-7: modo en vivo ordenado', () => {
  test('«La última vez»: texto arriba y los botones juntos en una fila debajo', async () => {
    const sesion = { fecha: '2026-12-01', series: [{ peso: 70, repeticiones: 8 }] };
    const objetivo = { series: [{ peso: 72.5, repeticiones: 8 }] };
    const vista = await render(
      <TarjetaUltimaSesion ultimaSesion={sesion} onRepetir={() => {}} objetivo={objetivo} onUsarObjetivo={() => {}} />
    );
    expect(plano(vista.toJSON().props.style).flexDirection).toBeUndefined();
    const repetir = screen.getByText('Repetir');
    const usar = screen.getByText('Usar objetivo');
    expect(repetir).toBeTruthy();
    expect(usar).toBeTruthy();
  });

  test('las opciones de descanso empiezan por «Sin descanso» y la fila salta de línea', () => {
    const fuente = leer('src/components/LiveModeModal.jsx');
    expect(fuente).not.toMatch(/\.concat\(0\)/);
    expect(fuente).toMatch(/\{DURACIONES_DESCANSO\.map\(/);
    expect(fuente).toMatch(/filaDescanso: \{[^}]*flexWrap: 'wrap'/);
  });
});

describe('CA-8: detalles', () => {
  test('(a) la fecha de cada sesión va en su propia línea', () => {
    expect(leer('src/components/entrenamientos/ModalProgresoEjercicio.jsx')).toMatch(
      /<Text style=\{styles\.fechaSesion\}>\{fechaLarga\}<\/Text>\s*<View style=\{styles\.datosSesion\}>/
    );
  });

  test('(b) comida sin macros dice «Sin macros»', () => {
    expect(leer('src/components/NutricionView.jsx')).toMatch(/\? 'Sin macros'/);
  });

  test('(c) «Nueva materia» con un nombre existente elige esa materia', () => {
    expect(leer('src/components/SesionEstudioModal.jsx')).toMatch(/const creada = existente \?\?/);
  });

  test('(d) los pasos del alta dicen «Paso N de M»', () => {
    expect(leer('src/components/onboarding/renderCabeceraWizard.js')).toMatch(/`Paso \$\{posicion\} de \$\{total\}`/);
  });

  test('(e) el nombre del pasaporte puede encogerse y saltar de línea', () => {
    expect(leer('src/components/onboarding/renderEscenaCelebracion.js')).toMatch(/styles\.passportOwnerBlock/);
  });

  test('(f) «Resumen del día»: un solo «Leer en voz alta» y «Cerrar» fuera del desplazable', () => {
    const fuente = leer('src/components/inicio/HojaResumenDia.jsx');
    expect(fuente.match(/'Leer en voz alta'/g)).toHaveLength(1);
    expect(fuente).toMatch(/<\/ScrollView>\s*<View style=\{styles\.pie\}>/);
  });

  test('(g) gráfica de peso con «kg», leyenda y alto ≥ 160', () => {
    const fuente = leer('src/components/cambioFisico/GraficaPeso.jsx');
    expect(fuente).toMatch(/`\$\{formatearKg\(marca\)\} kg`/);
    expect(fuente).toMatch(/— Pesajes/);
    expect(TOKENS.layout.graficaAlto).toBeGreaterThanOrEqual(160);
  });

  test('(h) hojas de Físico con sangrado md, título de estudio a la izquierda y X con fondo', async () => {
    ['ModalAnotarPeso', 'HojaObjetivo', 'ModalPesoObjetivo'].forEach((n) => {
      expect(leer(`src/components/cambioFisico/${n}.jsx`)).toMatch(/paddingHorizontal: TOKENS\.spacing\.md/);
    });
    expect(leer('src/components/SesionEstudioModal.jsx')).not.toMatch(/espaciadorCabecera/);
    await render(<BotonInfo texto="Explicación" titulo="Sobre tu meta" etiqueta="Más información sobre tu meta" />);
    await fireEvent.press(screen.getByRole('button', { name: 'Más información sobre tu meta' }));
    const cerrar = screen.getByRole('button', { name: 'Cerrar' });
    expect(plano(cerrar.props.style).backgroundColor).toBe(TOKENS.colors.surfaceElevated);
  });
});
