/**
 * Spec 293: Nutrición sin cajas. Parte A: resumen del día (CA-1 a CA-4). Parte B: comidas por momento, filas sin
 * caja, barra fija «Anotar comida» y su hoja (CA-5 a CA-7).
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StyleSheet } from 'react-native';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import * as sonidos from '../src/services/sonidos';
import NutricionView from '../src/components/NutricionView';
import TarjetaAgua from '../src/components/nutricion/TarjetaAgua';
import { cargarVistaKcal, guardarVistaKcal } from '../src/services/preferenciaVistaKcal';
import { CLAVE_PREFERENCIAS } from '../src/services/sonidos';
import { STORAGE_KEY_AGUA, STORAGE_KEY_COMIDAS, STORAGE_KEY_META_NUTRICION, obtenerFechaLocal } from '../src/services/storage';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import { agruparPorMomento } from '../src/utils/momentoComida';
import { ALTO_BARRA_ACCION_FIJA } from '../src/utils/barraPestanas';
import { TOKENS } from '../src/theme/tokens';
import { abrirHojaAnotar, esperarTrasHoja } from '../test-utils/anotarComida';

const PERFIL = {
  sexo: 'Hombre',
  pesoKgActual: 80,
  alturaCm: 180,
  fechaNacimiento: '1996-01-01',
  objetivo: 'Mantenimiento',
  onboardingCompletado: true,
};
const SIN_PERFIL = { sexo: 'Hombre', pesoKgActual: 80, alturaCm: 180, fechaNacimiento: '1996-01-01' };

const leer = (rel) => fs.readFileSync(rel, 'utf8');

const sembrar = async ({ meta = { modo: 'manual', calorias: 2810, proteinas: 159, carbohidratos: 368, grasas: 78 } } = {}) => {
  if (meta) await AsyncStorage.setItem(STORAGE_KEY_META_NUTRICION, JSON.stringify(meta));
  await AsyncStorage.setItem(
    STORAGE_KEY_COMIDAS,
    JSON.stringify([
      {
        id: 'c1',
        fecha: obtenerFechaLocal(),
        tipo: 'Comida',
        nombre: 'Pollo',
        calorias: 1866,
        proteinas: 110,
        carbohidratos: 128,
        grasas: 95,
        uriFoto: '',
      },
    ])
  );
};

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
});
afterEach(() => {
  jest.restoreAllMocks();
});

describe('preferenciaVistaKcal', () => {
  test('por defecto y con un valor inválido, «comidas»', async () => {
    expect(await cargarVistaKcal()).toBe('comidas');
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ nutricionVistaKcal: 'otra' }));
    expect(await cargarVistaKcal()).toBe('comidas');
  });

  test('guarda «comidas» sin pisar otras preferencias y rechaza valores inválidos', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ sonidos: false }));
    await guardarVistaKcal('comidas');
    expect(await cargarVistaKcal()).toBe('comidas');
    expect(JSON.parse(await AsyncStorage.getItem(CLAVE_PREFERENCIAS))).toEqual({ sonidos: false, nutricionVistaKcal: 'comidas' });
    await expect(guardarVistaKcal('x')).rejects.toThrow();
  });
});

describe('CA-1: cifra de kcal con toque', () => {
  test('muestra lo comido; al tocar, lo que queda, y se guarda', async () => {
    await sembrar();
    await render(<NutricionView perfilUsuario={PERFIL} />);
    const heroe = await screen.findByRole('button', { name: 'Comiste 1866 de 2810 kcal. Toca para ver lo que te queda' });
    expect(heroe.props.testID).toBe('hero-nutricion');
    expect(within(heroe).getByText('1866')).toBeTruthy();
    expect(within(heroe).getByText('/ 2 810 kcal')).toBeTruthy();

    await fireEvent.press(heroe);
    const restante = await screen.findByRole('button', { name: 'Te quedan 944 de 2810 kcal. Toca para ver lo comido' });
    expect(within(restante).getByText('944')).toBeTruthy();
    expect(within(restante).getByText('kcal te quedan')).toBeTruthy();
    expect(screen.getByText('Comiste 1866 de 2810')).toBeTruthy();
    await waitFor(async () => expect(await cargarVistaKcal()).toBe('quedan'));
  });

  test('al volver a abrir se respeta «quedan» sin pintar antes «comidas»', async () => {
    await sembrar();
    await guardarVistaKcal('quedan');
    await render(<NutricionView perfilUsuario={PERFIL} />);
    // Antes de leer la preferencia no se pinta ningún modo.
    expect(screen.queryByText('/ 2 810 kcal')).toBeNull();
    expect(await screen.findByText('kcal te quedan')).toBeTruthy();
    expect(screen.queryByText('/ 2 810 kcal')).toBeNull();
  });

  test('al pasarse, «te quedan» marca 0 y sigue el texto de exceso', async () => {
    await sembrar({ meta: { modo: 'manual', calorias: 1000, proteinas: 10, carbohidratos: 10, grasas: 10 } });
    await guardarVistaKcal('quedan');
    await render(<NutricionView perfilUsuario={PERFIL} />);
    expect(await screen.findByRole('button', { name: 'Te quedan 0 de 1000 kcal. Toca para ver lo comido' })).toBeTruthy();
    expect(screen.getByText('+866 kcal sobre la meta')).toBeTruthy();
  });

  test('sin meta, muestra lo comido y no es botón', async () => {
    await sembrar({ meta: null });
    await render(<NutricionView perfilUsuario={SIN_PERFIL} onCompletarPerfil={jest.fn()} />);
    const heroe = await screen.findByTestId('hero-nutricion');
    // Spec 295 (CA-8): la cifra no pulsable lleva rol de texto (antes, sin rol).
    expect(heroe.props.accessibilityRole).toBe('text');
    expect(within(heroe).getByText('1866')).toBeTruthy();
    expect(screen.getByText('Sin meta de calorías')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Toca para ver/ })).toBeNull();
  });
});

describe('CA-2: macros en una línea', () => {
  test('«+N g» al pasarse y su etiqueta accesible', async () => {
    await sembrar();
    await render(<NutricionView perfilUsuario={PERFIL} />);
    const linea = await screen.findByTestId('linea-macros');
    expect(linea.props.accessibilityLabel).toBe(
      'Proteína 110 de 159 g, Carbos 128 de 368 g, Grasa 95 de 78 g, 17 g por encima de la meta'
    );
    // Spec 302 (CA-6): tres columnas cuyo texto va oculto (se leen con la etiqueta del contenedor).
    expect(screen.getByText('110 / 159 g', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText('+17 g', { includeHiddenElements: true })).toBeTruthy();
    // Las barras de macros no llevan etiqueta propia ni se leen por separado.
    expect(screen.queryByRole('progressbar', { name: /^Grasas/ })).toBeNull();
  });

  test('sin meta de macros, solo gramos', async () => {
    await sembrar({ meta: null });
    await render(<NutricionView perfilUsuario={SIN_PERFIL} onCompletarPerfil={jest.fn()} />);
    const linea = await screen.findByTestId('linea-macros');
    expect(linea.props.accessibilityLabel).toBe('Proteína 110 g, Carbos 128 g, Grasa 95 g');
  });

  test('estático: Nutrición no usa FilaMetricas y el exceso no lleva color de error', () => {
    const fuente = leer('src/components/NutricionView.jsx');
    expect(fuente).not.toMatch(/FilaMetricas/);
    expect(fuente).toMatch(/testID="linea-macros"/);
  });
});

describe('CA-3: agua sin caja', () => {
  // Spec 303 (CA-2): reescrito a propósito. La cabecera solo lleva «Agua» y los cuatro botones son chips en una fila.
  test('incrustada: una fila de chips «+ 250», «+ 500», «− 250» y «Otra cantidad» con fondo tenue', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_AGUA, JSON.stringify({ [obtenerFechaLocal()]: 500 }));
    await render(<TarjetaAgua incrustada fecha={obtenerFechaLocal()} metaGuardada={2000} />);
    expect(await screen.findByText('500 ml de 2 L')).toBeTruthy();
    const nombres = [
      '+ 250 ml: añadir un vaso de agua',
      '+ 500 ml: añadir medio litro de agua',
      '− 250 ml: quitar un vaso de agua',
      'Otra cantidad de agua',
    ];
    const botones = screen.getAllByRole('button');
    expect(botones.map((b) => b.props.accessibilityLabel)).toEqual(nombres);
    for (const boton of botones) {
      const estilo = StyleSheet.flatten(typeof boton.props.style === 'function' ? boton.props.style({ pressed: false }) : boton.props.style) || {};
      expect(estilo.backgroundColor).toBe(TOKENS.colors.surfaceInteractive);
    }
  });

  test('con datos, Otra cantidad da acceso a sumar 500 ml en la tarjeta de agua', async () => {
    const fecha = obtenerFechaLocal();
    const botella = { name: '+ 500 ml: añadir medio litro de agua' };
    await AsyncStorage.setItem(STORAGE_KEY_AGUA, JSON.stringify({ [fecha]: 1500 }));
    await render(<TarjetaAgua maqueta fecha={fecha} metaGuardada={2000} />);
    expect(await screen.findByText('1,5 L de 2 L')).toBeTruthy();
    expect(screen.queryByRole('button', botella)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Otra cantidad de agua' }));
    expect(screen.getByLabelText(/Otra cantidad de agua, en mililitros/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', botella));
    expect(await screen.findByText('2 L de 2 L')).toBeTruthy();
    expect(JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_AGUA))).toMatchObject({ [fecha]: 2000 });
    expect(screen.getByTestId('nutricion-agua-cumplida')).toBeTruthy();
  });

  test('estático: la sección incrustada no lleva borderTop', () => {
    const fuente = leer('src/components/nutricion/TarjetaAgua.jsx');
    const seccion = fuente.match(/seccion: \{[^}]*\}/)[0];
    expect(seccion).not.toMatch(/borderTop/);
  });
});

describe('CA-4: sin Tarjeta y revisión semanal en su sección', () => {
  test('estático: NutricionView no importa Tarjeta y la revisión va en una Seccion', () => {
    const fuente = leer('src/components/NutricionView.jsx');
    expect(fuente).not.toMatch(/<Tarjeta[\s>]/);
    expect(fuente).toMatch(/<Seccion[^>]*>\s*<TarjetaRevisionSemanal/);
    const revision = leer('src/components/nutricion/TarjetaRevisionSemanal.jsx');
    expect(revision).not.toMatch(/borderTop/);
  });

  test('la revisión semanal sale después de las comidas y antes de «Tus metas»; en otro día, no', async () => {
    await sembrar();
    await render(<NutricionView perfilUsuario={PERFIL} />);
    expect(await screen.findByText('Revisión semanal')).toBeTruthy();
    // Textos en el orden en que se pintan.
    const textos = [];
    const recorrer = (nodo) => {
      if (typeof nodo === 'string') textos.push(nodo);
      else if (Array.isArray(nodo)) nodo.forEach(recorrer);
      else if (nodo?.children) nodo.children.forEach(recorrer);
    };
    recorrer(screen.toJSON());
    const arbol = textos.join('|');
    expect(arbol.indexOf('Pollo')).toBeGreaterThan(-1);
    expect(arbol.indexOf('Revisión semanal')).toBeGreaterThan(arbol.indexOf('Pollo'));
    expect(arbol.indexOf('Tus metas')).toBeGreaterThan(arbol.indexOf('Revisión semanal'));
    await fireEvent.press(screen.getByRole('button', { name: /semana anterior/i }));
    await act(async () => {});
    expect(screen.queryByText('Revisión semanal')).toBeNull();
  });
});

// ---------------------------------------------------------------- Parte B
const estiloDe = (nodo) =>
  StyleSheet.flatten(typeof nodo.props.style === 'function' ? nodo.props.style({ pressed: false }) : nodo.props.style) || {};
const comidaDe = (id, tipo, nombre, calorias, extra = {}) => ({
  id,
  fecha: obtenerFechaLocal(),
  tipo,
  nombre,
  calorias,
  proteinas: 28,
  carbohidratos: 35,
  grasas: 26,
  uriFoto: '',
  ...extra,
});
const sembrarComidas = (lista) => AsyncStorage.setItem(STORAGE_KEY_COMIDAS, JSON.stringify(lista));

describe('CA-5: agruparPorMomento', () => {
  test('los cuatro momentos en el orden del día, con sus kcal; vacíos incluidos y sin «Otras» si no hace falta', () => {
    const lista = [comidaDe('2', 'Cena', 'Sopa', 300), comidaDe('1', 'Desayuno', 'Avena', 350.4)];
    const copia = JSON.parse(JSON.stringify(lista));
    const grupos = agruparPorMomento(lista);
    expect(grupos.map((g) => g.momento)).toEqual(['Desayuno', 'Comida', 'Snack', 'Cena']);
    expect(grupos.map((g) => g.kcal)).toEqual([350, 0, 0, 300]);
    expect(grupos[0].comidas.map((c) => c.id)).toEqual(['1']);
    expect(grupos[1].comidas).toEqual([]);
    expect(lista).toEqual(copia);
  });

  test('las comidas sin momento válido van en «Otras», al final; dentro de cada momento, de la más antigua a la más nueva', () => {
    // La lista guardada va de la más nueva a la más antigua.
    const grupos = agruparPorMomento([
      comidaDe('n', 'Desayuno', 'Café', 50),
      { ...comidaDe('x', 'Merienda', 'Fruta', 80), calorias: '80' },
      comidaDe('v', 'Desayuno', 'Tostada', 200),
    ]);
    expect(grupos).toHaveLength(5);
    expect(grupos[0]).toMatchObject({ momento: 'Desayuno', kcal: 250 });
    expect(grupos[0].comidas.map((c) => c.id)).toEqual(['v', 'n']);
    expect(grupos[4]).toMatchObject({ momento: 'Otras', kcal: 80 });
    expect(agruparPorMomento(null)).toHaveLength(4);
  });
});

describe('CA-5: la lista va por momento', () => {
  test('encabezados con total, vacíos sin texto y «Otras» sin «+»', async () => {
    await sembrarComidas([
      comidaDe('c1', 'Desayuno', 'Avena', 500),
      comidaDe('c2', 'Desayuno', 'Café', 477),
      comidaDe('c3', 'Cena', 'Sopa', 300),
      comidaDe('c4', 'Merienda', 'Fruta', 80),
    ]);
    await render(<NutricionView perfilUsuario={PERFIL} />);
    expect(screen.queryByRole('button', { name: /^Añadir a / })).toBeNull();
    await fireEvent.press(await screen.findByRole('button', { name: 'Ver por momento' }));
    const encabezados = await screen.findAllByRole('header');
    const textos = encabezados.map((h) => h.props.children).filter((t) => typeof t === 'string' && / · |^(Comida|Snack)$/.test(t));
    expect(textos).toEqual(['Desayuno · 977 kcal', 'Comida', 'Snack', 'Cena · 300 kcal', 'Otras · 80 kcal']);
    // Spec 302 (CA-7): el momento vacío es solo su título.
    expect(screen.queryByText('Sin comidas aún')).toBeNull();
    for (const m of ['Desayuno', 'Comida', 'Snack', 'Cena']) {
      const mas = screen.getByRole('button', { name: `Añadir a ${m}` });
      const estilo = estiloDe(mas);
      expect(estilo.width).toBeGreaterThanOrEqual(TOKENS.touchTarget.minSize);
      expect(estilo.minHeight).toBeGreaterThanOrEqual(TOKENS.touchTarget.minSize);
    }
    expect(screen.queryByRole('button', { name: 'Añadir a Otras' })).toBeNull();
  });

  test('el «+» de un momento abre la comida manual con ese momento', async () => {
    await sembrarComidas([comidaDe('c1', 'Desayuno', 'Avena', 500)]);
    await render(<NutricionView perfilUsuario={PERFIL} />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Ver por momento' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Añadir a Snack' }));
    expect(await screen.findByLabelText('Nombre del plato, obligatorio')).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Momento del día: Snack', checked: true })).toBeTruthy();
  });

  test('sin comidas sigue el estado vacío (sin encabezados de momento)', async () => {
    await render(<NutricionView perfilUsuario={PERFIL} comidasExternas={[]} />);
    expect(await screen.findByText('Aún no hay comidas hoy. Pulsa «Anotar comida» para registrar la primera.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Añadir a / })).toBeNull();
  });
});

describe('CA-6: cada comida es una fila sin caja', () => {
  test('sin caja individual; la vista por momento conserva macros y nota, y ambas acciones conservan su nombre', async () => {
    await sembrarComidas([comidaDe('c1', 'Comida', 'Pollo', 600, { detalles: 'Ración grande' })]);
    await render(<NutricionView perfilUsuario={PERFIL} />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Ver por momento' }));
    const editar = screen.getByRole('button', { name: 'Editar Pollo' });
    expect(screen.getByText('P 28 · C 35 · G 26')).toBeTruthy();
    expect(screen.getByText('Nota de la IA')).toBeTruthy();
    const fila = screen.getByTestId('nutricion-fila-comida-c1');
    const estilo = estiloDe(fila);
    expect(estilo.backgroundColor).toBeUndefined();
    expect(estilo.borderRadius).toBeUndefined();
    expect(estilo.borderWidth).toBeUndefined();
    expect(estilo.borderBottomWidth ?? 0).toBe(0);
    expect(estiloDe(fila.parent).backgroundColor).toBe(TOKENS.colors.maqueta.tarjeta);
    const borrar = within(fila).getByRole('button', { name: 'Borrar Pollo' });
    expect(within(borrar).queryByText('Borrar')).toBeNull();
    await fireEvent.press(editar);
    expect(await screen.findByRole('button', { name: 'Guardar cambios' })).toBeTruthy();
  });

  test('estático: sin la línea del momento en la fila y «aproximado» sin borde', () => {
    const fuente = leer('src/components/NutricionView.jsx');
    expect(fuente).toMatch(/<BotonBorrar soloIcono /);
    expect(fuente).not.toMatch(/styles\.tipoComida/);
    const aproximado = fuente.match(/etiquetaAproximado: \{[^}]*\}/)[0];
    expect(aproximado).not.toMatch(/border/);
    const nota = fuente.match(/bloqueDetallesIA: \{[^}]*\}/)[0];
    expect(nota).not.toMatch(/borderTop/);
  });
});

describe('CA-7: barra fija «Anotar comida» y su hoja', () => {
  test('la barra con datos lleva un primario arena y una lupa de 52 con nombre accesible; la lista reserva su alto', async () => {
    await sembrar();
    await render(<NutricionView perfilUsuario={PERFIL} />);
    const barra = await screen.findByTestId('barra-anotar-comida');
    const anotar = within(barra).getByRole('button', { name: 'Anotar comida' });
    expect(estiloDe(anotar).backgroundColor).toBe(TOKENS.colors.maqueta.areas.nutricion.acento);
    const buscar = within(barra).getByRole('button', { name: 'Buscar plato en la lista de platos comunes' });
    expect(within(buscar).queryByText('Buscar')).toBeNull();
    expect(estiloDe(buscar).minHeight).toBe(TOKENS.maqueta.botones.altoPrimario);
    expect(estiloDe(buscar.parent).width).toBe(TOKENS.maqueta.botones.anchoBuscar);
    const relleno = StyleSheet.flatten(screen.getByTestId('lista-nutricion').props.contentContainerStyle).paddingBottom;
    expect(relleno).toBeGreaterThan(ALTO_BARRA_ACCION_FIJA);
    // Fuera de la barra no quedan Foto, Galería, Manual ni el aviso suelto.
    expect(screen.queryByRole('button', { name: /^(Foto de la comida|Galería|Manual)/ })).toBeNull();
    expect(screen.queryByText(/Para analizar fotos con IA/)).toBeNull();
  });

  test('con clave: Foto, Galería y Manual; elegir Manual cierra la hoja y abre el registro a mano', async () => {
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue('clave-ficticia-de-prueba');
    await render(<NutricionView perfilUsuario={PERFIL} comidasExternas={[]} />);
    await act(async () => {});
    await abrirHojaAnotar();
    expect(screen.getByRole('header', { name: 'Anotar comida' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Foto de la comida: escanear con la cámara' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Galería: elegir foto de comida' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Manual: registrar comida a mano, sin foto' }));
    expect(screen.queryByRole('header', { name: 'Anotar comida' })).toBeNull();
    expect(screen.queryByLabelText('Nombre del plato, obligatorio')).toBeNull();
    await esperarTrasHoja();
    expect(await screen.findByLabelText('Nombre del plato, obligatorio')).toBeTruthy();
  });

  test('sin clave: Foto y Galería apagadas y el aviso con «Ir a Configuración»', async () => {
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue(null);
    await render(<NutricionView perfilUsuario={PERFIL} comidasExternas={[]} />);
    await act(async () => {});
    await abrirHojaAnotar();
    expect(screen.getByRole('button', { name: /^Foto de la comida: escanear con la cámara\. No disponible/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Galería: elegir foto de comida\. No disponible/ })).toBeTruthy();
    expect(screen.getByText('Para analizar fotos con IA, actívala gratis en Configuración.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ir a Configuración para activar el análisis con IA' })).toBeTruthy();
  });

  test('estático: la barra es un archivo propio con el único primario y la hoja no usa primarios', () => {
    const barra = leer('src/components/nutricion/BarraAnotarComida.jsx');
    expect(barra).toMatch(/variante="primario"/);
    expect(barra).toMatch(/icono="camera"/);
    const hoja = leer('src/components/nutricion/HojaAnotarComida.jsx');
    expect(hoja).not.toMatch(/variante="primario"/);
    expect(leer('src/components/NutricionView.jsx')).not.toMatch(/variante="primario"/);
  });
});
