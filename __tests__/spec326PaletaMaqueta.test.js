import { TOKENS, PALETA_CLARA, aplicarTema, temaActivo } from '../src/theme/tokens';
import { contraste } from '../src/utils/contraste';

const temas = [
  ['oscuro', TOKENS.colors.maqueta, {
    neutros: ['#000000', '#212220', '#FAF8F2', '#C3C1BA', '#171815', '#41423F', '#161715', '#424440'],
    areas: [
      ['inicio', '#8CCBA5', '#2D4135'], ['entrenos', '#ECA799', '#4C3531'],
      ['nutricion', '#E3AF82', '#49382A'], ['agua', '#79C8E0', '#274048'],
      ['estudio', '#C8ADE6', '#40374A'], ['animo', '#CDBA7A', '#423C27'],
      ['sueno', '#9EBBF2', '#333C4D'], ['fisico', '#AFC488', '#383F2C'],
    ],
    mapa: ['#353734', '#545E53', '#748B75', '#95B89A', '#C1EBC7'],
    macros: ['#8DC8AD', '#93A7AA', '#BE9C8E'],
    pistasAnillos: ['#414440', '#656963'],
    brilloMetaAgua: '#79C8E066',
  }],
  ['claro', PALETA_CLARA.maqueta, {
    neutros: ['#F4F3EF', '#FFFFFF', '#232420', '#595B54', '#FFFFFF', '#DEDFD9', '#FFFFFF', '#DEDFD9'],
    areas: [
      ['inicio', '#2C6043', '#D7E1DB'], ['entrenos', '#78433A', '#E5DBDA'],
      ['nutricion', '#714A25', '#E4DDD6'], ['agua', '#125D70', '#D2E0E4'],
      ['estudio', '#5E4975', '#E0DCE5'], ['animo', '#62531C', '#E1DED4'],
      ['sueno', '#3E537E', '#DADEE6'], ['fisico', '#4B5B2A', '#DDE0D7'],
    ],
    mapa: ['#EEEFEB', '#C9D9C9', '#94B299', '#588165', '#2C553A'],
    macros: ['#32665B', '#4A6A6F', '#8C5A47'],
    pistasAnillos: ['#E4E6E2', '#B7BCB5'],
    brilloMetaAgua: '#4387A955',
  }],
];

function mezclarSRGB(color, fondo, proporcion) {
  const canales = [1, 3, 5].map((inicio) => {
    const a = parseInt(color.slice(inicio, inicio + 2), 16);
    const b = parseInt(fondo.slice(inicio, inicio + 2), 16);
    return Math.round(a * proporcion + b * (1 - proporcion)).toString(16).padStart(2, '0');
  });
  return `#${canales.join('')}`.toUpperCase();
}

