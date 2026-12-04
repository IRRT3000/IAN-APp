/**
 * Spec 309: una sola familia de hojas, iconos con sentido y encabezados iguales.
 * Lectura estática de los archivos (CA-1 a CA-8) y comprobación de los tokens.
 */
import fs from 'fs';
import path from 'path';
import { TOKENS } from '../src/theme/tokens';
import { ICONOS } from '../src/theme/iconos';
import { CATALOGO_OBJETIVOS, PILARES_HERO } from '../src/components/onboarding/base';

const leer = (ruta) => fs.readFileSync(path.resolve(ruta), 'utf8');

// Bloque `nombre: { … }` de una hoja de estilos (llaves equilibradas).
const bloqueEstilo = (codigo, nombre) => {
  const m = new RegExp(`\\n\\s+${nombre}: \\{`).exec(codigo);
  if (!m) return null;
  let i = m.index + m[0].length;
  let nivel = 1;
  while (nivel > 0 && i < codigo.length) {
    if (codigo[i] === '{') nivel += 1;
    if (codigo[i] === '}') nivel -= 1;
    i += 1;
  }
  return codigo.slice(m.index, i);
};

const C = 'src/components/';
// Archivo de la hoja y, si sus estilos viven fuera, el archivo de estilos.
const HOJAS = [
  ['estudio/HojaMetaEstudio.jsx'],
  ['estudio/HojaMateriaCronometro.jsx'],
  ['entrenamientos/ModalCompartirEntreno.jsx'],
  ['entrenamientos/ModalRutinas.jsx'],
  ['entrenamientos/HojaSesionEjercicio.jsx'],
  ['entrenamientos/HojaComoSeHace.jsx'],
  ['entrenamientos/HojaComoVaPlan.jsx'],
  ['entrenamientos/ModalProgresoEjercicio.jsx'],
  ['entrenamientos/HojaOpcionesSerie.jsx'],
  ['entrenamientos/ModalCardio.jsx'],
  ['DetalleSesionEstudioModal.jsx'],
  ['inicio/HojaRegistro.jsx'],
  ['inicio/HojaResumenDia.jsx'],
  ['GestionMateriasModal.jsx'],
  ['ModalAnalisisComida.jsx'],
  ['cambioFisico/renderModalBascula.js', 'cambioFisico/estilosParte2.js'],
  ['cambioFisico/HojaObjetivo.jsx'],
  ['cambioFisico/ModalPesoObjetivo.jsx'],
  ['cambioFisico/ModalAnotarPeso.jsx'],
  ['CalculadoraPesoModal.jsx'],
  ['nutricion/HojaAnadirReciente.jsx', 'nutricion/estilosFormulario.js'],
  ['nutricion/HojaBuscarPlato.jsx', 'nutricion/estilosFormulario.js'],
  ['nutricion/HojaAnotarComida.jsx'],
  ['heatmap/DaySummaryModal.jsx'],
  ['CatalogoEjerciciosModal.jsx'],
  ['base/BotonInfo.jsx'],
  ['base/HojaGlosario.jsx'],
  ['base/DialogoApp.jsx'],
  ['SesionEstudioModal.jsx'],
  ['ModalComidaManual.jsx', 'nutricion/estilosFormulario.js'],
  ['ModalMetaNutricion.jsx', 'nutricion/estilosFormulario.js'],
].map(([archivo, estilos]) => [archivo, estilos || archivo]);

const RE_TITULO = /<Text\b[^>]*accessibilityRole="header"[^>]*aria-level=\{2\}[^>]*>|<Text\b[^>]*aria-level=\{2\}[^>]*accessibilityRole="header"[^>]*>/;

describe('Spec 309 CA-1: un título de hoja', () => {
  test('el token tituloHoja es igual a headline', () => {
    expect(TOKENS.typography.tituloHoja).toEqual(TOKENS.typography.headline);
  });

  test.each(HOJAS)('%s usa tituloHoja con textPrimary', (archivo, estilos) => {
    const codigo = leer(C + archivo);
    const etiqueta = RE_TITULO.exec(codigo);
    expect(etiqueta).not.toBeNull();
    const nombre = /styles\.(\w+)/.exec(etiqueta[0])[1];
    const bloque = bloqueEstilo(leer(C + estilos), nombre);
    expect(bloque).toMatch(/\.\.\.(?:T|TOKENS\.typography)\.tituloHoja\b/);
    expect(bloque).toMatch(/color: (?:C|TOKENS\.colors)\.textPrimary\b/);
  });
});

