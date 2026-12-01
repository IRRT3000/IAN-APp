/**
 * Spec 148: compartir el análisis de la IA y los récords.
 * CA-1 (botón «Compartir» solo con análisis), CA-2 (tarjeta 9:16 con veredicto, viñetas, próxima vez y «IXN»),
 * CA-3 (insignia «Récord» solo con récord), CA-4 (captura a 1080 × 1920 y aviso si falla).
 */
import "../test-utils/setupComponentes";
import React from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import * as Sharing from "expo-sharing";
import { captureRef } from "react-native-view-shot";
import TarjetaAnalisisSesion from "../src/components/entrenamientos/TarjetaAnalisisSesion";
import ModalCompartirEntreno, {
  AVISO_ERROR_COMPARTIR,
} from "../src/components/entrenamientos/ModalCompartirEntreno";
import TarjetaCompartirAnalisis from "../src/components/entrenamientos/TarjetaCompartirAnalisis";
import {
  VARIANTES_TARJETA,
  varianteTarjeta,
} from "../src/components/entrenamientos/TarjetaCompartirEntreno";
import {
  claveAnalisisSesion,
  __reiniciarAnalisisSesionParaTests,
} from "../src/services/analisisSesion";
import { obtenerFechaLocal } from "../src/utils/dateUtilsLocal";
import {
  datosSesionParaCompartir,
  fechaCompartirAnalisis,
  textoRecordCompartir,
  tituloSesionCompartir,
} from "../src/utils/tarjetaCompartir";

const HOY = obtenerFechaLocal();
const reg = (id, ejercicio, fecha, peso, repeticiones = 5) => ({
  id,
  ejercicio,
  fecha,
  creadoEn: 1,
  grupoMuscular: "Piernas",
  implemento: "Barra",
  series: 1,
  repeticiones,
  pesoMaximo: peso,
  seriesDetalle: [{ serie: 1, peso, repeticiones }],
});
const ANTES = reg("a0", "Sentadilla", "2026-01-05", 60);
const HOY_RECORD = reg("h1", "Sentadilla", HOY, 70);
const HOY_SIN_RECORD = reg("h2", "Sentadilla", HOY, 50);

const ANALISIS = {
  resumen: "Sesión sólida: subes 10 kg en sentadilla.",
  puntos: ["Igualas tus repeticiones.", "Buen descanso.", "Técnica estable."],
  sugerencia: { ejercicio: "Sentadilla", texto: "Sube a 72,5 kg." },
};

const vaciar = async () => {
  await act(async () => {});
  await act(async () => {});
};

beforeEach(async () => {
  await AsyncStorage.clear();
  __reiniciarAnalisisSesionParaTests();
});

