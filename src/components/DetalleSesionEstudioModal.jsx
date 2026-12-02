import React from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import Tocable from './base/Tocable';
import ModalAccesible from './ModalAccesible';
import { Text } from './base/Texto';
import { Feather } from '@expo/vector-icons';
import { TOKENS } from '../theme/tokens';
import { vibrarSeleccionBascula } from '../services/haptics';
import BotonBorrar from './base/BotonBorrar';
import { fechaEncabezado } from '../utils/etiquetasFecha';
import { useSafeInsets } from '../utils/useSafeInsets';

// Spec 043: colores de la escala desde los tokens; aquí solo se añade la etiqueta.
const ESTILOS_COMPRENSION = Object.fromEntries(
  Object.entries(TOKENS.colors.escalaComprension).map(([nivel, colores]) => [
    nivel,
    { ...colores, label: nivel.toUpperCase() },
  ])
);
const COMPRENSION_SIN_INDICAR = {
  bg: TOKENS.colors.surfaceElevated,
  border: TOKENS.colors.borderSubtle,
  text: TOKENS.colors.textMuted,
  label: 'SIN INDICAR',
};

export default function DetalleSesionEstudioModal({
  visible = false,
  sesion = null,
  materia = null,
  onCerrar,
  onEditar,
  onBorrar,
}) {
  const insets = useSafeInsets();

  if (!visible || !sesion) {
    return null;
  }

  const nombreMateria = materia?.nombre || 'Sin materia';
  const categoriaMateria = materia?.categoria || 'Personal';
  const esEscuela = categoriaMateria === 'Escuela';
  const fechaTexto = fechaEncabezado(sesion.fecha) || sesion.fecha;

  // Spec 100: sin comprensión indicada, insignia neutra «SIN INDICAR» (nunca cae en «Bien»).
  const configComprension = ESTILOS_COMPRENSION[sesion.comprension] || COMPRENSION_SIN_INDICAR;
  const hayApuntes = typeof sesion.apuntes === 'string' && sesion.apuntes.trim().length > 0;

  const handleIniciarEdicion = () => {
    vibrarSeleccionBascula();
    if (typeof onEditar === 'function') {
      onEditar(sesion);
    }
  };

  // Spec 094: un toque cierra el detalle y borra; «Deshacer» aparece encima de la barra de pestañas.
  const handleEjecutarBorrado = () => {
    if (typeof onCerrar === 'function') {
      onCerrar();
    }
    if (typeof onBorrar === 'function') {
      return onBorrar(sesion.id, sesion.fecha);
    }
    return undefined;
  };

  return (
    <ModalAccesible
      visible={visible}
      animationType="slide"
      transparent={false}
      statusBarTranslucent
      onRequestClose={onCerrar}
    >
      <View style={[styles.contenedorModal, { paddingTop: insets.top }]}>
        {/* Cabecera */}
        <View style={styles.cabeceraModal}>
          <Tocable
            style={styles.botonCerrar}
            onPress={onCerrar}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Cerrar detalle de sesión"
          >
            <Feather name="x" size={20} color={TOKENS.colors.textSecondary} />
          </Tocable>
          <Text accessibilityRole="header" aria-level={2} style={styles.tituloModal}>Detalle de Sesión</Text>
          <View style={styles.espaciadorCabecera} />
        </View>

        {/* Contenido scrolleable */}
        <ScrollView
          style={styles.scrollDetalle}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: insets.bottom + 90 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* Bloque Hero Materia & Fecha */}
          <View style={styles.tarjetaHero}>
            <View style={styles.filaBadgesHero}>
              <View
                style={[
                  styles.badgeCategoriaHero,
                  esEscuela ? styles.badgeEscuela : styles.badgePersonal,
                ]}
              >
                <Feather
                  name={esEscuela ? 'book' : 'compass'}
                  size={10}
                  color={esEscuela ? TOKENS.colors.textPrimary : TOKENS.colors.textSecondary}
                  style={{ marginRight: 4 }}
                />
                <Text
                  style={[
                    styles.textoBadgeCategoriaHero,
                    { color: esEscuela ? TOKENS.colors.textPrimary : TOKENS.colors.textSecondary },
                  ]}
                >
                  {categoriaMateria.toUpperCase()}
                </Text>
              </View>

              <View style={styles.badgeFechaHero}>
                <Feather
                  name="calendar"
                  size={10}
                  color={TOKENS.colors.textSecondary}
                  style={{ marginRight: 4 }}
                />
                <Text style={styles.textoBadgeFechaHero}>{fechaTexto}</Text>
              </View>
            </View>

            <Text style={styles.tituloHeroMateria}>{nombreMateria}</Text>
          </View>

          {/* Bloque Métricas (Comprensión & Duración) */}
          <View style={styles.filaMetricasDuales}>
            <View style={styles.tarjetaMetrica}>
              <Text style={styles.labelMetrica}>COMPRENSIÓN</Text>
              <View
                style={[
                  styles.badgeComprensionDetalle,
                  {
                    backgroundColor: configComprension.bg,
                    borderColor: configComprension.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.textoBadgeComprensionDetalle,
                    { color: configComprension.text },
                  ]}
                >
                  {configComprension.label}
                </Text>
              </View>
            </View>

            <View style={styles.tarjetaMetrica}>
              <Text style={styles.labelMetrica}>DURACIÓN</Text>
              <View style={styles.filaValorDuracion}>
                <Feather
                  name="clock"
                  size={14}
                  color={TOKENS.colors.textSecondary}
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.valorDuracion}>{sesion.minutos} min</Text>
              </View>
            </View>
          </View>

          {/* Bloque Tema */}
          <View style={styles.tarjetaSeccion}>
            <Text style={styles.labelSeccion}>TEMA ESTUDIADO</Text>
            <Text style={styles.textoTemaDetalle}>{sesion.tema}</Text>
          </View>

          {/* Bloque Apuntes Completos (Spec 100: solo si hay apuntes) */}
          {hayApuntes ? (
          <View style={styles.tarjetaSeccion}>
            <View style={styles.filaCabeceraSeccion}>
              <Text style={styles.labelSeccion}>APUNTES Y NOTAS</Text>
              <Feather
                name="file-text"
                size={12}
                color={TOKENS.colors.textSecondary}
              />
            </View>
            <View style={styles.contenedorTextoApuntes}>
              <Text style={styles.textoApuntesDetalle} selectable>
                {sesion.apuntes}
              </Text>
            </View>
          </View>
          ) : null}
        </ScrollView>

        {/* Barra Inferior Fija de Acciones Ergonómicas */}
        <View
          style={[
            styles.stickyFooterThumbZone,
            { paddingBottom: insets.bottom + 12 },
          ]}
        >
          <Tocable
            style={styles.botonSecundarioEditar}
            onPress={handleIniciarEdicion}
            accessibilityRole="button"
            accessibilityLabel="Editar sesión"
          >
            <Feather
              name="edit-2"
              size={16}
              color={TOKENS.colors.textPrimary}
              style={{ marginRight: 6 }}
            />
            <Text style={styles.textoBotonSecundarioEditar}>Editar sesión</Text>
          </Tocable>

          <BotonBorrar ancho que={`sesión de ${nombreMateria}`} onBorrar={handleEjecutarBorrado} />
        </View>
      </View>
    </ModalAccesible>
  );
}

