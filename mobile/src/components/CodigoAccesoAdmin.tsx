import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";

import { api } from "@/api/cliente";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { Tarjeta } from "@/components/Tarjeta";
import { useConfirmar } from "@/components/VentanaConfirmacion";
import { useTheme } from "@/hooks/use-theme";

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
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(`${k}.copyAria`)}
          onPress={() => void copiar()}
          style={[styles.boton, { borderColor: theme.borderControl, borderWidth: 1 }]}
        >
          <SymbolView
            name={
              copiado
                ? { ios: "checkmark", android: "check" }
                : { ios: "doc.on.doc", android: "content_copy" }
            }
            size={18}
            tintColor={theme.link}
          />
          <Text style={[styles.textoBoton, { color: theme.link }]}>
            {copiado ? t(`${k}.copied`) : t(`${k}.copy`)}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: regenerando, busy: regenerando }}
          disabled={regenerando}
          onPress={confirmar}
          style={[styles.boton, { borderColor: theme.borderControl, borderWidth: 1 }]}
        >
          {regenerando ? (
            <ActivityIndicator color={theme.link} />
          ) : (
            <SymbolView
              name={{ ios: "arrow.clockwise", android: "refresh" }}
              size={18}
              tintColor={theme.link}
            />
          )}
          <Text style={[styles.textoBoton, { color: theme.link }]}>
            {regenerando ? t(`${k}.regenerating`) : t(`${k}.regenerateButton`)}
          </Text>
        </Pressable>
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
  boton: {
    flex: 1,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 8,
    paddingHorizontal: 8,
  },
  textoBoton: { fontSize: 15, fontWeight: "600" },
  oculto: { position: "absolute", width: 1, height: 1, opacity: 0 },
});
