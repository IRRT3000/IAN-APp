/**
 * Escala de 4 pt (Spec 056, CA-1).
 * En estos archivos toda propiedad de espaciado con valor numérico literal debe valer
 * 0, 1, 2 (ajuste óptico) o un múltiplo de 4. Los comentarios se quitan antes de buscar.
 */
import fs from 'fs';
import path from 'path';

const ARCHIVOS = [
  'src/components/PanelConfiguracionLateral.jsx',
  'src/components/onboarding/estilosParte1.js',
  'src/components/onboarding/estilosParte2.js',
  'src/components/onboarding/estilosParte3.js',
  'src/components/cambioFisico/estilosParte2.js',
  'src/components/entrenamientos/NotaEjercicio.jsx', // Spec 062
  'src/components/nutricion/TarjetaAgua.jsx', // Spec 063
  'src/components/configuracion/SeccionRecordatorios.jsx', // Spec 087
  'src/components/entrenamientos/ModalCardio.jsx', // Spec 097
  'src/components/entrenamientos/TarjetaCardio.jsx', // Spec 097
  'src/components/base/DialogoApp.jsx', // Spec 096
  'src/components/estudio/BarraCronometroEstudio.jsx', // Spec 100
  'src/components/entrenamientos/TarjetaRutina.jsx', // Spec 101
  'src/components/entrenamientos/EditorRutina.jsx', // Spec 101
  'src/components/entrenamientos/ModalRutinas.jsx', // Spec 101
];

// Excepciones justificadas por altura fija ('archivo:propiedad:valor' → motivo).
// Hoy no hay ninguna: ningún bloque con `height` fijo tenía relleno vertical fuera de escala.
const EXCEPCIONES = {};

// Tabla de conversión de la Spec 056 (RF-1 y cambio B1 del plan).
const CONVERSION = { 3: 4, 5: 4, 6: 8, 7: 8, 10: 12, 14: 16, 15: 16, 18: 20, 22: 24, 26: 28, 30: 32 };

const quitarComentarios = (texto) => texto.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

const PROPIEDAD = /\b((?:margin|padding)[A-Za-z]*|gap|rowGap|columnGap):\s*(-?\d+(?:\.\d+)?)(?=\s*(?:,|\}|$))/gm;

const enEscala = (valor) => valor === 0 || valor === 1 || valor === 2 || (Number.isInteger(valor) && valor % 4 === 0);

describe('Escala de 4 pt (Spec 056)', () => {
  test('la tabla de conversión solo produce valores en escala', () => {
    Object.values(CONVERSION).forEach((v) => expect(enEscala(v)).toBe(true));
  });

  test('quitarComentarios elimina // y /* */ pero conserva URLs', () => {
    const texto = "a: 1, // padding: 10\n/* margin: 6 */ b: 'http://x'";
    expect(quitarComentarios(texto)).not.toMatch(/padding: 10|margin: 6/);
    expect(quitarComentarios(texto)).toContain('http://x');
  });

  test.each(ARCHIVOS)('%s solo usa 0, 1, 2 o múltiplos de 4', (relativo) => {
    const texto = quitarComentarios(fs.readFileSync(path.resolve(relativo), 'utf8'));
    const fuera = [];
    for (const [, propiedad, crudo] of texto.matchAll(PROPIEDAD)) {
      const valor = Math.abs(Number(crudo));
      if (!enEscala(valor) && !EXCEPCIONES[`${relativo}:${propiedad}:${crudo}`]) {
        fuera.push(`${propiedad}: ${crudo}${CONVERSION[valor] ? ` (usar ${CONVERSION[valor]})` : ''}`);
      }
    }
    expect(fuera).toEqual([]);
  });
});
