/**
 * Spec 306: formularios, entreno en vivo y gráficas que se entienden (CA-1 a CA-8).
 * Renders de la hoja «Anotar comida», del modo en vivo en web, del paso de nacimiento, de la gráfica de peso y de
 * la gráfica semanal de Estudio; lectura estática de estilos y títulos donde el render es caro.
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import HojaAnotarComida from '../src/components/nutricion/HojaAnotarComida';
import LiveModeModal from '../src/components/LiveModeModal';
import GraficaPeso from '../src/components/cambioFisico/GraficaPeso';
import EstadisticasEstudioCard from '../src/components/EstadisticasEstudioCard';
import { crearRenderPasoNacimiento } from '../src/components/onboarding/renderPasoNacimiento';
import { styles as estilosAlta } from '../src/components/onboarding/estilos';
import { estilosFormulario } from '../src/components/nutricion/estilosFormulario';
import { TOKENS } from '../src/theme/tokens';

jest.mock('../src/components/CalculadoraPesoModal', () => () => null);

const C = TOKENS.colors;
const plano = (estilo) => StyleSheet.flatten(typeof estilo === 'function' ? estilo({ pressed: false }) : estilo) || {};
const leer = (relativo) => fs.readFileSync(path.resolve(relativo), 'utf8').replace(/\r\n/g, '\n');
const bloqueEstilo = (codigo, nombre) => {
  const una = codigo.match(new RegExp(`\\n  ${nombre}: \\{([^\\n]*)\\},\\n`));
  if (una) return una[1];
  const m = codigo.match(new RegExp(`\\n  ${nombre}: \\{\\n([\\s\\S]*?)\\n  \\},\\n`));
  return m ? m[1] : null;
};

beforeEach(() => AsyncStorage.clear());

describe('CA-1: sin IA, Manual va primero', () => {
  const opcion = (etiqueta) => ({ texto: etiqueta, etiqueta, onPress: jest.fn() });
  const montar = (tieneClave) =>
    render(
      <HojaAnotarComida
        visible
        onCerrar={jest.fn()}
        conFoto
        tieneClave={tieneClave}
        foto={opcion('Foto de la comida')}
        galeria={opcion('Galería')}
        manual={{ icono: 'edit-3', texto: 'Manual', etiqueta: 'Anotar a mano', onPress: jest.fn() }}
        onIrAConfiguracion={jest.fn()}
      />
    );
  // Sin clave, el nombre de las filas de IA lleva detrás el aviso (`etiquetaSinClave`).
  const BASES = ['Foto de la comida', 'Galería', 'Anotar a mano'];
  const orden = () =>
    screen
      .getAllByRole('button')
      .map((b) => BASES.find((base) => String(b.props.accessibilityLabel).startsWith(base)))
      .filter(Boolean);

  test('sin clave: Manual, Foto y Galería, con el alto, el hueco y el icono de las filas de IA', async () => {
    await montar(false);
    expect(orden()).toEqual(['Anotar a mano', 'Foto de la comida', 'Galería']);
    const manual = plano(screen.getByRole('button', { name: 'Anotar a mano' }).props.style);
    const foto = plano(screen.getByRole('button', { name: /^Foto de la comida/ }).props.style);
    expect(manual.paddingVertical).toBe(TOKENS.spacing.md);
    expect(manual.paddingVertical).toBe(foto.paddingVertical);
    expect(manual.gap).toBe(foto.gap);
    expect(manual.minHeight).toBe(foto.minHeight);
    // FilaIA usa DestelloIA de 16; el icono de Manual también.
    expect(leer('src/components/base/FilaLista.jsx')).toMatch(/size=\{holgada \? 16 : 20\}/);
    expect(leer('src/components/base/BotonIA.jsx')).toMatch(/<DestelloIA tamano=\{16\}/);
  });

  test('con clave el orden no cambia: Manual sigue al final', async () => {
    await montar(true);
    expect(orden()).toEqual(['Foto de la comida', 'Galería', 'Anotar a mano']);
    expect(plano(screen.getByRole('button', { name: 'Anotar a mano' }).props.style).paddingVertical).toBe(TOKENS.spacing.sm);
  });
});

describe('CA-2: los ± de la serie no empujan (web)', () => {
  const BANCA = { id: 'e1', nombre: 'Press de banca', grupoMuscular: 'Pecho', implemento: 'Barra' };
  const RUTINA = { id: 'r1', nombre: 'Prueba', indice: 0, ejercicios: [{ nombre: 'Press de banca', series: 3, repeticiones: 8 }] };
  const peso = (n) => screen.getByLabelText(`Peso en kilogramos, serie ${n}`);
  const original = Platform.OS;
  afterEach(() => {
    Platform.OS = original;
  });

  test('sin foco, bajo la primera serie sin marcar; enfocarla no mueve el resto', async () => {
    Platform.OS = 'web';
    await render(<LiveModeModal visible ejercicioActivo={BANCA} rutinaEnCurso={RUTINA} onTerminarEjercicio={jest.fn()} onDescartarEjercicio={jest.fn()} />);
    await screen.findByLabelText('Peso en kilogramos, serie 1');
    await act(async () => {});
    expect(screen.getAllByTestId('ajuste-serie-web')).toHaveLength(1);
    expect(screen.getByRole('button', { name: /^\+2,5\s+kg: sumar a la serie 1$/ })).toBeTruthy();
    const antes = JSON.stringify(screen.toJSON());
    expect(antes).toMatch(/Toca el número de la serie \(1, 2, 3…\) al terminarla/);
    await fireEvent(peso(1), 'focus');
    // Mismo bloque, en el mismo sitio: solo cambia la raya del campo enfocado.
    expect(screen.getAllByTestId('ajuste-serie-web')).toHaveLength(1);
    expect(screen.getByRole('button', { name: /^\+2,5\s+kg: sumar a la serie 1$/ })).toBeTruthy();
    const despues = JSON.stringify(screen.toJSON());
    const pos = (json, txt) => json.indexOf(txt) - json.indexOf('ajuste-serie-web');
    expect(pos(despues, 'Toca el número de la serie (1, 2, 3…) al terminarla')).toBe(pos(antes, 'Toca el número de la serie (1, 2, 3…) al terminarla'));
  });

  test('en Android no hay ± bajo la serie', async () => {
    Platform.OS = 'android';
    await render(<LiveModeModal visible ejercicioActivo={BANCA} rutinaEnCurso={RUTINA} onTerminarEjercicio={jest.fn()} onDescartarEjercicio={jest.fn()} />);
    await screen.findByLabelText('Peso en kilogramos, serie 1');
    expect(screen.queryByTestId('ajuste-serie-web')).toBeNull();
  });
});

describe('CA-3: segmentos de comprensión parejos', () => {
  const codigo = leer('src/components/SesionEstudioModal.jsx');
  test('misma anchura y alto, texto centrado en hasta dos líneas', () => {
    expect(bloqueEstilo(codigo, 'contenedorPastillasComprension')).toMatch(/alignItems: 'stretch'/);
    const opcion = bloqueEstilo(codigo, 'opcionComprension');
    expect(opcion).toMatch(/flex: 1/);
    expect(opcion).toMatch(/minHeight: TOKENS\.touchTarget\.minSize/);
    expect(bloqueEstilo(codigo, 'textoOpcionComprension')).toMatch(/textAlign: 'center'/);
    expect(codigo).not.toMatch(/adjustsFontSizeToFit/);
    const inicio = codigo.indexOf('NIVELES_COMPRENSION.map');
    const selector = codigo.slice(inicio, codigo.indexOf('</Tocable>', inicio));
    expect(selector).toMatch(/numberOfLines=\{2\}/);
  });
});

describe('CA-4: campos que se ven y ejemplos que no parecen valores', () => {
  test('macros de 44 de alto y distancia de cardio con «Ej. 2,5»', () => {
    expect(plano(estilosFormulario.inputMacro).minHeight).toBe(TOKENS.touchTarget.minSize);
    const cardio = leer('src/components/entrenamientos/ModalCardio.jsx');
    expect(cardio).toMatch(/placeholder="Ej\. 2,5"/);
    expect(bloqueEstilo(cardio, 'input')).toMatch(/minHeight: TOKENS\.touchTarget\.minSize|minSize/);
  });

  test('todo placeholder de ejemplo empieza por «Ej.» y va en textMuted', () => {
    const cardio = leer('src/components/entrenamientos/ModalCardio.jsx');
    const manual = leer('src/components/ModalComidaManual.jsx');
    for (const codigo of [cardio, manual]) {
      const literales = [...codigo.matchAll(/placeholder="([^"]*)"/g)].map((m) => m[1]);
      literales.forEach((p) => expect(p).toMatch(/^Ej\. /));
      const colores = [...codigo.matchAll(/placeholderTextColor=\{([^}]*)\}/g)].map((m) => m[1]);
      colores.forEach((c) => expect(c).toMatch(/textMuted$/));
    }
    [...manual.matchAll(/ejemplo: '([^']*)'/g)].forEach((m) => expect(m[1]).toMatch(/^Ej\. /));
  });
});

describe('CA-5: selector de fecha alineado', () => {
  const ctx = (mesNac) => ({
    ajustarAnioNacimiento: jest.fn(),
    ajustarDiaNacimiento: jest.fn(),
    ajustarMesNacimiento: jest.fn(),
    anioNac: '1990',
    bloque1AnimStyle: {},
    bloque2AnimStyle: {},
    cambiarCampo: jest.fn(),
    diaNac: '15',
    edadBadgeAnimStyle: {},
    edadCalculada: 35,
    erroresCampos: {},
    fechaNacimientoLegible: '',
    mesNac,
    ponerTituloPaso: jest.fn(),
    refsCampos: { current: {} },
    registrarCampo: jest.fn(),
  });
  const nodos = () => {
    const lista = [];
    const recorrer = (n) => {
      lista.push(n);
      (n.children ?? []).forEach((h) => typeof h === 'object' && h && recorrer(h));
    };
    recorrer(screen.root);
    return lista;
  };
  const conEstilo = (estilo) => nodos().filter((n) => n.type === 'View' && n.props.style === estilo);

  test('las tres columnas con la misma línea del mes; sin mes, vacía y sin raya', async () => {
    await render(<>{crearRenderPasoNacimiento(ctx(''))()}</>);
    expect(conEstilo(estilosAlta.dateSpinnerColumn)).toHaveLength(3);
    expect(conEstilo(estilosAlta.spinnerValueBox)).toHaveLength(3);
    // Cada valor lleva su línea de mes (vacía aquí): − y + quedan a la misma altura.
    const subs = nodos().filter((n) => n.type === 'Text' && plano(n.props.style).minHeight === TOKENS.typography.caption.lineHeight);
    expect(subs).toHaveLength(3);
    expect(screen.queryByText('—')).toBeNull();
    expect(plano(estilosAlta.spinnerSubNumber).minHeight).toBe(TOKENS.typography.caption.lineHeight);
    expect(plano(estilosAlta.spinnerValueBox).minHeight).toBe(TOKENS.touchTarget.minSize + TOKENS.typography.caption.lineHeight);
    expect(plano(estilosAlta.dateSpinnerColumn)).toMatchObject({ flex: 1, minWidth: 0 });
  });

  test('con mes elegido sale «FEB» en su línea', async () => {
    await render(<>{crearRenderPasoNacimiento(ctx('2'))()}</>);
    expect(screen.getByText('FEB')).toBeTruthy();
  });

  test('antigüedad: sin mes no hay «—» y las tres columnas llevan la línea', () => {
    const codigo = leer('src/components/onboarding/renderPaso3Antiguedad.js');
    expect(codigo).not.toMatch(/\|\| '—'/);
    expect(codigo.match(/style=\{styles\.spinnerSubNumber\}/g)).toHaveLength(3);
  });
});

describe('CA-6: títulos con mayúscula solo al inicio', () => {
  test('modales y hojas', () => {
    const estudio = leer('src/components/SesionEstudioModal.jsx');
    expect(estudio).toMatch(/'Editar sesión' : 'Nueva sesión de estudio'/);
    const catalogo = leer('src/components/CatalogoEjerciciosModal.jsx');
    expect(catalogo).toMatch(/Catálogo de ejercicios/);
    expect(catalogo).toMatch(/Nuevo ejercicio/);
    expect(leer('src/components/DetalleSesionEstudioModal.jsx')).toMatch(/>Detalle de sesión</);
    expect(leer('src/components/GestionMateriasModal.jsx')).toMatch(/>Gestión de materias</);
    expect(leer('src/components/CalculadoraPesoModal.jsx')).toMatch(/>Conversión de peso</);
    expect(leer('src/components/cambioFisico/renderModalBascula.js')).toMatch(/Contexto del chequeo \(/);
  });

  test('el objetivo de Ajustes admite dos líneas', () => {
    const panel = leer('src/components/PanelConfiguracionLateral.jsx');
    const i = panel.indexOf('style={styles.textoBadgeObjetivoPasaporte}');
    expect(panel.slice(i, i + 120)).toMatch(/numberOfLines=\{2\}/);
  });
});

describe('CA-7: el peso de Físico se lee a la primera', () => {
  const HOY = '2026-11-28';
  const r = (fecha, pesoKg) => ({ id: fecha, fecha, pesoKg });
  const REGISTROS = [r('2026-11-01', 71.5), r('2026-11-10', 71), r('2026-11-20', 70.4), r('2026-11-28', 69.8)];

  test('cifra del último peso con «Hoy», línea de tendencia, ejes y lectura', async () => {
    await render(<GraficaPeso registros={REGISTROS} hoy={HOY} />);
    expect(screen.getByTestId('hero-fisico').props.accessibilityLabel).toBe('69,8 kg, Hoy');
    const linea = screen.getByTestId('linea-tendencia');
    expect(linea.props.children).toMatch(/^Tendencia: \d+(,\d)? kg · −[\d,]+ kg por semana$/);
    expect(plano(linea.props.style).color).toBe(C.textSecondary);
    expect(linea.props.accessibilityLabel).toMatch(/^Tendencia: .* kilos, bajando .* kilos por semana$/);
    // Ejes: máximo y mínimo a la izquierda; fechas de inicio y fin abajo.
    const eje = screen.getByTestId('eje-peso');
    // Spec 310 (CA-1): tres marcas (máximo, medio y mínimo).
    const [max, , min] = eje.children.map((t) => String(t.props.children).replace(' kg', ''));
    // Spec 312 (CA-8g): las marcas llevan « kg» (se quita arriba).
    expect(Number(String(max).replace(',', '.'))).toBeGreaterThan(Number(String(min).replace(',', '.')));
    expect(screen.getByText('01/11')).toBeTruthy();
    expect(screen.getByText('28/11')).toBeTruthy();
    const label = screen.getByRole('image').props.accessibilityLabel;
    expect(label).toContain(`Escala de ${min} a ${max} kilos, del 01/11 al 28/11`);
    expect(label).toMatch(/\. Tendencia: .* por semana$/);
  });

  test('si el último peso no es de hoy, su fecha corta como contexto', async () => {
    await render(<GraficaPeso registros={REGISTROS.slice(0, 3)} hoy={HOY} />);
    expect(screen.getByTestId('hero-fisico').props.accessibilityLabel).toBe('70,4 kg, 20 nov');
  });

  test('con un peso, como antes y sin línea de tendencia', async () => {
    await render(<GraficaPeso registros={[r(HOY, 69.8)]} hoy={HOY} />);
    expect(screen.getByTestId('hero-fisico').props.accessibilityLabel).toBe('69,8 kg, Anota otro día para ver tu tendencia');
    expect(screen.queryByTestId('linea-tendencia')).toBeNull();
  });
});

describe('CA-8: la gráfica semanal de Estudio no parece un fallo', () => {
  const HOY = '2026-11-28';
  const s = (fecha, minutos) => ({ id: `${fecha}-${minutos}`, fecha, minutos, materiaId: 'm1' });

  // La «semana elegida» es la última de la serie (la de `fechaReferencia`, o la actual).
  test('línea base en todas, barras con ancho máximo y centradas, valor sobre la semana elegida', async () => {
    await render(
      <EstadisticasEstudioCard
        sesiones={[s(HOY, 45), s('2026-11-10', 120)]}
        obtenerMateriaPorId={(id) => ({ id, nombre: 'Matemáticas' })}
        fechaHoy={HOY}
      />
    );
    const valor = screen.getByTestId('valor-semana-elegida', { includeHiddenElements: true });
    expect(valor.props.children).toBe('45 min');
    // Spec 308 (CA-7c): en su fila sobre la gráfica, sin numberOfLines que lo recorte.
    expect(valor.props.numberOfLines).toBeUndefined();
    expect(plano(valor.props.style)).toMatchObject({ fontSize: TOKENS.fontSize.xs, color: C.textSecondary });
    for (let i = 0; i < 8; i += 1) {
      const barra = screen.getByTestId(`barra-semana-${i}`, { includeHiddenElements: true });
      expect(plano(barra.props.style)).toMatchObject({ maxWidth: TOKENS.spacing.lg, alignSelf: 'center' });
      const zona = plano(barra.parent.props.style);
      expect(zona.borderBottomWidth).toBe(StyleSheet.hairlineWidth);
      expect(zona.borderBottomColor).toBe(C.borderDefault);
      expect(zona.backgroundColor).toBeUndefined();
    }
    // Solo la semana elegida lleva su valor y la barra más alta no llega al borde de arriba.
    expect(screen.getAllByTestId('valor-semana-elegida', { includeHiddenElements: true })).toHaveLength(1);
    const zonaAlta = plano(screen.getByTestId('barra-semana-5', { includeHiddenElements: true }).parent.props.style);
    expect(zonaAlta.height).toBeGreaterThan(96);
  });
});
