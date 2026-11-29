/**
 * Spec 099, CA-1: ninguna pantalla, etiqueta ni texto del código habla de rachas, comodines o días seguidos.
 */
import fs from 'fs';
import path from 'path';

const RAIZ = path.resolve('.');
const PATRON = /racha|comod[ií]n|d[ií]as seguidos/i;
// Única excepción: la regla del prompt del consejo diario (RF-7) que le pide a Gemini no mencionarlas.
const EXCEPCION = 'No menciones rachas';

const fuentes = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const ruta = path.join(dir, e.name);
    if (e.isDirectory()) return fuentes(ruta);
    return /\.jsx?$/.test(e.name) ? [ruta] : [];
  });

describe('Sin rachas (Spec 099, CA-1)', () => {
  const archivos = [...fuentes(path.join(RAIZ, 'src')), path.join(RAIZ, 'App.js')];

  it('ningún archivo de src/ ni App.js menciona rachas, comodines ni días seguidos', () => {
    const hallazgos = [];
    const excepciones = [];
    archivos.forEach((archivo) => {
      fs.readFileSync(archivo, 'utf8')
        .split('\n')
        .forEach((linea, i) => {
          const donde = `${path.relative(RAIZ, archivo)}:${i + 1}`;
          if (linea.includes(EXCEPCION)) excepciones.push(path.relative(RAIZ, archivo));
          else if (PATRON.test(linea)) hallazgos.push(donde);
        });
    });
    expect(hallazgos).toEqual([]);
    // La excepción aparece exactamente una vez, en el prompt del consejo diario.
    expect(excepciones).toEqual([path.join('src', 'utils', 'consejoDiario.js')]);
  });

  it('los módulos de rachas ya no existen', () => {
    expect(fs.existsSync(path.join(RAIZ, 'src/utils/rachas.js'))).toBe(false);
    expect(fs.existsSync(path.join(RAIZ, 'src/utils/textosRacha.js'))).toBe(false);
  });
});