describe.each(temas)('tema %s', (_nombre, paleta, referencia) => {
  const { areas, fondo, tarjeta, tinta, tintaSecundaria, tintaSobreAcento, botonSecundario, barraPestanas, pista, mapa, macros, anillos } = paleta;
  const acentos = Object.entries(areas);

  test('CA-1: reproduce los neutros, tonos, picos, mapa y barras de la maqueta', () => {
    expect([fondo, tarjeta, tinta, tintaSecundaria, tintaSobreAcento, botonSecundario, barraPestanas, pista]).toEqual(referencia.neutros);
    expect(acentos.map(([area, { acento, pico }]) => [area, acento, pico])).toEqual(referencia.areas);
    expect(mapa.niveles.map((nivel) => nivel.fondo)).toEqual(referencia.mapa);
    expect([macros.proteina, macros.carbohidratos, macros.grasa]).toEqual(referencia.macros);
    expect([anillos.pista, anillos.pistaVacia]).toEqual(referencia.pistasAnillos);
    expect(paleta.brilloMetaAgua).toBe(referencia.brilloMetaAgua);
  });

  test.each(acentos)('CA-2: %s cumple en texto, controles activos e iconos', (_area, { acento, pico, iconoAnillo }) => {
    [fondo, tarjeta, pico, barraPestanas].forEach((superficie) => {
      expect(contraste(acento, superficie)).toBeGreaterThanOrEqual(4.5);
    });
    expect(contraste(tintaSobreAcento, acento)).toBeGreaterThanOrEqual(4.5);

    const { opacidad } = TOKENS.maqueta.halo;
    expect(contraste(acento, mezclarSRGB(acento, barraPestanas, opacidad))).toBeGreaterThanOrEqual(3);
    expect(contraste(acento, mezclarSRGB(acento, tarjeta, opacidad))).toBeGreaterThanOrEqual(3);
    expect(iconoAnillo).toBe(mezclarSRGB(acento, tinta, 0.74));
    expect(contraste(iconoAnillo, tarjeta)).toBeGreaterThanOrEqual(3);
    expect(contraste(acento, anillos.pista)).toBeGreaterThanOrEqual(3);
  });

  test.each([fondo, tarjeta, botonSecundario, barraPestanas, ...acentos.map(([, area]) => area.pico)])(
    'CA-2: tintas principal y secundaria sobre %s',
    (superficie) => {
      expect(contraste(tinta, superficie)).toBeGreaterThanOrEqual(4.5);
      expect(contraste(tintaSecundaria, superficie)).toBeGreaterThanOrEqual(4.5);
    }
  );

  test.each(Object.entries({ calorias: areas.nutricion.acento, agua: areas.agua.acento, ...macros }))(
    'CA-2: la gráfica de %s contrasta con su pista y su tarjeta',
    (_dato, color) => {
      expect(contraste(color, pista)).toBeGreaterThanOrEqual(3);
      expect(contraste(color, tarjeta)).toBeGreaterThanOrEqual(3);
    }
  );

  test.each(mapa.niveles)('CA-2: números legibles sobre $fondoCelda tras desaturar', ({ fondoCelda, tintaCelda }) => {
    expect(contraste(tintaCelda, fondoCelda)).toBeGreaterThanOrEqual(4.5);
  });

  test('CA-2: el contorno del día elegido contrasta con la tarjeta que lo rodea', () => {
    expect(contraste(mapa.contorno, tarjeta)).toBeGreaterThanOrEqual(3);
  });
});

test('CA-1: conserva las medidas compartidas del CSS', () => {
  expect(TOKENS.maqueta).toMatchObject({
    resplandor: { centroX: 0.21, centroY: 0, radioX: 510, radioY: 365 },
    pantalla: { margenHorizontal: 18, margenSuperior: 30 },
    tarjeta: { radio: 21, relleno: 18, separacion: 16, borde: 0 },
    botones: { radio: 13, altoPrimario: 52, altoSecundario: 45, anchoRapido: 168, anchoBuscar: 52 },
    pestanas: { anchoIndicador: 54, radioIndicador: 22, icono: 22 },
    anillos: { diametro: 72, radio: 32, icono: 25, trazoEnCurso: 4.5, trazoMeta: 5.5, trazoVacio: 3 },
    mapa: { columnas: 7, altoCelda: 24, anchoContorno: 2, separacionContorno: 1 },
    semana: { separacion: 4, radio: 14 },
    rango: { margenSuperior: 24, margenHorizontal: 6 },
    barras: { altoCalorias: 9, altoAgua: 9, altoMacro: 6 },
    halo: { diametro: 70, icono: 35, opacidad: 0.14 },
    vacio: { rellenoVertical: 24, rellenoHorizontal: 20 },
    tipografia: { titulo: 32, cifra: 44, cifraMacro: 25, tituloVacio: 24 },
  });
});

test('CA-1: aplicarTema publica la paleta clara a través de la API existente', () => {
  const colores = TOKENS.colors;
  const medidas = TOKENS.maqueta;
  expect(temaActivo()).toBe('oscuro');
  expect(colores.maqueta).toBe(temas[0][1]);
  expect(aplicarTema('claro')).toBe('claro');
  expect(TOKENS.colors).toBe(colores);
  expect(colores.maqueta).toEqual(PALETA_CLARA.maqueta);
  expect(TOKENS.maqueta).toBe(medidas);
});