describe('Spec 309 CA-2: la X a la derecha, de 44 y con nombre «Cerrar»', () => {
  const conX = HOJAS.filter(([archivo]) => /<Feather name="x"/.test(leer(C + archivo)));

  test('las hojas con X son las esperadas', () => {
    expect(conX.length).toBeGreaterThanOrEqual(17);
  });

  test.each(conX)('%s', (archivo, estilos) => {
    const codigo = leer(C + archivo);
    const posTitulo = RE_TITULO.exec(codigo).index;
    const posX = codigo.indexOf('<Feather name="x"');
    expect(posTitulo).toBeLessThan(posX);
    // El pulsable de la X empieza en la última etiqueta `<Tocable`, `<Pressable` o `<Pulsable` antes del icono.
    const antes = codigo.slice(0, posX);
    const inicio = Math.max(antes.lastIndexOf('<Tocable'), antes.lastIndexOf('<Pressable'), antes.lastIndexOf('<Pulsable'));
    const boton = codigo.slice(inicio, posX);
    expect(boton).toMatch(/accessibilityLabel="Cerrar"/);
    const nombre = /style=\{styles\.(\w+)\}/.exec(boton)[1];
    const bloque = bloqueEstilo(leer(C + estilos), nombre);
    expect(bloque).toMatch(/width: TOKENS\.touchTarget\.minSize/);
    expect(bloque).toMatch(/height: TOKENS\.touchTarget\.minSize/);
  });
});

describe('Spec 309 CA-3: mismo sangrado en los modales a pantalla completa', () => {
  test.each([
    ['CatalogoEjerciciosModal.jsx', ['cabecera', 'scrollFiltros', 'listaEjercicios', 'estadoVacio', 'pieVacio']],
    ['SesionEstudioModal.jsx', ['cabeceraModal', 'scrollContent']],
    ['DetalleSesionEstudioModal.jsx', ['cabeceraModal', 'scrollContent']],
    ['GestionMateriasModal.jsx', ['cabecera', 'scrollContent', 'cajaVacia']],
    ['entrenamientos/ModalRutinas.jsx', ['scrollContenido']],
    ['entrenamientos/ModalCardio.jsx', ['scrollContenido']],
  ])('%s usa spacing.md', (archivo, nombres) => {
    const codigo = leer(C + archivo);
    nombres.forEach((nombre) => {
      const bloque = bloqueEstilo(codigo, nombre);
      expect(bloque).toMatch(/padding(?:Horizontal)?: TOKENS\.spacing\.md\b/);
    });
  });
});