describe("utilidades", () => {
  test("datosSesionParaCompartir marca el récord con su peso y nombra cada ejercicio una vez", () => {
    const otro = reg("h3", "Press banca", HOY, 40);
    const d = datosSesionParaCompartir({
      registros: [HOY_RECORD, otro],
      entrenamientos: [ANTES, HOY_RECORD, otro],
    });
    expect(d.ejercicios).toEqual(["Sentadilla", "Press banca"]);
    expect(d.records).toEqual([{ ejercicio: "Sentadilla", peso: 70 }]);
    expect(
      datosSesionParaCompartir({
        registros: [HOY_SIN_RECORD],
        entrenamientos: [ANTES, HOY_SIN_RECORD],
      }).records,
    ).toEqual([]);
  });

  test("la insignia muestra el récord de mayor peso", () => {
    expect(
      textoRecordCompartir([
        { ejercicio: "Remo", peso: 50 },
        { ejercicio: "Sentadilla", peso: 70 },
      ]),
    ).toBe("Récord · Sentadilla 70 kg");
    expect(textoRecordCompartir([])).toBeNull();
  });

  test("título: un ejercicio por su nombre; varios, «Sesión de hoy · N ejercicios»", () => {
    expect(tituloSesionCompartir(["Sentadilla"], HOY, HOY)).toBe("Sentadilla");
    expect(tituloSesionCompartir(["A", "B", "C"], HOY, HOY)).toBe(
      "Sesión de hoy · 3 ejercicios",
    );
    expect(tituloSesionCompartir(["A", "B"], "2026-01-05", "2026-12-01")).toBe(
      "Sesión · 2 ejercicios",
    );
  });

  test("fecha legible con fechaLegibleIA y mayúscula inicial", () => {
    expect(fechaCompartirAnalisis("2026-12-01", "2026-12-01")).toBe(
      "Martes 1 de diciembre",
    );
    expect(fechaCompartirAnalisis("2025-12-01", "2026-12-01")).toBe(
      "Lunes 1 de diciembre de 2025",
    );
  });

  test("la variante desconocida o ausente es «entreno» (4:5) y «análisis» va a 9:16", () => {
    expect(varianteTarjeta(undefined)).toBe("entreno");
    expect(varianteTarjeta("otra")).toBe("entreno");
    expect(VARIANTES_TARJETA.entreno.captura).toEqual({
      width: 1080,
      height: 1350,
    });
    expect(VARIANTES_TARJETA.analisis.captura).toEqual({
      width: 1080,
      height: 1920,
    });
    const { ancho, alto } = VARIANTES_TARJETA.analisis;
    expect(alto / ancho).toBeCloseTo(16 / 9, 5);
  });
});

describe("CA-2 y CA-3: la tarjeta del análisis", () => {
  test("pinta veredicto, hasta 3 viñetas, próxima vez y la marca, sin perfil", async () => {
    await render(
      <TarjetaCompartirAnalisis
        fecha={HOY}
        analisis={{
          ...ANALISIS,
          puntos: [...ANALISIS.puntos, "Cuarta viñeta"],
        }}
        datosSesion={{ ejercicios: ["Sentadilla"], records: [] }}
      />,
    );
    expect(screen.getByTestId("tarjeta-analisis-veredicto")).toHaveTextContent(
      ANALISIS.resumen,
    );
    ANALISIS.puntos.forEach((p) => expect(screen.getByText(p)).toBeTruthy());
    expect(screen.queryByText("Cuarta viñeta")).toBeNull();
    expect(screen.getByText("Próxima vez · Sentadilla")).toBeTruthy();
    expect(screen.getByText("Sube a 72,5 kg.")).toBeTruthy();
    expect(screen.getByText("IXN")).toBeTruthy();
    expect(screen.getByText("Sentadilla")).toBeTruthy();
    expect(screen.queryByTestId("tarjeta-analisis-record")).toBeNull();
    const textos = JSON.stringify(screen.toJSON());
    expect(textos).not.toMatch(/pesoKgActual|fechaNacimiento|kg corporal/);
  });

  test("con récord lleva la insignia «Récord» con el peso", async () => {
    await render(
      <TarjetaCompartirAnalisis
        fecha={HOY}
        analisis={ANALISIS}
        datosSesion={{
          ejercicios: ["Sentadilla"],
          records: [{ ejercicio: "Sentadilla", peso: 70 }],
        }}
      />,
    );
    expect(screen.getByTestId("tarjeta-analisis-record")).toBeTruthy();
    expect(screen.getByText("Récord · Sentadilla 70 kg")).toBeTruthy();
    expect(screen.getByRole("image").props.accessibilityLabel).toContain(
      "Récord · Sentadilla 70 kilos",
    );
  });

  test("sin sugerencia no hay «Próxima vez»", async () => {
    await render(
      <TarjetaCompartirAnalisis
        fecha={HOY}
        analisis={{ ...ANALISIS, sugerencia: null }}
        datosSesion={null}
      />,
    );
    expect(screen.queryByTestId("tarjeta-analisis-proxima")).toBeNull();
  });
});

