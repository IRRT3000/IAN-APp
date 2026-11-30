/**
 * Tarjeta de un plan «Empiezo de cero» en «Rutinas» (Spec 125, RF-1): título, para quién es, cuánto dura, qué
 * material necesita y su botón. Sin plan activo, «Empezar plan»; con este plan activo, «En curso» (sin botón); con
 * otro plan activo, «Cambiar a este plan». «Ver ejercicios» despliega las sesiones con un «Cómo se hace» por
 * ejercicio (RF-4).
 */
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text } from '../base/Texto';
import Boton from '../base/Boton';
import Pulsable from '../base/Pulsable';
import { TOKENS } from '../../theme/tokens';
import { CATALOGO_EJERCICIOS_BASE } from '../../constants/catalogoEjercicios';
import { pasosDeEjercicio } from '../../constants/pasosEjercicio';
import { textoCaminataPlan } from '../../utils/planCero';

const C = TOKENS.colors;
const T = TOKENS.typography;

/** «(semanas 1 y 2)» o «(desde la semana 3)» para los ejercicios que cambian con la semana. */
const notaSemanas = (item) => {
  if (item.hastaSemana !== undefined) {
    return item.hastaSemana === 2 ? ' (semanas 1 y 2)' : ` (semanas 1 a ${item.hastaSemana})`;
  }
  if (item.desdeSemana !== undefined) return ` (desde la semana ${item.desdeSemana})`;
  return '';
};

export default function TarjetaPlanCero({ plan, estado = 'libre', onEmpezar, onComoSeHace }) {
  const [abierta, setAbierta] = useState(false);
  const claves = Object.keys(plan?.sesiones ?? {});
  const unaSesion = claves.length === 1;
  // Spec 134 (E4): la caminata va primero en cada sesión del plan que la tiene.
  const caminata = textoCaminataPlan(plan);

  return (
    <View style={styles.tarjeta} testID={`tarjeta-${plan.id}`}>
      <View style={styles.filaTitulo}>
        <Text style={styles.titulo} accessibilityRole="header" aria-level={3}>
          {plan.titulo}
        </Text>
        {estado === 'enCurso' ? <Text style={styles.enCurso}>En curso</Text> : null}
      </View>
      <Text style={styles.texto}>{plan.paraQuien}</Text>
      <View style={styles.dato}>
        <Feather name="calendar" size={14} color={C.textSecondary} style={styles.iconoDato} />
        <Text style={styles.textoDato}>{plan.duracion}</Text>
      </View>
      <View style={styles.dato}>
        <Feather name="package" size={14} color={C.textSecondary} style={styles.iconoDato} />
        <Text style={styles.textoDato}>{plan.material}</Text>
      </View>

      <Pulsable
        accessibilityRole="button"
        accessibilityLabel={`${abierta ? 'Ocultar ejercicios' : 'Ver ejercicios'}: ${plan.titulo}`}
        aria-expanded={abierta}
        onPress={() => setAbierta((v) => !v)}
        style={styles.desplegar}
      >
        <Text style={styles.textoDesplegar}>{abierta ? 'Ocultar ejercicios' : 'Ver ejercicios'}</Text>
        <Feather name={abierta ? 'chevron-up' : 'chevron-down'} size={16} color={C.textPrimary} />
      </Pulsable>

      {abierta
        ? claves.map((clave) => (
            <View key={clave} style={styles.sesion}>
              {unaSesion ? null : <Text style={styles.etiquetaSesion}>{`SESIÓN ${clave}`}</Text>}
              {caminata ? (
                <View style={styles.filaEjercicio}>
                  <Text style={styles.nombreEjercicio}>{caminata}</Text>
                </View>
              ) : null}
              {plan.sesiones[clave].map((item) => {
                const base = CATALOGO_EJERCICIOS_BASE.find((e) => e.id === item.idCatalogo);
                if (!base) return null;
                const conPasos = Boolean(pasosDeEjercicio({ id: base.id }));
                return (
                  <View key={`${clave}-${item.idCatalogo}`} style={styles.filaEjercicio}>
                    <Text style={styles.nombreEjercicio}>
                      {`${base.nombre}${item.segundos ? ' (en segundos)' : ''}${notaSemanas(item)}`}
                    </Text>
                    {conPasos ? (
                      <Boton
                        variante="fantasma"
                        tamano="pequeno"
                        icono="info"
                        texto="Cómo se hace"
                        etiqueta={`Cómo se hace: ${base.nombre}`}
                        onPress={() => onComoSeHace?.(base)}
                      />
                    ) : null}
                  </View>
                );
              })}
            </View>
          ))
        : null}

      {estado === 'enCurso' ? null : (
        <Boton
          variante={estado === 'libre' ? 'primario' : 'secundario'}
          icono="play"
          texto={estado === 'libre' ? 'Empezar plan' : 'Cambiar a este plan'}
          etiqueta={`${estado === 'libre' ? 'Empezar plan' : 'Cambiar a este plan'}: ${plan.titulo}`}
          anchoCompleto
          onPress={() => onEmpezar?.(plan)}
          style={styles.boton}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    backgroundColor: C.surface,
    borderRadius: TOKENS.radii.lg,
    borderWidth: TOKENS.borders.width,
    borderColor: C.borderDefault,
    padding: TOKENS.layout.cardPadding,
    marginBottom: TOKENS.spacing.ms,
  },
  filaTitulo: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: TOKENS.spacing.sm },
  titulo: { ...T.headline, color: C.textPrimary, flexShrink: 1 },
  enCurso: { ...T.labelCategory },
  texto: { ...T.callout, color: C.textSecondary, marginTop: TOKENS.spacing.xs },
  dato: { flexDirection: 'row', alignItems: 'flex-start', marginTop: TOKENS.spacing.sm },
  iconoDato: { marginTop: 3, marginRight: TOKENS.spacing.sm },
  textoDato: { ...T.callout, color: C.textPrimary, flex: 1, minWidth: 0 },
  desplegar: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: TOKENS.spacing.xs,
    minHeight: TOKENS.touchTarget.minSize,
    marginTop: TOKENS.spacing.xs,
  },
  textoDesplegar: { ...T.callout, fontWeight: '600', color: C.textPrimary },
  sesion: { marginTop: TOKENS.spacing.sm },
  etiquetaSesion: { ...T.labelCategory, marginBottom: TOKENS.spacing.xs },
  filaEjercicio: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: TOKENS.spacing.xs,
    paddingVertical: TOKENS.spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.borderDefault,
  },
  nombreEjercicio: { ...T.callout, color: C.textPrimary, flexShrink: 1 },
  boton: { marginTop: TOKENS.spacing.ms },
});