describe('Spec 309 CA-4: iconos con sentido', () => {
  const listar = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const ruta = path.join(dir, e.name);
      if (e.isDirectory()) return listar(ruta);
      return /\.jsx?$/.test(e.name) ? [ruta] : [];
    });
  const archivos = listar(path.resolve('src'));

  test('el mapa tiene un icono por concepto', () => {
    expect(ICONOS).toMatchObject({
      calorias: 'zap',
      entreno: 'activity',
      comida: 'coffee',
      agua: 'droplet',
      estudio: 'book-open',
      pesoBaja: 'trending-down',
      pesoSube: 'trending-up',
      pesoNeutro: 'bar-chart-2',
      guardar: 'check',
    });
  });

  test('`zap` solo vive en el mapa (Calorías) y nadie usa `cpu`', () => {
    const conZap = archivos.filter((f) => /['"]zap['"]/.test(fs.readFileSync(f, 'utf8')));
    expect(conZap.map((f) => path.relative(path.resolve('.'), f))).toEqual([path.join('src', 'theme', 'iconos.js')]);
    const conCpu = archivos.filter((f) => /['"]cpu['"]/.test(fs.readFileSync(f, 'utf8')));
    expect(conCpu).toEqual([]);
  });

  test('objetivos y pilar de comida', () => {
    const icono = Object.fromEntries(CATALOGO_OBJETIVOS.map((o) => [o.id, o.icono]));
    expect(icono).toEqual({ Definición: 'trending-down', Volumen: 'trending-up', Mantenimiento: 'minus', Recomposición: 'refresh-cw' });
    expect(PILARES_HERO.find((p) => p.id === 'nutricion').icono).toBe('coffee');
  });

  test('el sexo va sin icono y las acciones de IA llevan el destello', () => {
    const sexo = leer(C + 'onboarding/renderPasoSexo.js');
    expect(sexo).not.toMatch(/'shield'|'award'/);
    expect(leer(C + 'entrenamientos/TarjetaAnalisisSesion.jsx')).toMatch(/iconoNodo=\{<DestelloIA \/>\}/);
    expect(leer(C + 'ModalAnalisisComida.jsx')).toMatch(/<DestelloIA/);
    expect(leer(C + 'ModalComidaManual.jsx')).toMatch(/<DestelloIA/);
    expect(leer(C + 'onboarding/renderPaso4Objetivo.js')).toMatch(/<DestelloIA/);
    expect(leer(C + 'OnboardingBienvenidaModal.jsx')).toMatch(/esUltimoDelFlujo \? ICONOS\.guardar/);
    expect(leer('src/utils/recordatoriosHabito.js')).toMatch(/icono: ICONOS\.entreno/);
  });
});

describe('Spec 309 CA-5: encabezados de Ajustes iguales', () => {
  test('«Por hábito» usa EncabezadoSeccion', () => {
    const codigo = leer(C + 'configuracion/SeccionRecordatoriosHabito.jsx');
    expect(codigo.match(/<EncabezadoSeccion etiqueta="Por hábito" \/>/g)).toHaveLength(2);
    expect(codigo).not.toMatch(/<Text[^>]*>Por hábito<\/Text>/);
  });

  test('las cabeceras plegables tienen el texto de EncabezadoSeccion y el placeholder es corto', () => {
    const panel = leer(C + 'PanelConfiguracionLateral.jsx');
    expect(bloqueEstilo(panel, 'tituloCabeceraGemini')).toMatch(/\.\.\.TOKENS\.typography\.label, color: TOKENS\.colors\.textMuted/);
    expect(leer(C + 'base/EncabezadoSeccion.jsx')).toMatch(/etiqueta: \{ \.\.\.TOKENS\.typography\.label, color: TOKENS\.colors\.textMuted/);
    expect(panel).toMatch(/'Pega tu clave'/);
    expect(panel).not.toMatch(/Pega aquí tu clave de Google AI Studio/);
  });

  test('«Exportar» y «Restaurar» tienen la misma variante', () => {
    const codigo = leer(C + 'SeccionRespaldo.jsx');
    expect(codigo.match(/style=\{\[styles\.boton, styles\.botonSecundario,/g)).toHaveLength(2);
    expect(codigo).not.toMatch(/botonPrimario/);
  });
});

describe('Spec 309 CA-6 a CA-8', () => {
  test('CA-6: Estudio sin el salto de 4 px', () => {
    const codigo = leer(C + 'EstudioView.jsx');
    expect(codigo).not.toMatch(/paddingTop: 4\b/);
    expect(codigo).toMatch(/<EncabezadoPantalla\s+sinInsetSuperior/);
  });

  test('CA-7: los pasos de fecha, antigüedad y objetivo avisan por qué no avanzan', () => {
    const codigo = leer(C + 'onboarding/useAccionesOnboarding.js');
    expect(codigo).toMatch(/escena === PASO_NACIMIENTO[\s\S]*?return fallar\(fecha\.mensaje/);
    expect(codigo).toMatch(/escena === PASO_EXPERIENCIA[\s\S]*?return fallar\(inicio\.mensaje/);
    expect(codigo).toMatch(/escena === PASO_OBJETIVO && !OBJETIVOS_PERFIL_VALIDOS\.includes\(objetivo\)\) \{\s*return fallar\(/);
    // El botón «Continuar» solo se apaga mientras guarda.
    expect(leer(C + 'OnboardingBienvenidaModal.jsx')).toMatch(/disabled=\{guardando\}/);
  });

  test('CA-8: pista clara y serie hecha con check sobre salvia', () => {
    const codigo = leer(C + 'LiveModeModal.jsx');
    expect(codigo).toMatch(/Toca el número de la serie \(1, 2, 3…\) al terminarla/);
    expect(codigo).toMatch(/hecha && !esInvalida \? \(\s*<Feather name="check" size=\{16\} color=\{TOKENS\.colors\.onAccent\} \/>/);
    expect(bloqueEstilo(codigo, 'circuloSerieHecha')).toMatch(/TOKENS\.colors\.accent\b/);
  });
});
