/**
 * Spec 161: menos etiquetas. CA-1 (token `label` en forma de oración), CA-2 (sin mayúsculas forzadas a mano)
 * y CA-3 (la sugerencia de Inicio es el encabezado, sin etiqueta «Siguiente acción»).
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { TOKENS } from '../src/theme/tokens';
import TarjetaSiguienteAccion from '../src/components/inicio/TarjetaSiguienteAccion';

const listar = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const ruta = path.join(dir, e.name);
    if (e.isDirectory()) return listar(ruta);
    return /\.(js|jsx)$/.test(e.name) ? [ruta] : [];
  });

describe('Spec 161', () => {
  test('CA-1: typography.label 13 px, peso 600, sin mayúsculas ni espaciado', () => {
    const label = TOKENS.typography.label;
    expect(label.fontSize).toBe(13);
    expect(label.fontWeight).toBe('600');
    expect(label.letterSpacing).toBe(0);
    expect(label.textTransform).toBeUndefined();
  });

  test('CA-2: ningún estilo de src fuerza mayúsculas', () => {
    const conMayusculas = listar(path.resolve('src')).filter((f) =>
      /textTransform:\s*['"]uppercase['"]/.test(fs.readFileSync(f, 'utf8')),
    );
    expect(conMayusculas).toEqual([]);
  });

  test('CA-3: la sugerencia es el encabezado y no hay etiqueta «Siguiente acción»', async () => {
    await render(
      <TarjetaSiguienteAccion
        sugerencia={{ texto: 'Registra tu primera comida', accion: { id: 'comida', texto: 'Registrar comida', icono: 'plus' } }}
        fechaHoy="2026-12-02"
        manejadores={{ comida: () => {} }}
      />,
    );
    expect(screen.getByRole('header', { name: 'Registra tu primera comida' })).toBeTruthy();
    expect(screen.queryByText('Siguiente acción')).toBeNull();
  });
});
