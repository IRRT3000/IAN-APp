/**
 * Spec 129: evita volver a renderizar una pestaña preparada mientras está oculta, y en el render en que se muestra si
 * sus props no cambiaron desde que se preparó. Después, mientras está visible, se renderiza siempre que App se
 * renderiza, como antes. `children` es un único elemento de vista (p. ej. <NutricionView … />).
 */
import { memo, useState } from 'react';

const propsIguales = (a, b) => {
  if (a === b) return true;
  const claves = Object.keys(a);
  if (claves.length !== Object.keys(b).length) return false;
  return claves.every((k) => Object.prototype.hasOwnProperty.call(b, k) && Object.is(a[k], b[k]));
};

const mismaVista = (a, b) => a?.type === b?.type && propsIguales(a?.props ?? {}, b?.props ?? {});

/**
 * Oculta: se salta si la vista es igual a la última que se renderizó. Visible: solo en el render en que se muestra
 * (`saltable`); en los demás, nunca. Se compara contra las últimas props renderizadas (las que guarda `memo`).
 */
export const puedeSaltarse = (antes, despues) =>
  (!despues.activa || despues.saltable) && mismaVista(antes.children, despues.children);

function Vista({ children }) {
  return children;
}
const Interna = memo(Vista, puedeSaltarse);

export default function PestanaCongelable({ activa, children }) {
  // Estado ajustado en render: se guarda el elemento del render en que pasa a visible. App crea un elemento nuevo en
  // cada render, así que solo ese render (y su repetición inmediata) puede saltarse.
  const [activaAntes, setActivaAntes] = useState(activa);
  const [elementoAlMostrarse, setElementoAlMostrarse] = useState(null);
  if (activa !== activaAntes) {
    setActivaAntes(activa);
    setElementoAlMostrarse(activa ? children : null);
  }
  const saltable = activa && children === elementoAlMostrarse;
  return (
    <Interna activa={activa} saltable={saltable}>
      {children}
    </Interna>
  );
}
