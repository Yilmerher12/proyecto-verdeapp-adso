import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import {
  descargarYCompartir,
  DescargaRechazada,
  SinMenuDeCompartir,
  type ArchivoADescargar,
} from "@/api/descargas";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Un botón que descarga un archivo del backend y abre el menú de compartir del teléfono, con su estado («Generando PDF...») y el
//       motivo si falla.
// ¿Para qué? Es la parte visible de la descarga de la web (`descargarArchivo`): «Descargar PDF» de Desempeño y las descargas de la Agenda
//           (issue #798) la comparten. La lógica está en `api/descargas.ts`.
// ¿Impacto? Mientras genera, el botón se apaga y no se puede tocar otra vez. Si falla, se queda en pantalla el motivo (el que escribió el
//           backend, «sin conexión» o el texto de respaldo) y el botón sigue disponible. Mide al menos 48 px. `secundario` lo dibuja con fondo suave y borde, para cuando no es la acción principal de la pantalla.
export function BotonDescargar({
  etiqueta,
  generando,
  respaldoDeError,
  archivo,
  deshabilitado = false,
  secundario = false,
  alTerminar,
}: {
  etiqueta: string;
  generando: string;
  respaldoDeError: string;
  archivo: () => ArchivoADescargar;
  deshabilitado?: boolean;
  secundario?: boolean;
  // Se llama cuando el menú de compartir ya se abrió; la hoja «Descargar» de la Agenda lo usa para avisar «Archivo descargado.».
  alTerminar?: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [bajando, setBajando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function descargar() {
    setBajando(true);
    setError(null);
    try {
      await descargarYCompartir(archivo());
      alTerminar?.();
    } catch (fallo) {
      setError(
        fallo instanceof SinMenuDeCompartir
          ? t("descargas.sinMenu")
          : fallo instanceof DescargaRechazada
            ? fallo.message
            : mensajeDeError(fallo, respaldoDeError, t),
      );
    } finally {
      setBajando(false);
    }
  }

  const apagado = deshabilitado || bajando;
  return (
    <View style={styles.grupo}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: apagado, busy: bajando }}
        disabled={apagado}
        onPress={() => void descargar()}
        style={[styles.boton, { backgroundColor: theme.accent, opacity: apagado ? 0.5 : 1 }]}
      >
        {bajando ? <ActivityIndicator color={theme.onAccent} /> : null}
        <Text style={{ color: theme.onAccent, fontSize: 16, fontWeight: "600" }}>
          {bajando ? generando : etiqueta}
        </Text>
      </Pressable>
      {error ? (
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: 8 },
  boton: {
    minHeight: 48,
    borderRadius: 8,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
});
