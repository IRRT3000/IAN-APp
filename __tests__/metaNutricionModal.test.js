/**
 * Modal de meta diaria: error que se borra y macros que siguen a las kcal (Spec 029, CA-3 y CA-4).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import ModalMetaNutricion from '../src/components/ModalMetaNutricion';

const META = { calorias: 2760, proteinas: 160, carbohidratos: 358, grasas: 77 };

const montar = async (metaActiva = META) => {
  const onGuardar = jest.fn();
  await render(
    <ModalMetaNutricion
      visible
      metaActiva={metaActiva}
      metaAutomatica={META}
      onCerrar={jest.fn()}
      onGuardar={onGuardar}
    />
  );
  const campo = (etiqueta) => screen.getByLabelText(etiqueta);
  return {
    onGuardar,
    kcal: () => campo('Meta de calorías en kilocalorías'),
    prot: () => campo('Meta de proteínas en gramos'),
    carb: () => campo('Meta de carbohidratos en gramos'),
    gras: () => campo('Meta de grasas en gramos'),
  };
};

describe('ModalMetaNutricion', () => {
  it('reescala los macros al cambiar las kcal', async () => {
    const c = await montar();
    await fireEvent.changeText(c.kcal(), '2200');
    expect(c.prot().props.value).toBe('128');
    expect(c.carb().props.value).toBe('285');
    expect(c.gras().props.value).toBe('61');
  });

  it('kcal parciales no acumulan error', async () => {
    const c = await montar();
    for (const t of ['2', '22', '220', '2200']) await fireEvent.changeText(c.kcal(), t);
    expect(c.prot().props.value).toBe('128');
  });

  it('respeta el macro editado a mano y lo usa como nueva base', async () => {
    const c = await montar();
    await fireEvent.changeText(c.prot(), '200');
    await fireEvent.changeText(c.kcal(), '5520');
    expect(c.prot().props.value).toBe('400');
    expect(c.carb().props.value).toBe('716');
  });

  it('macro editado con kcal vacías conserva la base de kcal anterior', async () => {
    const c = await montar();
    await fireEvent.changeText(c.kcal(), '');
    expect(c.prot().props.value).toBe('160');
    await fireEvent.changeText(c.prot(), '100');
    await fireEvent.changeText(c.kcal(), '5520');
    expect(c.prot().props.value).toBe('200');
  });

  it('kcal parciales fuera de rango no pasan a ser la base', async () => {
    const c = await montar();
    await fireEvent.changeText(c.kcal(), '5');
    await fireEvent.changeText(c.prot(), '150');
    await fireEvent.changeText(c.kcal(), '5520');
    expect(c.prot().props.value).toBe('300');
  });

  it('sin meta activa no inventa macros', async () => {
    const c = await montar(null);
    await fireEvent.changeText(c.kcal(), '2000');
    expect(c.prot().props.value).toBe('');
  });

  it('borra el error al editar cualquier campo', async () => {
    const c = await montar();
    await fireEvent.changeText(c.kcal(), '100');
    await fireEvent.press(screen.getByLabelText('Guardar meta'));
    expect(screen.getByText(/Las calorías deben estar entre/)).toBeTruthy();
    await fireEvent.changeText(c.gras(), '70');
    expect(screen.queryByText(/Las calorías deben estar entre/)).toBeNull();
  });
});

describe('Spec 069: «Recalcular con preguntas»', () => {
  it('solo aparece con onRecalcular y lo llama al pulsarlo', async () => {
    await montar();
    expect(screen.queryByLabelText('Recalcular con preguntas')).toBeNull();

    const onRecalcular = jest.fn();
    await render(
      <ModalMetaNutricion visible metaActiva={META} metaAutomatica={META} onCerrar={jest.fn()} onGuardar={jest.fn()} onRecalcular={onRecalcular} />
    );
    await fireEvent.press(screen.getByLabelText('Recalcular con preguntas'));
    expect(onRecalcular).toHaveBeenCalledTimes(1);
  });
});

describe('Spec 073: el agua en el mismo editor', () => {
  const montarConAgua = async (props = {}) => {
    const onGuardar = jest.fn();
    await render(
      <ModalMetaNutricion
        visible
        metaActiva={{ ...META, modo: 'auto' }}
        metaAutomatica={META}
        metaAguaGuardada={null}
        metaAguaAutomatica={3000}
        onCerrar={jest.fn()}
        onGuardar={onGuardar}
        {...props}
      />
    );
    return onGuardar;
  };

  it('cambiar solo el agua no convierte la meta en propia', async () => {
    const onGuardar = await montarConAgua();
    expect(screen.getByRole('radio', { name: 'Agua: automática, 3 litros', checked: true })).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: 'Agua: 2,5 litros' }));
    await fireEvent.press(screen.getByLabelText('Guardar meta'));
    expect(onGuardar).toHaveBeenCalledWith({ meta: null, aguaMl: 2500 });
  });

  it('editar las calorías guarda una meta propia junto con el agua', async () => {
    const onGuardar = await montarConAgua({ metaAguaGuardada: 3500 });
    await fireEvent.changeText(screen.getByLabelText('Meta de calorías en kilocalorías'), '2500');
    await fireEvent.press(screen.getByLabelText('Guardar meta'));
    expect(onGuardar.mock.calls[0][0]).toMatchObject({ meta: { modo: 'manual', calorias: 2500 }, aguaMl: 3500 });
  });

  it('«Usar meta automática» pone en automático las calorías y el agua', async () => {
    const onGuardar = await montarConAgua({ metaAguaGuardada: 2000 });
    await fireEvent.press(screen.getByLabelText('Usar meta automática'));
    expect(onGuardar).toHaveBeenCalledWith({ meta: { modo: 'auto' }, aguaMl: null });
  });

  it('sin la meta de agua cargada, «Guardar meta» está desactivado', async () => {
    await montarConAgua({ metaAguaCargada: false });
    expect(screen.getByLabelText('Guardar meta')).toBeDisabled();
  });
});

describe('Spec 073: meta de agua que llega después de abrir el editor', () => {
  it('se toma al llegar si no se tocó', async () => {
    const props = { visible: true, metaActiva: META, metaAutomatica: META, metaAguaAutomatica: 3000, onCerrar: jest.fn(), onGuardar: jest.fn() };
    const vista = await render(<ModalMetaNutricion {...props} metaAguaGuardada={null} metaAguaCargada={false} />);
    await vista.rerender(<ModalMetaNutricion {...props} metaAguaGuardada={2500} metaAguaCargada />);
    expect(screen.getByRole('radio', { name: 'Agua: 2,5 litros', checked: true })).toBeTruthy();
  });
});