const styles = StyleSheet.create({
  contenedorModal: {
    flex: 1,
    backgroundColor: TOKENS.colors.canvas,
  },
  cabeceraModal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: TOKENS.spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: TOKENS.colors.borderDefault,
    backgroundColor: TOKENS.colors.surface,
  },
  botonCerrar: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tituloModal: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.base,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  espaciadorCabecera: {
    width: 44,
  },
  scrollDetalle: {
    flex: 1,
  },
  scrollContent: {
    padding: TOKENS.spacing.md,
    gap: 14,
  },
  tarjetaHero: {
    backgroundColor: TOKENS.colors.surface,
    borderRadius: TOKENS.radii.lg,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    padding: 18,
  },
  filaBadgesHero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
    flexWrap: 'wrap',
  },
  badgeCategoriaHero: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: TOKENS.radii.xs,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
  },
  badgeEscuela: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderColor: TOKENS.colors.borderStrong,
  },
  badgePersonal: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderColor: TOKENS.colors.borderDefault,
  },
  textoBadgeCategoriaHero: {
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  badgeFechaHero: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.xs,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderSubtle,
  },
  textoBadgeFechaHero: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
  },
  tituloHeroMateria: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xl,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  filaMetricasDuales: {
    flexDirection: 'row',
    gap: 12,
  },
  tarjetaMetrica: {
    flex: 1,
    backgroundColor: TOKENS.colors.surface,
    borderRadius: TOKENS.radii.md,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    padding: 14,
    justifyContent: 'center',
  },
  labelMetrica: {
    color: TOKENS.colors.textMuted,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  badgeComprensionDetalle: {
    alignSelf: 'flex-start',
    borderRadius: TOKENS.radii.xs,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
  },
  textoBadgeComprensionDetalle: {
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  filaValorDuracion: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  valorDuracion: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.md,
    fontWeight: '700',
  },
  tarjetaSeccion: {
    backgroundColor: TOKENS.colors.surface,
    borderRadius: TOKENS.radii.md,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    padding: 16,
  },
  filaCabeceraSeccion: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  labelSeccion: {
    color: TOKENS.colors.textMuted,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  textoTemaDetalle: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.md,
    fontWeight: '600',
    lineHeight: 22,
  },
  contenedorTextoApuntes: {
    backgroundColor: TOKENS.colors.canvas,
    borderRadius: TOKENS.radii.sm,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderSubtle,
    padding: 14,
  },
  textoApuntesDetalle: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.md,
    lineHeight: 22,
  },
  stickyFooterThumbZone: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: TOKENS.colors.surface,
    borderTopWidth: 1,
    borderTopColor: TOKENS.colors.borderDefault,
    paddingHorizontal: TOKENS.spacing.md,
    paddingTop: 12,
    flexDirection: 'row',
    gap: 12,
  },
  botonSecundarioEditar: {
    flex: 1,
    height: TOKENS.touchTarget.ctaHeight,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.md,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoBotonSecundarioEditar: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.md,
    fontWeight: '700',
  },
});
