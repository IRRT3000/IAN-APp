/**
 * Spec 290 (CA-8): «Perfil» al final de la lista de Físico, como filas de lista (sin caja).
 * ctx se rellena en el componente antes de renderizar (Spec 022).
 */
import { FilaLista, Seccion } from '../base';
import { formatearKg } from '../../utils/progresoEjercicio';
import { etiquetaObjetivo } from '../../utils/textosObjetivo';
import { textoEdadCorto, textoEntrenoCorto } from '../../utils/textosPerfil';

const textoDato = ({ valor, unidad }) => [valor, unidad].filter(Boolean).join(' ');

export const crearRenderPieLista = (ctx) => (...args) => {
  const { abrirHojaObjetivo, abrirModalMeta, alturaCmPerfil, edadInfo, objetivoActivo, onAbrirEdicionPerfil, onCompletarPerfil, perfilReal, pesoObjetivo, tiempoEntrenoInfo } = ctx;
  const editar = typeof onAbrirEdicionPerfil === 'function' ? onAbrirEdicionPerfil : undefined;
  // Spec 093: sin alta completa, Estatura y Edad se cambian por «Completar perfil».
  const mostrarCompletar = !perfilReal && typeof onCompletarPerfil === 'function';
  const edadYExperiencia = [
    edadInfo ? textoDato(textoEdadCorto(edadInfo.anios)) : '',
    tiempoEntrenoInfo ? textoDato(textoEntrenoCorto(tiempoEntrenoInfo)) : '',
  ].filter(Boolean).join(' · ');
  const renderPieLista = () => (
    <Seccion titulo="Perfil">
      <FilaLista
        titulo="Objetivo"
        valor={objetivoActivo ? etiquetaObjetivo(objetivoActivo) : 'Sin elegir'}
        onPress={abrirHojaObjetivo}
      />
      <FilaLista
        titulo="Meta de peso"
        valor={pesoObjetivo === null ? 'Sin meta' : `${formatearKg(pesoObjetivo)} kg`}
        onPress={abrirModalMeta}
        ultima={!perfilReal && !mostrarCompletar}
      />
      {perfilReal ? (
        <>
          <FilaLista titulo="Estatura" valor={alturaCmPerfil === null ? '—' : `${alturaCmPerfil} cm`} onPress={editar} />
          <FilaLista titulo="Edad y experiencia" valor={edadYExperiencia || '—'} onPress={editar} ultima />
        </>
      ) : mostrarCompletar ? (
        <FilaLista titulo="Completar perfil" icono="user-plus" onPress={onCompletarPerfil} ultima />
      ) : null}
    </Seccion>
  );
  return renderPieLista(...args);
};
