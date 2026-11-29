/**
 * Tarjeta de una rutina propia o de una plantilla (Spec 101, RF-2): nombre, «5 ejercicios», los primeros
 * nombres en una línea y sus botones. Las plantillas tienen «Empezar» y «Copiar»; las propias, «Empezar»,
 * «Editar» y «Borrar». Los nombres accesibles dicen si es rutina o plantilla para no chocar entre sí.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../base/Texto';
import Boton from '../base/Boton';
import BotonBorrar from '../base/BotonBorrar';
import { TOKENS } from '../../theme/tokens';
import { gruposSuperserie, resumenNombresRutina, textoEjerciciosRutina } from '../../utils/rutinas';
import { nombreCanonicoEjercicio } from '../../utils/nombresEjercicio';

const C = TOKENS.colors;
const T = TOKENS.typography;

export default function TarjetaRutina({
  rutina,
  esPlantilla = false,
  limiteAlcanzado = false,
  onEmpezar,
  onEditar,
  onBorrar,
  onCopiar,
}) {
  const nombre = String(rutina?.nombre ?? '');
  const tipo = esPlantilla ? 'plantilla' : 'rutina';
  const total = Array.isArray(rutina?.ejercicios) ? rutina.ejercicios.length : 0;
  const nombres = resumenNombresRutina(rutina);
  // Spec 121 (RF-6): cada superserie, con barra lateral y la etiqueta «Superserie».
  const grupos = gruposSuperserie(rutina?.ejercicios).map((g) =>
    rutina.ejercicios.slice(g.inicio, g.fin + 1).map((e) => nombreCanonicoEjercicio(e.ejercicio))
  );
  return (
    <View style={styles.tarjeta}>
      <Text style={styles.nombre}>{nombre}</Text>
      <Text style={styles.detalle} numberOfLines={1}>
        {nombres ? `${textoEjerciciosRutina(total)} · ${nombres}` : textoEjerciciosRutina(total)}
      </Text>
      {grupos.map((miembros, i) => (
        <View key={`superserie-${i}`} style={styles.superserie}>
          <Text style={styles.etiquetaSuperserie}>Superserie</Text>
          <Text style={styles.detalle}>{miembros.join(' + ')}</Text>
        </View>
      ))}
      <View style={styles.filaAcciones}>
        <Boton
          variante="secundario"
          icono="play"
          texto="Empezar"
          etiqueta={`Empezar ${tipo} ${nombre}`}
          onPress={() => onEmpezar?.(rutina)}
        />
        {esPlantilla ? (
          <Boton
            variante="fantasma"
            icono="copy"
            texto="Copiar"
            etiqueta={`Copiar plantilla ${nombre} a mis rutinas`}
            deshabilitado={limiteAlcanzado}
            onPress={() => onCopiar?.(rutina)}
          />
        ) : (
          <Boton
            variante="fantasma"
            icono="edit-2"
            texto="Editar"
            etiqueta={`Editar rutina ${nombre}`}
            onPress={() => onEditar?.(rutina)}
          />
        )}
        <View style={styles.espaciador} />
        {esPlantilla ? null : <BotonBorrar que={`rutina ${nombre}`} onBorrar={() => onBorrar?.(rutina)} />}
      </View>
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
  nombre: { ...T.headline, color: C.textPrimary },
  detalle: { ...T.callout, color: C.textSecondary, marginTop: TOKENS.spacing.xs },
  filaAcciones: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: TOKENS.spacing.sm,
    marginTop: TOKENS.spacing.ms,
  },
  espaciador: { flexGrow: 1 },
  superserie: {
    borderLeftWidth: 4,
    borderLeftColor: C.accentWhite,
    paddingLeft: TOKENS.spacing.sm,
    marginTop: TOKENS.spacing.sm,
  },
  etiquetaSuperserie: { ...T.labelCategory },
});
