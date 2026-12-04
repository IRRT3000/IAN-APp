/**
 * Formulario para registrar una comida a mano o editar una de hoy (Spec 028, RF-1 y RF-2).
 * Spec 084: con clave de Gemini, «Calcular con IA» estima las cifras a partir del texto y deja ajustar los gramos.
 * Spec 091: al crear, «Escanear código de barras» abre el escáner en el mismo modal y rellena el formulario.
 * Spec 122: `nombreInicial` (solo al crear) y `calcularAlAbrir`, que lanza «Calcular con IA» una sola vez cuando
 * `conIA` pasa a true (B3: si la clave llega tarde, espera; si no hay clave, nunca). En edición,
 * «Guardar en Mis comidas» guarda los valores ya guardados de la comida (M6).
 */
import React, { useEffect, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import Tocable from './base/Tocable';
import DestelloIA from './base/DestelloIA';
import { Feather } from '@expo/vector-icons';
import ModalAccesible from './ModalAccesible';
import { Text, TextInput } from './base/Texto';
import { TOKENS } from '../theme/tokens';
import { useSafeInsets } from '../utils/useSafeInsets';
import { LIMITE_NOMBRE_COMIDA, kcalDesdeMacros, kcalNoCuadran, macrosImposibles, sanearValoresComida, validarCamposComida } from '../utils/validacionComida';
import { estilosFormulario as styles } from './nutricion/estilosFormulario';

// Spec 071: la lista vive en utils/momentoComida; se reexporta para no romper imports.
import { TIPOS_COMIDA } from '../utils/momentoComida';
import SelectorMomento from './nutricion/SelectorMomento';
import ListaIngredientes from './nutricion/ListaIngredientes';
import EscanerCodigo from './nutricion/EscanerCodigo';
import { analizarComidaPorTexto, GeminiError, LIMITE_DESCRIPCION_COMIDA } from '../services/gemini';
import { aplicarCambioIngredientes, ingredientesGuardados, nombreUnidad } from '../utils/ingredientes';
import { anunciar, anunciarError } from '../utils/accesibilidad';
import { vibrarError, vibrarExito, vibrarSeleccionBascula } from '../services/haptics';
import { reproducirSonido } from '../services/sonidos';
import Boton from './base/Boton';
import { useConfirmarDescarte } from '../utils/useConfirmarDescarte';
import { numeroEstricto } from '../utils/entradaNumerica';
import { mostrarAlerta } from '../utils/alertUtils';
import { Chip, ContadorCaracteres } from './base';
import { FACTORES_PORCION, escalarPlato, textoFactor } from '../utils/buscarPlatos';

export const AVISO_NO_ES_COMIDA =
  'No entendimos una comida en ese texto. Escribe qué comiste, por ejemplo "2 huevos y una tostada".';
export const AVISO_TEXTO_CAMBIADO = 'Cambiaste el texto mientras calculábamos: vuelve a calcular.';

/** Texto que se manda a la IA: nombre y descripción unidos (Spec 084). */
export const textoParaIA = (nombre, descripcion) =>
  [nombre, descripcion]
    .map((t) => String(t || '').trim())
    .filter(Boolean)
    .join('. ');

export { TIPOS_COMIDA };

// Spec 188 (CA-5): los decimales se muestran con coma, como en el resto de la app.
const conComa = (v) => String(v).replace('.', ',');
const aTexto = (v) => (v === undefined || v === null || Number(v) === 0 ? '' : conComa(v));

const CAMPOS_NUMERICOS = [
  // Spec 112 (RF-6): el placeholder es un ejemplo, no un «0» que parezca un dato.
  { clave: 'calorias', titulo: 'Calorías (kcal)', etiqueta: 'Calorías en kilocalorías', teclado: 'number-pad', ejemplo: 'Ej. 450' },
  { clave: 'proteinas', titulo: 'Proteínas (g)', etiqueta: 'Proteínas en gramos', teclado: 'decimal-pad', ejemplo: 'Ej. 25' },
  { clave: 'carbohidratos', titulo: 'Carbohidr. (g)', etiqueta: 'Carbohidratos en gramos', teclado: 'decimal-pad', ejemplo: 'Ej. 50' },
  { clave: 'grasas', titulo: 'Grasas (g)', etiqueta: 'Grasas en gramos', teclado: 'decimal-pad', ejemplo: 'Ej. 15' },
];

export default function ModalComidaManual({
  visible,
  comidaInicial = null,
  tipoInicial = 'Desayuno',
  conIA = false,
  perfilUsuario = null,
  nombreInicial = '',
  calcularAlAbrir = false,
  onCerrar,
  onGuardar,
  onGuardarEnMisComidas,
}) {
  const insets = useSafeInsets();
  const esEdicion = Boolean(comidaInicial);
  const [nombre, setNombre] = useState(
    comidaInicial
      ? String(comidaInicial?.nombre || comidaInicial?.descripcion || '')
      : Array.from(String(nombreInicial || '').trim()).slice(0, LIMITE_NOMBRE_COMIDA).join('')
  );
  const [tipo, setTipo] = useState(
    TIPOS_COMIDA.includes(comidaInicial?.tipo) ? comidaInicial.tipo : tipoInicial
  );
  const [valores, setValores] = useState({
    calorias: aTexto(comidaInicial?.calorias),
    proteinas: aTexto(comidaInicial?.proteinas ?? comidaInicial?.macros?.proteinas),
    carbohidratos: aTexto(comidaInicial?.carbohidratos ?? comidaInicial?.macros?.carbohidratos),
    grasas: aTexto(comidaInicial?.grasas ?? comidaInicial?.macros?.grasas),
  });
  // Spec 186: elegir una porción o cambiar las kcal escala desde una porción.
  // Spec 188 (CA-2): lo anotado ya trae su porción guardada (1 si no hay); la base es una porción real.
  const [base, setBase] = useState(() => {
    const porcion = [0.5, 1.5, 2].includes(Number(comidaInicial?.porcion)) ? Number(comidaInicial.porcion) : 1;
    return {
      porcion,
      kcal: (Number(comidaInicial?.calorias) || 0) / porcion,
      proteinas: (Number(comidaInicial?.proteinas ?? comidaInicial?.macros?.proteinas) || 0) / porcion,
      carbohidratos: (Number(comidaInicial?.carbohidratos ?? comidaInicial?.macros?.carbohidratos) || 0) / porcion,
      grasas: (Number(comidaInicial?.grasas ?? comidaInicial?.macros?.grasas) || 0) / porcion,
    };
  });
  // Spec 276: depende solo de la comida con que se abrió (una base nueva con 0 kcal no oculta las porciones).
  const [conPorcion] = useState(() => esEdicion && base.kcal > 0);
  const [factor, setFactor] = useState(base.porcion);
  // Spec 276 (CA-1): escala con que se calcularon los campos en pantalla, para volver a una porción desde ahí.
  const [ultimaPorcion, setUltimaPorcion] = useState(base.porcion);
  const [macrosManuales, setMacrosManuales] = useState(false);
  // Spec 096: foto de los valores al abrir para saber si hay cambios sin guardar.
  const [inicial] = useState(() => ({ nombre: nombre.trim(), tipo, valores }));
  const [guardando, setGuardando] = useState(false);
  const guardandoRef = useRef(false);
  // Spec 084
  // Spec 253 (CA-4): en edición vuelven el texto de «Qué comiste» y los ingredientes guardados.
  const [descripcion, setDescripcion] = useState(() =>
    typeof comidaInicial?.textoIA === 'string' ? comidaInicial.textoIA : ''
  );
  const [calculando, setCalculando] = useState(false);
  const [errorIA, setErrorIA] = useState('');
  const [ingredientes, setIngredientes] = useState(() => ingredientesGuardados(comidaInicial?.ingredientes));
  const [escaneando, setEscaneando] = useState(false);
  const montadoRef = useRef(true);
  const textoActualRef = useRef('');
  useEffect(() => {
    textoActualRef.current = textoParaIA(nombre, descripcion);
  }, [nombre, descripcion]);
  useEffect(() => {
    // En StrictMode el efecto se monta dos veces: se vuelve a marcar como montado.
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
    };
  }, []);
  const puedeCalcular = conIA && textoParaIA(nombre, descripcion).length > 0 && !calculando;

  const calcularConIA = async () => {
    if (!puedeCalcular) return;
    Keyboard.dismiss();
    const enviado = textoParaIA(nombre, descripcion);
    setCalculando(true);
    setErrorIA('');
    try {
      const r = await analizarComidaPorTexto(enviado, tipo, { perfilUsuario });
      if (!montadoRef.current) return;
      if (textoActualRef.current !== enviado) {
        vibrarError();
        setErrorIA(AVISO_TEXTO_CAMBIADO);
        anunciarError(AVISO_TEXTO_CAMBIADO);
        return;
      }
      if (/no es una comida/i.test(String(r?.nombre || '')) && !(Number(r?.calorias) > 0)) {
        vibrarError();
        reproducirSonido('error');
        setErrorIA(AVISO_NO_ES_COMIDA);
        anunciarError(AVISO_NO_ES_COMIDA);
        return;
      }
      const saneado = sanearValoresComida({ nombre: r?.nombre, ...r });
      setValores({
        calorias: conComa(saneado.calorias),
        proteinas: conComa(saneado.proteinas),
        carbohidratos: conComa(saneado.carbohidratos),
        grasas: conComa(saneado.grasas),
      });
      if (!nombre.trim()) setNombre(Array.from(saneado.nombre).slice(0, LIMITE_NOMBRE_COMIDA).join(''));
      setIngredientes(Array.isArray(r?.ingredientes) ? r.ingredientes : []);
      setFactor(null);
      setMacrosManuales(true);
      vibrarExito();
      reproducirSonido('exito');
      anunciar(`Calculado: ${saneado.calorias} kilocalorías`);
    } catch (error) {
      if (!montadoRef.current) return;
      const mensaje =
        error instanceof GeminiError && error.message
          ? error.message
          : 'No se pudo calcular. Revisa tu conexión y vuelve a intentarlo.';
      vibrarError();
      reproducirSonido('error');
      setErrorIA(mensaje);
      anunciarError(mensaje);
    } finally {
      if (montadoRef.current) setCalculando(false);
    }
  };

  // Spec 122 (B3): una sola vez, cuando la clave ya se conoce (`conIA`) y hay texto.
  const yaCalculoAlAbrir = useRef(false);
  useEffect(() => {
    if (!calcularAlAbrir || esEdicion || !conIA || yaCalculoAlAbrir.current) return;
    if (!textoParaIA(nombre, descripcion)) return;
    yaCalculoAlAbrir.current = true;
    // Arranca una llamada externa (Gemini) al llegar la clave: es sincronizar con un sistema de fuera.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Spec 122 (B3)
    calcularConIA();
    // Solo debe reaccionar a la llegada de la clave; el texto se lee del render en curso.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conIA]);

  // Spec 122 (M6): con lo guardado, no con el formulario; el mensaje se ve dentro del modal.
  const [mensajeMisComidas, setMensajeMisComidas] = useState('');
  const guardandoMiaRef = useRef(false);
  const guardarEnMisComidas = async () => {
    if (guardandoMiaRef.current || !comidaInicial) return;
    if (hayCambios) {
      mostrarAlerta('Guarda los cambios antes', 'Guarda los cambios de esta comida y después añádela a Mis comidas.', [
        { text: 'Entendido', style: 'cancel' },
      ]);
      return;
    }
    guardandoMiaRef.current = true;
    try {
      const mensaje = await onGuardarEnMisComidas?.({
        nombre: String(comidaInicial.nombre || comidaInicial.descripcion || '').trim(),
        calorias: comidaInicial.calorias,
        proteinas: comidaInicial.proteinas ?? comidaInicial.macros?.proteinas,
        carbohidratos: comidaInicial.carbohidratos ?? comidaInicial.macros?.carbohidratos,
        grasas: comidaInicial.grasas ?? comidaInicial.macros?.grasas,
      });
      if (montadoRef.current && mensaje) setMensajeMisComidas(String(mensaje));
    } finally {
      guardandoMiaRef.current = false;
    }
  };

  const cambiarIngredientes = (nueva, anterior) => {
    const totales = aplicarCambioIngredientes(valores, anterior, nueva);
    setIngredientes(nueva);
    setValores({
      calorias: conComa(totales.calorias),
      proteinas: conComa(totales.proteinas),
      carbohidratos: conComa(totales.carbohidratos),
      grasas: conComa(totales.grasas),
    });
    setFactor(null);
    setMacrosManuales(true);
    const cambiado = nueva.find((ing, i) => ing.gramos !== anterior[i]?.gramos);
    if (cambiado) anunciar(`${cambiado.nombre}: ${cambiado.gramos} ${nombreUnidad(cambiado)}. Total: ${totales.calorias} kilocalorías`);
  };

  const nombreValido = nombre.trim().length > 0;
  // Spec 092: errores por campo; los valores de IA o del escáner también pasan por aquí.
  const erroresCampos = validarCamposComida(valores);
  const hayErrores = Object.keys(erroresCampos).length > 0;
  const deshabilitado = !nombreValido || guardando || hayErrores;
  // Spec 102: una comida sin calorías se puede guardar, pero se avisa (no se anuncia: no es un error).
  const sinCalorias = nombreValido && !hayErrores && !(numeroEstricto(valores.calorias) > 0);
  // Spec 171 (CA-4): sin calorías pero con macros, se guardan las kcal calculadas de los macros.
  const kcalMacros = sinCalorias ? kcalDesdeMacros(valores) : 0;
  // Spec 208: con kcal escritas, aviso suave si los macros suman otra cosa (no bloquea).
  const kcalOtras = !sinCalorias && !hayErrores ? kcalNoCuadran(valores) : null;

  const cambiarValor = (clave, texto) => {
    const siguientes = { ...valores, [clave]: texto };
    const mensaje = validarCamposComida(siguientes)[clave];
    if (mensaje && mensaje !== erroresCampos[clave]) {
      const campo = CAMPOS_NUMERICOS.find((c) => c.clave === clave);
      anunciarError(`${campo?.etiqueta ?? ''}: ${mensaje}`);
    }
    if (!conPorcion) {
      setValores((prev) => ({ ...prev, [clave]: texto }));
      return;
    }
    if (clave !== 'calorias') {
      setMacrosManuales(true);
      // Spec 188: con macros a mano ya no es una porción exacta.
      setFactor(null);
      setValores((prev) => ({ ...prev, [clave]: texto }));
      return;
    }
    // Spec 186 (CA-2): las kcal escalan los macros desde lo anotado mientras no se haya tocado ninguno.
    const kcal = numeroEstricto(texto);
    setFactor(FACTORES_PORCION.find((f) => kcal > 0 && Math.round(base.kcal * f) === kcal) ?? null);
    const r = kcal > 0 && !macrosManuales && base.kcal > 0 ? kcal / base.kcal : null;
    const escalar = (v) => aTexto(Math.round(v * r * 10) / 10);
    if (r !== null) setUltimaPorcion(r);
    setValores((prev) =>
      r === null
        ? { ...prev, calorias: texto }
        : {
            ...prev,
            calorias: texto,
            proteinas: escalar(base.proteinas),
            carbohidratos: escalar(base.carbohidratos),
            grasas: escalar(base.grasas),
          }
    );
  };

  // Spec 186 (CA-1 y CA-3): la porción fija las cuatro cifras a lo anotado × factor.
  // Spec 276 (CA-1): con macros a mano, lo que hay en pantalla pasa a ser la base de la porción en uso.
  const elegirPorcion = (f) => {
    vibrarSeleccionBascula();
    let desde = base;
    if (macrosManuales) {
      const n = (t) => {
        const v = numeroEstricto(t);
        return Number.isNaN(v) ? 0 : v;
      };
      desde = {
        ...base,
        kcal: n(valores.calorias) / ultimaPorcion,
        proteinas: n(valores.proteinas) / ultimaPorcion,
        carbohidratos: n(valores.carbohidratos) / ultimaPorcion,
        grasas: n(valores.grasas) / ultimaPorcion,
      };
      setBase(desde);
    }
    const v = escalarPlato({ kcal: desde.kcal, proteinas: desde.proteinas, carbohidratos: desde.carbohidratos, grasas: desde.grasas }, f);
    setFactor(f);
    setUltimaPorcion(f);
    setMacrosManuales(false);
    setValores({
      calorias: aTexto(v.calorias),
      proteinas: aTexto(v.proteinas),
      carbohidratos: aTexto(v.carbohidratos),
      grasas: aTexto(v.grasas),
    });
  };

  const guardar = async () => {
    if (deshabilitado || guardandoRef.current) return;
    if (Object.keys(validarCamposComida(valores)).length > 0) return;
    // Spec 276 (CA-4): con un desvío de ×2 o más se pregunta antes de guardar; el candado se toma ya.
    const imposibles = macrosImposibles(valores);
    if (imposibles !== null) {
      guardandoRef.current = true;
      mostrarAlerta(
        'Las calorías no cuadran',
        `Escribiste ${String(valores.calorias).trim()} kcal, pero tus macros suman unas ${imposibles} kcal.`,
        [
          {
            text: 'Revisar',
            style: 'cancel',
            onPress: () => {
              guardandoRef.current = false;
            },
          },
          { text: `Usar ${imposibles} kcal`, onPress: () => guardarCon({ ...valores, calorias: String(imposibles) }) },
          { text: 'Guardar igual', onPress: () => guardarCon(valores) },
        ]
      );
      return;
    }
    await guardarCon(valores);
  };

  const guardarCon = async (valoresAGuardar) => {
    guardandoRef.current = true;
    setGuardando(true);
    try {
      const saneado = sanearValoresComida({
        nombre: nombre.trim(),
        ...valoresAGuardar,
        ...(kcalMacros > 0 ? { calorias: kcalMacros } : {}),
      });
      await onGuardar?.(
        {
          nombre: saneado.nombre,
          calorias: saneado.calorias,
          proteinas: saneado.proteinas,
          carbohidratos: saneado.carbohidratos,
          grasas: saneado.grasas,
          // Spec 188 (CA-3): la porción elegida; sin ninguna, 1 (la base no se acumula).
          ...(conPorcion ? { porcion: factor ?? 1 } : {}),
          // Spec 253 (CA-3): ingredientes con sus gramos ajustados y el texto de «Qué comiste».
          ingredientes,
          textoIA: descripcion.trim(),
        },
        tipo
      );
    } finally {
      guardandoRef.current = false;
      setGuardando(false);
    }
  };

  // Spec 091: el escáner rellena el formulario y borra lo de la IA (sus gramos eran de otro plato).
  const usarProducto = (v) => {
    setNombre(v.nombre);
    setDescripcion('');
    setValores({
      calorias: aTexto(v.calorias),
      proteinas: aTexto(v.proteinas),
      carbohidratos: aTexto(v.carbohidratos),
      grasas: aTexto(v.grasas),
    });
    setIngredientes([]);
    setFactor(null);
    setMacrosManuales(true);
    setErrorIA('');
    setEscaneando(false);
    anunciar('Datos del producto añadidos');
  };
  // Con el escáner abierto, cerrar (X o atrás de Android) vuelve al formulario.
  const hayCambios =
    nombre.trim() !== inicial.nombre ||
    tipo !== inicial.tipo ||
    CAMPOS_NUMERICOS.some(({ clave }) => valores[clave] !== inicial.valores[clave]) ||
    descripcion.trim() !== (typeof comidaInicial?.textoIA === 'string' ? comidaInicial.textoIA.trim() : '');
  const pedirCierre = useConfirmarDescarte({ hayCambios, onCerrar });
  const cerrar = escaneando ? () => setEscaneando(false) : pedirCierre;

  const titulo = escaneando ? 'Escanear código' : esEdicion ? 'Editar comida' : 'Registrar comida';

  return (
    <ModalAccesible visible={visible} transparent animationType="fade" onRequestClose={cerrar}>
      {/* Spec 029: el inset inferior no se usa; en Android edge-to-edge puede incluir el teclado. */}
      <View style={[styles.backdrop, { paddingTop: insets.top + TOKENS.spacing.md }]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardContainer}
        >
          <View
            style={styles.tarjetaModal}
          >
            <View style={styles.cabecera}>
              <Text style={styles.tituloCabecera} accessibilityRole="header" aria-level={2}>
                {titulo}
              </Text>
              <Tocable
                accessibilityRole="button"
                accessibilityLabel="Cerrar"
                style={styles.botonCerrar}
                onPress={cerrar}
              >
                <Feather name="x" size={20} color={TOKENS.colors.textSecondary} />
              </Tocable>
            </View>

            <ScrollView
              style={styles.scrollArea}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {escaneando ? (
                <EscanerCodigo onUsar={usarProducto} onVolver={() => setEscaneando(false)} />
              ) : (
              <>
              {!esEdicion ? (
                <Boton
                  variante="secundario"
                  icono="maximize"
                  texto="Escanear código de barras"
                  onPress={() => {
                    Keyboard.dismiss();
                    setEscaneando(true);
                  }}
                  anchoCompleto
                  style={propios.botonEscanear}
                />
              ) : null}
              <Text style={styles.etiquetaCampo}>Nombre del plato</Text>
              {/* Spec 311 (CA-2): el borde lo dibuja el View; así Android pinta el lado derecho aunque el texto se desplace. */}
              <View style={[styles.inputSimple, propios.campoNombre, propios.marcoNombre]}>
                <TextInput
                  accessibilityLabel="Nombre del plato, obligatorio"
                  style={propios.textoNombre}
                  value={nombre}
                  onChangeText={setNombre}
                  maxLength={LIMITE_NOMBRE_COMIDA}
                  placeholder="Ej. Pollo con arroz"
                  placeholderTextColor={TOKENS.colors.textMuted}
                />
              </View>
              {/* Spec 305 (CA-8): cerca del tope se ve cuánto queda (el tope lo pone `maxLength`, sin recorte al guardar). */}
              {nombre.length >= LIMITE_NOMBRE_COMIDA * 0.8 ? (
                <ContadorCaracteres actual={nombre.length} max={LIMITE_NOMBRE_COMIDA} />
              ) : null}

              {conIA ? (
                <>
                  <Text style={styles.etiquetaCampo}>Qué comiste (opcional)</Text>
                  <TextInput
                    accessibilityLabel="Qué comiste, para calcular con IA"
                    style={[styles.inputSimple, propios.multilinea]}
                    value={descripcion}
                    onChangeText={setDescripcion}
                    maxLength={LIMITE_DESCRIPCION_COMIDA}
                    multiline
                    placeholder="Ej. 150 g de pollo, una taza de arroz y ensalada con aceite"
                    placeholderTextColor={TOKENS.colors.textMuted}
                  />
                  <Tocable
                    accessibilityRole="button"
                    accessibilityLabel={calculando ? 'Calculando con IA' : 'Calcular calorías y macros con IA'}
                    aria-disabled={!puedeCalcular || undefined}
                    aria-busy={calculando || undefined}
                    disabled={!puedeCalcular}
                    estiloDesactivado={false}
                    onPress={calcularConIA}
                    style={[styles.botonSecundario, propios.botonIA, !puedeCalcular && propios.botonIAApagado]}
                  >
                    <DestelloIA tamano={16} style={propios.iconoIA} />
                    <Text style={styles.textoBotonSecundario}>{calculando ? 'Calculando…' : 'Calcular con IA'}</Text>
                  </Tocable>
                  {errorIA ? (
                    <Text style={propios.error} accessibilityRole="alert" accessibilityLiveRegion="polite">
                      {errorIA}
                    </Text>
                  ) : null}
                </>
              ) : null}

              <Text style={styles.etiquetaCampo}>Momento del día</Text>
              <SelectorMomento valor={tipo} onCambiar={setTipo} style={styles.selectorMomento} />

              {conPorcion ? (
                <>
                  <Text style={styles.etiquetaCampo}>Porción</Text>
                  <View style={propios.filaPorcion} accessibilityRole="radiogroup" accessibilityLabel="Porción">
                    {FACTORES_PORCION.map((f) => (
                      <Chip
                        key={f}
                        etiqueta={textoFactor(f)}
                        etiquetaAccesible={`${textoFactor(f)} ${f === 1 || f === 0.5 ? 'porción' : 'porciones'}`}
                        seleccionado={factor === f}
                        onPress={() => elegirPorcion(f)}
                      />
                    ))}
                  </View>
                  <Text style={styles.textoAyuda}>
                    Al cambiar las calorías, los macros se ajustan en proporción hasta que edites uno.
                  </Text>
                </>
              ) : null}
              <Text style={styles.etiquetaCampo}>Calorías y macros (opcionales)</Text>
              <View style={styles.gridMacros}>
                {CAMPOS_NUMERICOS.map((campo) => (
                  <View key={campo.clave} style={[styles.cajaMacro, erroresCampos[campo.clave] && propios.cajaConError]}>
                    <Text style={styles.etiquetaMacroInput}>{campo.titulo}</Text>
                    <TextInput
                      accessibilityLabel={campo.etiqueta}
                      aria-invalid={Boolean(erroresCampos[campo.clave]) || undefined}
                      style={[styles.inputMacro, valores[campo.clave] === '' && propios.inputMacroVacio]}
                      keyboardType={campo.teclado}
                      value={valores[campo.clave]}
                      onChangeText={(texto) => cambiarValor(campo.clave, texto)}
                      placeholder={campo.ejemplo}
                      placeholderTextColor={TOKENS.colors.textMuted}
                    />
                    {erroresCampos[campo.clave] ? (
                      <Text style={propios.errorCampo}>
                        {erroresCampos[campo.clave]}
                      </Text>
                    ) : null}
                  </View>
                ))}
              </View>
              {/* Spec 221: el aviso va pegado a la rejilla, a la vista y con salida. */}
              {kcalOtras !== null ? (
                <View style={propios.avisoMacros}>
                  <Feather name="alert-circle" size={16} color={TOKENS.colors.textPrimary} />
                  <Text style={propios.textoAvisoMacros}>{`Tus macros suman unas ${kcalOtras} kcal.`}</Text>
                  <Boton
                    variante="fantasma"
                    texto={`Usar ${kcalOtras} kcal`}
                    etiqueta={`Usar ${kcalOtras} kcal como calorías`}
                    onPress={() => {
                      setValores((prev) => ({ ...prev, calorias: String(kcalOtras) }));
                      setFactor(null);
                    }}
                  />
                </View>
              ) : null}
              <ListaIngredientes ingredientes={ingredientes} onCambiar={cambiarIngredientes} style={propios.lista} />
              {esEdicion && typeof onGuardarEnMisComidas === 'function' ? (
                <>
                  <Boton
                    variante="secundario"
                    icono="bookmark"
                    texto="Guardar en Mis comidas"
                    etiqueta="Guardar en Mis comidas, para añadirla otro día en dos toques"
                    onPress={guardarEnMisComidas}
                    anchoCompleto
                    style={propios.botonMisComidas}
                  />
                  {mensajeMisComidas ? (
                    <Text style={styles.textoAyuda} accessibilityLiveRegion="polite" aria-live="polite">
                      {mensajeMisComidas}
                    </Text>
                  ) : null}
                </>
              ) : null}
              {sinCalorias && kcalMacros > 0 ? (
                <Text style={styles.textoAyuda}>{`Se guardará con ${kcalMacros} kcal, calculadas con los macros.`}</Text>
              ) : null}
              {sinCalorias && !(kcalMacros > 0) ? (
                <Text style={styles.textoAyuda}>
                  {conIA
                    ? 'Sin calorías, esta comida no sumará a tu meta. Puedes añadirlas después tocando la comida o usar «Calcular con IA».'
                    : 'Sin calorías, esta comida no sumará a tu meta. Puedes añadirlas después tocando la comida.'}
                </Text>
              ) : null}
              {!nombreValido ? (
                <Text style={styles.textoAyuda}>Escribe el nombre del plato para poder guardar.</Text>
              ) : null}
              </>
              )}
            </ScrollView>

            {escaneando ? null : (
            <View style={styles.footerAcciones}>
              <Tocable
                accessibilityRole="button"
                accessibilityLabel="Cancelar"
                style={styles.botonSecundario}
                onPress={pedirCierre}
              >
                <Text style={styles.textoBotonSecundario}>Cancelar</Text>
              </Tocable>
              <Tocable
                accessibilityRole="button"
                accessibilityLabel={esEdicion ? 'Guardar cambios' : 'Guardar en mi día'}
                aria-disabled={deshabilitado || undefined}
                aria-busy={guardando || undefined}
                style={[styles.botonPrimario, deshabilitado && styles.botonDeshabilitado]}
                onPress={guardar}
                disabled={deshabilitado}
                estiloDesactivado={false}
              >
                <Feather
                  name="check"
                  size={16}
                  color={deshabilitado ? TOKENS.colors.textMuted : TOKENS.colors.textInverse}
                  style={{ marginRight: 6 }}
                />
                <Text style={[styles.textoBotonPrimario, deshabilitado && styles.textoDeshabilitado]}>
                  {esEdicion ? 'Guardar cambios' : 'Guardar'}
                </Text>
              </Tocable>
            </View>
            )}
          </View>
        </KeyboardAvoidingView>
      </View>
    </ModalAccesible>
  );
}

const propios = StyleSheet.create({
  // Spec 314 (CA-5): vacío, el ejemplo «Ej. 450» va sin negrita para no parecer un valor.
  inputMacroVacio: { fontWeight: '400' },
  multilinea: { minHeight: 72, textAlignVertical: 'top', paddingTop: TOKENS.spacing.sm },
  iconoIA: { marginRight: TOKENS.spacing.xs },
  botonIA: { flex: 0, marginRight: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: TOKENS.spacing.md },
  botonIAApagado: { opacity: 0.5 },
  error: { ...TOKENS.typography.callout, color: TOKENS.colors.danger, marginBottom: TOKENS.spacing.md },
  lista: { marginTop: TOKENS.spacing.md },
  errorCampo: { ...TOKENS.typography.caption, color: TOKENS.colors.danger, marginTop: TOKENS.spacing.xs },
  // Spec 104: el borde lo dibuja la caja de la macro, así que el error la pone en rojo a ella.
  cajaConError: { borderBottomColor: TOKENS.colors.danger }, // Spec 299: la raya del campo
  botonEscanear: { marginBottom: TOKENS.spacing.md },
  // Spec 307 (CA-6f): en Android el campo de una línea crecía con el texto y se cortaba por la derecha;
  // se ata al ancho de la tarjeta. Spec 308 (CA-5): sin `maxWidth: '100%'`, que al redondear lo hacía 1–2 px más ancho.
  campoNombre: { alignSelf: 'stretch' },
  marcoNombre: { justifyContent: 'center', paddingHorizontal: 0 },
  textoNombre: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.md,
    minHeight: TOKENS.touchTarget.minSize,
    paddingHorizontal: TOKENS.spacing.sm + 4,
  },
  filaPorcion: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm, marginBottom: TOKENS.spacing.sm },
  botonMisComidas: { marginTop: TOKENS.spacing.md, marginBottom: TOKENS.spacing.sm },
  avisoMacros: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: TOKENS.spacing.xs, marginTop: TOKENS.spacing.sm },
  textoAvisoMacros: { ...TOKENS.typography.callout, color: TOKENS.colors.textPrimary, flexShrink: 1 },
});
