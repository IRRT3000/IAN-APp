/**
 * Spec 109 (CA-1, RF-3): gestor de teclado web en grupos de radios, pestañas y mapa de calor.
 * DOM construido a mano con `new JSDOM` (el docblock de entorno falla con jest-expo; plan B2).
 */
const { JSDOM } = require('jsdom');
const { instalarTecladoGrupos, sincronizarItinerante, sincronizarMapas } = require('../src/utils/tecladoGrupos');

let dom;
let doc;
let quitar;

function montar(html) {
  dom = new JSDOM(`<!doctype html><html><body>${html}</body></html>`, { pretendToBeVisual: true });
  doc = dom.window.document;
  quitar = instalarTecladoGrupos(doc);
}

afterEach(() => {
  if (quitar) quitar();
  quitar = null;
  if (dom) dom.window.close();
});

function tecla(el, key, extra = {}) {
  const ev = new dom.window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...extra });
  el.dispatchEvent(ev);
  return ev;
}

const esperar = (ms = 50) => new Promise((r) => setTimeout(r, ms));
const $ = (sel) => doc.querySelector(sel);
const clics = (ids) => {
  const registro = [];
  ids.forEach((id) => doc.getElementById(id).addEventListener('click', () => registro.push(id)));
  return registro;
};

const GRUPO_3 = `
  <div role="radiogroup" aria-label="Opciones">
    <div id="r1" role="radio" aria-checked="true" tabindex="0">1</div>
    <div id="r2" role="radio" aria-checked="false" tabindex="0">2</div>
    <div id="r3" role="radio" aria-checked="false" tabindex="0">3</div>
  </div>`;

describe('grupos de radios (CA-1)', () => {
  test('flecha derecha desde el 1 enfoca el 2 y le hace clic', () => {
    montar(GRUPO_3);
    const registro = clics(['r1', 'r2', 'r3']);
    $('#r1').focus();
    const ev = tecla($('#r1'), 'ArrowRight');
    expect(ev.defaultPrevented).toBe(true);
    expect(doc.activeElement.id).toBe('r2');
    expect(registro).toEqual(['r2']);
  });

  test('Fin va al 3 e Inicio al 1 (sin clic en el que ya está marcado)', () => {
    montar(GRUPO_3);
    const registro = clics(['r1', 'r2', 'r3']);
    $('#r1').focus();
    tecla($('#r1'), 'End');
    expect(doc.activeElement.id).toBe('r3');
    tecla($('#r3'), 'Home');
    expect(doc.activeElement.id).toBe('r1');
    // r1 está marcado: moverse a él no lo vuelve a activar (I5).
    expect(registro).toEqual(['r3']);
  });

  test('desde el 3, derecha vuelve al 1; desde el 1, arriba va al 3', () => {
    montar(GRUPO_3);
    $('#r3').focus();
    tecla($('#r3'), 'ArrowRight');
    expect(doc.activeElement.id).toBe('r1');
    tecla($('#r1'), 'ArrowUp');
    expect(doc.activeElement.id).toBe('r3');
    tecla($('#r3'), 'ArrowDown');
    expect(doc.activeElement.id).toBe('r1');
  });

  test('Espacio hace clic en el radio con foco; Enter no se toca', () => {
    montar(GRUPO_3);
    const registro = clics(['r1', 'r2', 'r3']);
    $('#r2').focus();
    const ev = tecla($('#r2'), ' ');
    expect(ev.defaultPrevented).toBe(true);
    expect(registro).toEqual(['r2']);
    const enter = tecla($('#r2'), 'Enter');
    expect(enter.defaultPrevented).toBe(false);
    expect(registro).toEqual(['r2']);
  });

  test('un radio de un grupo anidado no cuenta, y los deshabilitados se saltan', () => {
    montar(`
      <div role="radiogroup" id="ext">
        <div id="a" role="radio" aria-checked="true" tabindex="0">a</div>
        <div role="radiogroup" id="int">
          <div id="x" role="radio" aria-checked="false" tabindex="0">x</div>
        </div>
        <div id="b" role="radio" aria-checked="false" aria-disabled="true" tabindex="0">b</div>
        <div id="c" role="radio" aria-checked="false" tabindex="0">c</div>
      </div>`);
    $('#a').focus();
    tecla($('#a'), 'ArrowRight');
    expect(doc.activeElement.id).toBe('c');
    tecla($('#c'), 'ArrowRight');
    expect(doc.activeElement.id).toBe('a');
    // Dentro del grupo anidado, el único miembro es x: la flecha no sale de él.
    $('#x').focus();
    tecla($('#x'), 'ArrowRight');
    expect(doc.activeElement.id).toBe('x');
  });

  test('el foco itinerante pone tabindex 0 solo en el marcado (o en el primero)', () => {
    montar(`
      ${GRUPO_3}
      <div role="radiogroup"><div id="s1" role="radio" aria-checked="false"></div><div id="s2" role="radio" aria-checked="false"></div></div>`);
    expect(['r1', 'r2', 'r3'].map((id) => doc.getElementById(id).getAttribute('tabindex'))).toEqual(['0', '-1', '-1']);
    expect(['s1', 's2'].map((id) => doc.getElementById(id).getAttribute('tabindex'))).toEqual(['0', '-1']);
  });

  test('el observador mueve el tabindex al cambiar aria-checked y al montar grupos nuevos', async () => {
    montar(GRUPO_3);
    $('#r1').setAttribute('aria-checked', 'false');
    $('#r3').setAttribute('aria-checked', 'true');
    await esperar();
    expect(['r1', 'r2', 'r3'].map((id) => doc.getElementById(id).getAttribute('tabindex'))).toEqual(['-1', '-1', '0']);

    const nuevo = doc.createElement('div');
    nuevo.innerHTML = '<div role="radiogroup"><div id="n1" role="radio" aria-checked="false" tabindex="0"></div><div id="n2" role="radio" aria-checked="true" tabindex="0"></div></div>';
    doc.body.appendChild(nuevo);
    await esperar();
    expect($('#n1').getAttribute('tabindex')).toBe('-1');
    expect($('#n2').getAttribute('tabindex')).toBe('0');
  });

  test('ignora eventos con modificadores, ya tratados o en composición (I4)', () => {
    montar(GRUPO_3);
    $('#r1').focus();
    tecla($('#r1'), 'ArrowRight', { shiftKey: true });
    tecla($('#r1'), 'ArrowRight', { ctrlKey: true });
    tecla($('#r1'), 'ArrowRight', { isComposing: true });
    expect(doc.activeElement.id).toBe('r1');
  });

  test('quitar el gestor deja de tratar las flechas', () => {
    montar(GRUPO_3);
    quitar();
    quitar = null;
    $('#r1').focus();
    tecla($('#r1'), 'ArrowRight');
    expect(doc.activeElement.id).toBe('r1');
  });
});

