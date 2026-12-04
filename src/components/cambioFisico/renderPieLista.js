/**
 * Spec 290 (CA-8): «Perfil» al final de la lista de Físico, como filas de lista (sin caja).
 * ctx se rellena en el componente antes de renderizar (Spec 022).
 */
import { Feather } from '@expo/vector-icons';
import { FilaLista, Seccion } from '../base';
import Pulsable from '../base/Pulsable';
import { Text } from '../base/Texto';
import { TOKENS } from '../../theme/tokens';
import { styles } from './estilos';
import { FILAS_HISTORIAL_CORTO } from './useEstadoCambioFisico';
import { formatearKg } from '../../utils/progresoEjercicio';
import { etiquetaObjetivo } from '../../utils/textosObjetivo';
import { textoEdadCorto, textoEntrenoCorto } from '../../utils/textosPerfil';

const textoDato = ({ valor, unidad }) => [valor, unidad].filter(Boolean).join(' ');

export const crearRenderPieLista = (ctx) => (...args) => {
  const { abrirHojaObjetivo, abrirModalMeta, alternarVerTodoHistorial, alturaCmPerfil, edadInfo, objetivoActivo, onAbrirEdicionPerfil, onCompletarPerfil, perfilReal, pesoObjetivo, tiempoEntrenoInfo, totalChequeos, verTodoHistorial } = ctx;
  const editar = typeof onAbrirEdicionPerfil === 'function' ? onAbrirEdicionPerfil : undefined;
  // Spec 093: sin alta completa, Estatura y Edad se cambian por «Completar perfil».
  const mostrarCompletar = !perfilReal && typeof onCompletarPerfil === 'function';
  const edadYExperiencia = [
    edadInfo ? textoDato(textoEdadCorto(edadInfo.anios)) : '',
    tiempoEntrenoInfo ? textoDato(textoEntrenoCorto(tiempoEntrenoInfo)) : '',
  ].filter(Boolean).join(' · ');
  // Spec 298 (CA-1): con más de 5 registros, «Ver todo el historial (N)» / «Ver menos» antes de «Perfil».
  const textoVerTodo = verTodoHistorial ? 'Ver menos' : `Ver todo el historial (${totalChequeos})`;
  const renderPieLista = () => (
    <>
    {totalChequeos > FILAS_HISTORIAL_CORTO ? (
      <Pulsable
        accessibilityRole="button"
        accessibilityLabel={textoVerTodo}
        aria-expanded={verTodoHistorial}
        onPress={alternarVerTodoHistorial}
        style={({ pressed }) => [styles.filaVerTodo, pressed ? styles.filaVerTodoPulsada : null]}
      >
        <Text style={styles.textoVerTodo}>{textoVerTodo}</Text>
        <Feather name={verTodoHistorial ? 'chevron-up' : 'chevron-down'} size={18} color={TOKENS.colors.textMuted} />
      </Pulsable>
    ) : null}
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
    </>
  );
  return renderPieLista(...args);
};
