/**
 * Componentes base del sistema de diseño v2 (Spec 038, CA-2).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import {
  BannerHistorial,
  BarraProgreso,
  Boton,
  Chip,
  EncabezadoPantalla,
  EncabezadoSeccion,
  EstadoVacio,
  FilaMetricas,
  Metrica,
  Tarjeta,
  Text,
} from '../src/components/base';
import { TOKENS } from '../src/theme/tokens';

const aplanar = (estilo) => (Array.isArray(estilo) ? Object.assign({}, ...estilo.flat(Infinity).filter(Boolean)) : estilo);

describe('Boton', () => {
  it('expone rol, nombre y llama a onPress', async () => {
    const onPress = jest.fn();
    await render(<Boton texto="Empezar ejercicio" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Empezar ejercicio' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('deshabilitado: aria-disabled y no llama a onPress', async () => {
    const onPress = jest.fn();
    await render(<Boton texto="Guardar" deshabilitado onPress={onPress} />);
    const boton = screen.getByRole('button', { name: 'Guardar' });
    expect(boton).toBeDisabled();
    await fireEvent.press(boton);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('acepta una etiqueta accesible distinta del texto', async () => {
    await render(<Boton texto="Manual" etiqueta="Registrar comida a mano" onPress={() => {}} />);
    expect(screen.getByRole('button', { name: 'Registrar comida a mano' })).toBeTruthy();
  });
});

describe('Chip', () => {
  it('expone aria-checked y su rol', async () => {
    const onPress = jest.fn();
    await render(
      <>
        <Chip etiqueta="Desayuno" seleccionado onPress={onPress} />
        <Chip etiqueta="Cena" onPress={onPress} />
      </>
    );
    expect(screen.getByRole('radio', { name: 'Desayuno' })).toBeChecked();
    const cena = screen.getByRole('radio', { name: 'Cena' });
    expect(cena).not.toBeChecked();
    await fireEvent.press(cena);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('con rol button no expone aria-checked', async () => {
    await render(<Chip etiqueta="Avena · 350 kcal" rol="button" onPress={() => {}} />);
    expect(screen.getByRole('button', { name: 'Avena · 350 kcal' }).props['aria-checked']).toBeUndefined();
  });
});

describe('BarraProgreso', () => {
  it('rol progressbar con valores y blanca en curso', async () => {
    await render(<BarraProgreso valor={800} meta={2800} etiquetaAccesible="Calorías de hoy" />);
    const barra = screen.getByRole('progressbar', { name: 'Calorías de hoy' });
    expect(barra.props['aria-valuenow']).toBe(800);
    expect(barra.props['aria-valuemax']).toBe(2800);
    const relleno = barra.children[0];
    expect(aplanar(relleno.props.style)).toMatchObject({ backgroundColor: TOKENS.colors.accentWhite });
  });

  it('usa accent al llegar a la meta y no pasa del 100 %', async () => {
    await render(<BarraProgreso valor={3200} meta={2800} etiquetaAccesible="Calorías de hoy" />);
    const barra = screen.getByRole('progressbar', { name: 'Calorías de hoy' });
    expect(barra.props['aria-valuenow']).toBe(2800);
    expect(aplanar(barra.children[0].props.style)).toMatchObject({
      backgroundColor: TOKENS.colors.accent,
      width: '100%',
    });
  });

  it('meta 0 no divide entre cero', async () => {
    await render(<BarraProgreso valor={5} meta={0} etiquetaAccesible="Sin meta" />);
    const barra = screen.getByRole('progressbar');
    expect(aplanar(barra.children[0].props.style).width).toBe('0%');
    expect(barra.props['aria-valuemax']).toBeUndefined();
  });
});

describe('Metrica y FilaMetricas', () => {
  it('Metrica es un solo nodo accesible con su lectura', async () => {
    await render(<Metrica etiqueta="Calorías" valor="800" unidad="kcal" cumplida />);
    expect(screen.getByLabelText('Calorías: 800 kcal, meta cumplida')).toBeTruthy();
    expect(screen.getByText('Meta cumplida')).toBeTruthy();
  });

  it('FilaMetricas pinta todas las métricas', async () => {
    await render(
      <FilaMetricas
        items={[
          { etiqueta: 'Ejercicios', valor: '3' },
          { etiqueta: 'Series', valor: '12' },
          { etiqueta: 'Volumen', valor: '4200', unidad: 'kg' },
        ]}
      />
    );
    expect(screen.getByLabelText('Volumen: 4200 kg')).toBeTruthy();
    expect(screen.getByLabelText('Series: 12')).toBeTruthy();
  });
});

describe('Encabezados, tarjeta, vacío y banner', () => {
  it('EncabezadoPantalla: título con rol header y acción con nombre', async () => {
    const onPress = jest.fn();
    await render(
      <EncabezadoPantalla
        titulo="Nutrición"
        subtitulo="Sábado, 28 de noviembre"
        accion={{ icono: 'sliders', etiqueta: 'Meta diaria', onPress }}
      />
    );
    expect(screen.getByRole('header', { name: 'Nutrición' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Meta diaria' }));
    expect(onPress).toHaveBeenCalled();
  });

  it('EncabezadoSeccion: etiqueta header y enlace', async () => {
    const onPress = jest.fn();
    await render(<EncabezadoSeccion etiqueta="Noviembre" accion={{ texto: 'Ver año', onPress }} />);
    expect(screen.getByRole('header', { name: 'Noviembre' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Ver año' }));
    expect(onPress).toHaveBeenCalled();
  });

  it('Tarjeta con onPress es un botón; sin onPress no', async () => {
    const onPress = jest.fn();
    await render(
      <>
        <Tarjeta onPress={onPress} etiqueta="Abrir detalle">
          <Text>Detalle</Text>
        </Tarjeta>
        <Tarjeta>
          <Text>Fija</Text>
        </Tarjeta>
      </>
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Abrir detalle' }));
    expect(onPress).toHaveBeenCalled();
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('EstadoVacio: frase y botón opcional', async () => {
    const onPress = jest.fn();
    await render(
      <EstadoVacio icono="book-open" frase="Aún no hay sesiones hoy." boton={{ texto: 'Nueva sesión', onPress }} />
    );
    expect(screen.getByText('Aún no hay sesiones hoy.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Nueva sesión' }));
    expect(onPress).toHaveBeenCalled();
  });

  it('BannerHistorial: fecha legible y volver a hoy', async () => {
    const onVolver = jest.fn();
    await render(<BannerHistorial fecha="2026-11-22" onVolverHoy={onVolver} />);
    expect(screen.getByText('Viendo el domingo 22 de noviembre')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Volver a hoy' }));
    expect(onVolver).toHaveBeenCalled();
  });
});
