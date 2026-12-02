/** Spec 250: la IA sin clave, en palabras simples. */
import '../test-utils/setupComponentes';
import { MENSAJE_SIN_CLAVE_IA, NOTA_SIN_CLAVE_IA, SUFIJO_ACCESIBLE_SIN_CLAVE, TITULO_SIN_CLAVE_IA, etiquetaSinClave } from '../src/utils/textosIA';
import { MENSAJE_SIN_CLAVE } from '../src/components/nutricion/useExigirClave';

test('CA-1, CA-2, CA-3 y CA-5: textos sin «Gemini» ni «clave gratuita de Google»', () => {
  expect(TITULO_SIN_CLAVE_IA).toBe('Activa la IA de IXN');
  expect(NOTA_SIN_CLAVE_IA).toBe('Actívala gratis en Configuración');
  expect(etiquetaSinClave('Foto')).toBe('Foto. No disponible: activa la IA gratis en Configuración.');
  [TITULO_SIN_CLAVE_IA, MENSAJE_SIN_CLAVE_IA, NOTA_SIN_CLAVE_IA, SUFIJO_ACCESIBLE_SIN_CLAVE, MENSAJE_SIN_CLAVE].forEach((t) => {
    expect(t).not.toMatch(/Gemini|clave gratuita de Google/);
  });
  expect(MENSAJE_SIN_CLAVE).toMatch(/actívala gratis en Configuración/);
});