describe('pestañas (M11)', () => {
  const BARRA = `
    <div role="tablist" aria-orientation="horizontal">
      <div id="t1" role="tab" aria-selected="true" tabindex="0">Inicio</div>
      <div id="t2" role="tab" aria-selected="false" tabindex="0">Entrenos</div>
    </div>`;

  test('derecha pasa a la siguiente pestaña y la activa', () => {
    montar(BARRA);
    const registro = clics(['t1', 't2']);
    $('#t1').focus();
    tecla($('#t1'), 'ArrowRight');
    expect(doc.activeElement.id).toBe('t2');
    expect(registro).toEqual(['t2']);
  });

  test('arriba y abajo no se capturan; Espacio tampoco en una pestaña', () => {
    montar(BARRA);
    const registro = clics(['t1', 't2']);
    $('#t1').focus();
    expect(tecla($('#t1'), 'ArrowDown').defaultPrevented).toBe(false);
    expect(tecla($('#t1'), 'ArrowUp').defaultPrevented).toBe(false);
    expect(tecla($('#t1'), ' ').defaultPrevented).toBe(false);
    expect(doc.activeElement.id).toBe('t1');
    expect(registro).toEqual([]);
  });
});

/** Rejilla de un mes: celdas `role="button"` con `data-fecha` (los futuros, `aria-disabled`). */
function mes(anio, mesNum, dias, { hoy, desdeFuturo } = {}) {
  const celdas = [];
  for (let d = 1; d <= dias; d += 1) {
    const f = `${anio}-${String(mesNum).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const futuro = desdeFuturo && f >= desdeFuturo;
    celdas.push(
      `<div role="button" data-fecha="${f}"${f === hoy ? ' data-hoy="1"' : ''}${futuro ? ' aria-disabled="true" tabindex="-1"' : ' tabindex="0"'}>${d}</div>`
    );
  }
  return `<div role="group" data-rejilla-fechas="mes">${celdas.join('')}</div>`;
}
const celda = (f) => doc.querySelector(`[data-fecha="${f}"]`);

describe('mapa de calor (RF-3)', () => {
  const MAPA = () =>
    `<div data-mapa-calor="1">${mes(2026, 10, 31)}${mes(2026, 11, 30, { hoy: '2026-11-29', desdeFuturo: '2026-11-30' })}</div>`;

  test('una sola parada: tabindex 0 solo en hoy', () => {
    montar(MAPA());
    const ceros = Array.from(doc.querySelectorAll('[data-fecha]')).filter((c) => c.getAttribute('tabindex') === '0');
    expect(ceros.map((c) => c.getAttribute('data-fecha'))).toEqual(['2026-11-29']);
  });

  test('sin hoy, la última no futura', () => {
    montar(`<div data-mapa-calor="1">${mes(2026, 11, 30, { desdeFuturo: '2026-11-20' })}</div>`);
    expect(celda('2026-11-19').getAttribute('tabindex')).toBe('0');
    expect(celda('2026-11-20').getAttribute('tabindex')).toBe('-1');
  });

  test('izquierda enfoca ayer, arriba hace 7 días; solo mueve el foco, sin clic', () => {
    montar(MAPA());
    const registro = [];
    doc.querySelectorAll('[data-fecha]').forEach((c) => c.addEventListener('click', () => registro.push(c.getAttribute('data-fecha'))));
    celda('2026-11-29').focus();
    tecla(celda('2026-11-29'), 'ArrowLeft');
    expect(doc.activeElement.getAttribute('data-fecha')).toBe('2026-11-28');
    tecla(celda('2026-11-28'), 'ArrowUp');
    expect(doc.activeElement.getAttribute('data-fecha')).toBe('2026-11-21');
    expect(registro).toEqual([]);
    // I6: la parada de Tab sigue al foco.
    expect(celda('2026-11-21').getAttribute('tabindex')).toBe('0');
    expect(celda('2026-11-29').getAttribute('tabindex')).toBe('-1');
  });

  test('arriba desde el día 3 cruza al mes anterior; un futuro deshabilitado se enfoca', () => {
    montar(MAPA());
    celda('2026-11-03').focus();
    tecla(celda('2026-11-03'), 'ArrowUp');
    expect(doc.activeElement.getAttribute('data-fecha')).toBe('2026-10-27');
    celda('2026-11-29').focus();
    tecla(celda('2026-11-29'), 'ArrowRight');
    expect(doc.activeElement.getAttribute('data-fecha')).toBe('2026-11-30');
  });

  test('Inicio y Fin van al primer y último día del mismo mes; sin destino no se mueve', () => {
    montar(MAPA());
    celda('2026-11-15').focus();
    tecla(celda('2026-11-15'), 'Home');
    expect(doc.activeElement.getAttribute('data-fecha')).toBe('2026-11-01');
    tecla(celda('2026-11-01'), 'End');
    expect(doc.activeElement.getAttribute('data-fecha')).toBe('2026-11-30');
    // Abajo desde el 30 de noviembre: el 7 de diciembre no existe.
    tecla(celda('2026-11-30'), 'ArrowDown');
    expect(doc.activeElement.getAttribute('data-fecha')).toBe('2026-11-30');
  });

  test('un futuro pintado como <button disabled> pierde solo el disabled nativo y admite foco', () => {
    montar(`<div data-mapa-calor="1"><div data-rejilla-fechas="mes">
      <button id="h" data-fecha="2026-11-29" data-hoy="1">29</button>
      <button id="f" data-fecha="2026-11-30" aria-disabled="true" disabled>30</button>
    </div></div>`);
    const futuro = doc.getElementById('f');
    expect(futuro.hasAttribute('disabled')).toBe(false);
    expect(futuro.getAttribute('aria-disabled')).toBe('true');
    expect(futuro.getAttribute('tabindex')).toBe('-1');
    doc.getElementById('h').focus();
    tecla(doc.getElementById('h'), 'ArrowRight');
    expect(doc.activeElement.id).toBe('f');
  });

  test('Enter y Espacio en un día no los trata el gestor (B1: RNW los activa)', () => {
    montar(MAPA());
    celda('2026-11-29').focus();
    expect(tecla(celda('2026-11-29'), 'Enter').defaultPrevented).toBe(false);
    expect(tecla(celda('2026-11-29'), ' ').defaultPrevented).toBe(false);
  });

  test('si la celda recordada se desmonta, la parada vuelve a hoy', async () => {
    montar(MAPA());
    celda('2026-10-10').focus();
    expect(celda('2026-10-10').getAttribute('tabindex')).toBe('0');
    celda('2026-10-10').remove();
    sincronizarMapas(doc.body);
    expect(celda('2026-11-29').getAttribute('tabindex')).toBe('0');
    // Sin efecto fuera de un mapa.
    expect(() => sincronizarItinerante(null)).not.toThrow();
  });
});
