import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { useTranslation } from "react-i18next";

import { api } from "@/api/cliente";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { Boton } from "@/components/Boton";
import { Tarjeta } from "@/components/Tarjeta";
import { useConfirmar } from "@/components/VentanaConfirmacion";
import { useTheme } from "@/hooks/use-theme";
import { Check, Copy, RefreshCw } from "lucide-react-native";

// ¿Qué? El código de acceso del conjunto, para compartirlo con los residentes: se copia con un toque y se puede regenerar.
// ¿Para qué? Es `CodigoAccesoConjunto.tsx` de la web. Con el código, los residentes se registran en el conjunto.
// ¿Impacto? «Regenerar» siempre pide confirmación: el código actual deja de funcionar de inmediato y quien aún no se haya registrado
//           necesita el nuevo. Se hace con `POST …/regenerar-codigo-acceso`; al terminar se vuelven a pedir los conjuntos (`alRegenerar`)
//           para ver el código nuevo. Si falla, el motivo sale debajo y el código anterior sigue valiendo. Copiar usa `expo-clipboard`
//           y avisa «Código copiado» con texto y con lector de pantalla.
export function CodigoAccesoAdmin({
  idConjunto,
  codigoAcceso,
  alRegenerar,
}: {
  idConjunto: string;
  codigoAcceso: string;
  alRegenerar: () => Promise<void> | void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const k = "adminConjunto.codigo";
  const [copiado, setCopiado] = useState(false);
  const [regenerando, setRegenerando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (temporizador.current) clearTimeout(temporizador.current);
    },
    [],
  );

  async function copiar() {
    await Clipboard.setStringAsync(codigoAcceso);
    setCopiado(true);
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => setCopiado(false), 2000);
  }

  async function regenerar() {
    setRegenerando(true);
    setError(null);
    try {
      await api.post(
        `/api/v1/conjunto-panel/mis-conjuntos/${idConjunto}/regenerar-codigo-acceso`,
        {},
      );
      await alRegenerar();
    } catch (fallo) {
      setError(mensajeDeError(fallo, t(`${k}.errorDefault`), t));
    } finally {
      setRegenerando(false);
    }
  }

  const { pedirConfirmacion, ventana } = useConfirmar();
  function confirmar() {
    pedirConfirmacion({
      titulo: t(`${k}.confirmTitle`),
      mensaje: t(`${k}.confirmWarning`),
      confirmar: t(`${k}.confirmButton`),
      alConfirmar: () => void regenerar(),
    });
  }

  return (
    <Tarjeta estilo={styles.tarjeta}>
      <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
        {t(`${k}.title`)}
      </Text>
      <Text
        accessibilityLabel={t(`${k}.codigoAria`, { codigo: codigoAcceso.split("").join(" ") })}
        selectable
        style={[styles.codigo, { color: theme.text, backgroundColor: theme.inset }]}
      >
        {codigoAcceso}
      </Text>
      <Text style={{ color: theme.textMuted, fontSize: 13 }}>{t(`${k}.description`)}</Text>

      <View style={styles.botones}>
        <Boton
          accesibilidad={t(`${k}.copyAria`)}
          alPresionar={() => void copiar()}
          estilo={styles.boton}
          etiqueta={copiado ? t(`${k}.copied`) : t(`${k}.copy`)}
          icono={copiado ? Check : Copy}
          variante="secundario"
        />
        <Boton
          alPresionar={confirmar}
          cargando={regenerando}
          estilo={styles.boton}
          etiqueta={regenerando ? t(`${k}.regenerating`) : t(`${k}.regenerateButton`)}
          icono={RefreshCw}
          variante="secundario"
        />
      </View>

      {/* ¿Qué? Aviso de que ya se copió, para quien usa lector de pantalla (el texto del botón cambia pero no se anuncia solo). */}
      <Text accessibilityLiveRegion="polite" style={styles.oculto}>
        {copiado ? t(`${k}.copiedAria`) : ""}
      </Text>
      {error ? (
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {error}
        </Text>
      ) : null}
      {ventana}
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  tarjeta: { padding: 14, gap: 10 },
  titulo: { fontSize: 15, fontWeight: "700" },
  codigo: {
    fontFamily: "monospace",
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: 4,
    textAlign: "center",
    borderRadius: 8,
    paddingVertical: 12,
  },
  botones: { flexDirection: "row", gap: 10 },
  boton: { flex: 1, paddingHorizontal: 8 },
  oculto: { position: "absolute", width: 1, height: 1, opacity: 0 },
});
