/**
 * Spec 165 (CA-5): tipografía con jerarquía.
 * - `fontSize` nunca es un número literal (tampoco en una rama de `?:` o `&&`/`||`): viene de
 *   `TOKENS.fontSize`/`TOKENS.typography`, de una variable o de un cálculo.
 * - `fontWeight` solo vale '400', '600' o '700', o es una referencia a `TOKENS.*`.
 * Alcance: `src/components`, `src/theme` y los utils que fijan estilos de texto.
 */
import fs from 'fs';
import path from 'path';
import { parse } from '@babel/parser';
import { TOKENS } from '../src/theme/tokens';

const PESOS = new Set(['400', '600', '700']);
const UTILS = [path.join('src', 'utils', 'barraPestanas.js'), path.join('src', 'utils', 'filaMinutos.js')];

const listar = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const ruta = path.join(dir, e.name);
    if (e.isDirectory()) return listar(ruta);
    return /\.jsx?$/.test(e.name) ? [ruta] : [];
  });

const recorrer = (nodo, visitar) => {
  if (!nodo || typeof nodo.type !== 'string') return;
  visitar(nodo);
  for (const clave of Object.keys(nodo)) {
    if (clave === 'loc' || clave === 'start' || clave === 'end') continue;
    const valor = nodo[clave];
    if (Array.isArray(valor)) valor.forEach((v) => recorrer(v, visitar));
    else if (valor && typeof valor.type === 'string') recorrer(valor, visitar);
  }
};

/** Literales numéricos que el valor puede tomar tal cual (sin cálculo de por medio). */
const literales = (expr) => {
  if (!expr) return [];
  if (expr.type === 'NumericLiteral') return [expr.value];
  if (expr.type === 'ConditionalExpression') return [...literales(expr.consequent), ...literales(expr.alternate)];
  if (expr.type === 'LogicalExpression') return [...literales(expr.left), ...literales(expr.right)];
  return [];
};

const raiz = (expr) => {
  let n = expr;
  while (n && n.type === 'MemberExpression') n = n.object;
  return n && n.type === 'Identifier' ? n.name : null;
};

const pesoValido = (expr) => {
  if (!expr) return false;
  if (expr.type === 'StringLiteral') return PESOS.has(expr.value);
  if (expr.type === 'MemberExpression') return raiz(expr) === 'TOKENS';
  if (expr.type === 'ConditionalExpression') return pesoValido(expr.consequent) && pesoValido(expr.alternate);
  return false;
};

const analizar = (ruta) => {
  const codigo = fs.readFileSync(ruta, 'utf8');
  const ast = parse(codigo, { sourceType: 'module', plugins: ['jsx'] });
  const infracciones = [];
  recorrer(ast, (n) => {
    if (n.type !== 'ObjectProperty' || n.computed) return;
    const clave = n.key.type === 'Identifier' ? n.key.name : n.key.value;
    const linea = n.loc.start.line;
    if (clave === 'fontSize') {
      const nums = literales(n.value);
      if (nums.length) infracciones.push(`línea ${linea}: fontSize ${nums.join('/')}`);
    }
    if (clave === 'fontWeight' && !pesoValido(n.value)) {
      infracciones.push(`línea ${linea}: fontWeight ${codigo.slice(n.value.start, n.value.end)}`);
    }
  });
  return infracciones;
};

describe('Spec 165 — escala de tamaños (CA-1)', () => {
  test('TOKENS.fontSize tiene los 8 pasos', () => {
    expect(TOKENS.fontSize).toEqual({ xs: 12, sm: 13, md: 14, base: 16, lg: 17, xl: 22, xxl: 28, display: 34 });
  });

  test('los pasos coinciden con la escala typography', () => {
    const T = TOKENS.typography;
    const F = TOKENS.fontSize;
    expect(T.display.fontSize).toBe(F.display);
    expect(T.title1.fontSize).toBe(F.xxl);
    expect(T.title2.fontSize).toBe(F.xl);
    expect(T.headline.fontSize).toBe(F.lg);
    expect(T.body.fontSize).toBe(F.base);
    expect(T.callout.fontSize).toBe(F.md);
    expect(T.caption.fontSize).toBe(F.xs);
    expect(T.label.fontSize).toBe(F.sm);
  });

  test('typography solo usa pesos 400, 600 y 700 (CA-3)', () => {
    Object.entries(TOKENS.typography).forEach(([nombre, estilo]) => {
      expect([nombre, PESOS.has(estilo.fontWeight)]).toEqual([nombre, true]);
    });
  });
});

describe('Spec 165 — sin tamaños literales ni pesos fuera de escala (CA-2, CA-3, CA-5)', () => {
  const archivos = [...listar(path.join('src', 'components')), ...listar(path.join('src', 'theme')), ...UTILS];
  test.each(archivos.map((a) => [a.split(path.sep).join('/')]))('%s', (archivo) => {
    expect(analizar(archivo)).toEqual([]);
  });
});
