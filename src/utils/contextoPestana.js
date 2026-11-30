/**
 * Spec 129: ¿la pestaña que contiene a este componente se está viendo? Las pestañas preparadas de antemano
 * (ocultas con `<Activity mode="hidden">`) dan `false`. Fuera de una pestaña, `true`.
 */
import { createContext, useContext } from 'react';

export const ContextoPestanaVisible = createContext(true);
export const usePestanaVisible = () => useContext(ContextoPestanaVisible);