describe("CA-4: el modal en la variante «análisis»", () => {
  const montar = () =>
    render(
      <ModalCompartirEntreno
        visible
        variante="analisis"
        fecha={HOY}
        analisis={ANALISIS}
        datosSesion={{ ejercicios: ["Sentadilla"], records: [] }}
        onCerrar={jest.fn()}
      />,
    );

  test("captura la tarjeta a 1080 × 1920 y la comparte como PNG", async () => {
    await montar();
    expect(screen.getByText("Compartir análisis")).toBeTruthy();
    await fireEvent.press(
      screen.getByRole("button", { name: "Compartir imagen del análisis" }),
    );
    await vaciar();
    expect(captureRef).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ format: "png", width: 1080, height: 1920 }),
    );
    expect(Sharing.shareAsync).toHaveBeenCalledWith(
      "file://captura.png",
      expect.objectContaining({
        mimeType: "image/png",
        dialogTitle: "Compartir análisis",
      }),
    );
  });

  test("un fallo al capturar muestra el aviso", async () => {
    captureRef.mockRejectedValueOnce(new Error("falló"));
    await montar();
    await fireEvent.press(
      screen.getByRole("button", { name: "Compartir imagen del análisis" }),
    );
    expect(await screen.findByText(AVISO_ERROR_COMPARTIR)).toBeTruthy();
  });
});

describe("CA-1: botón «Compartir» en la tarjeta del análisis", () => {
  const NOMBRE = "Compartir el análisis de la sesión como imagen";
  const guardar = () =>
    AsyncStorage.setItem(
      claveAnalisisSesion(HOY),
      JSON.stringify({ fecha: HOY, analisis: ANALISIS, creadoEn: 1 }),
    );

  test("no aparece sin análisis", async () => {
    await render(
      <TarjetaAnalisisSesion
        fecha={HOY}
        registrosDelDia={[HOY_RECORD]}
        entrenamientos={[ANTES, HOY_RECORD]}
        puedeCompartir
      />,
    );
    await vaciar();
    expect(screen.queryByRole("button", { name: NOMBRE })).toBeNull();
  });

  test("no aparece si el sistema no puede compartir", async () => {
    await guardar();
    await render(
      <TarjetaAnalisisSesion
        fecha={HOY}
        registrosDelDia={[HOY_RECORD]}
        entrenamientos={[ANTES, HOY_RECORD]}
      />,
    );
    await vaciar();
    expect(screen.getByTestId("analisis-sesion")).toBeTruthy();
    expect(screen.queryByRole("button", { name: NOMBRE })).toBeNull();
  });

  test("con análisis abre el modal con la tarjeta del análisis y el récord del día", async () => {
    await guardar();
    await render(
      <TarjetaAnalisisSesion
        fecha={HOY}
        registrosDelDia={[HOY_RECORD]}
        entrenamientos={[ANTES, HOY_RECORD]}
        puedeCompartir
      />,
    );
    await vaciar();
    await fireEvent.press(screen.getByRole("button", { name: NOMBRE }));
    expect(await screen.findByText("Compartir análisis")).toBeTruthy();
    expect(screen.getByTestId("tarjeta-compartir-analisis")).toBeTruthy();
    expect(screen.getByText("Récord · Sentadilla 70 kg")).toBeTruthy();
  });

  test("sin récord la tarjeta no lleva insignia", async () => {
    await guardar();
    await render(
      <TarjetaAnalisisSesion
        fecha={HOY}
        registrosDelDia={[HOY_SIN_RECORD]}
        entrenamientos={[ANTES, HOY_SIN_RECORD]}
        puedeCompartir
      />,
    );
    await vaciar();
    await fireEvent.press(screen.getByRole("button", { name: NOMBRE }));
    expect(
      await screen.findByTestId("tarjeta-compartir-analisis"),
    ).toBeTruthy();
    expect(screen.queryByTestId("tarjeta-analisis-record")).toBeNull();
  });
});
