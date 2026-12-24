import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { type LucideIcon } from "lucide-react-native";

import {
  descargarYCompartir,
  DescargaRechazada,
  SinMenuDeCompartir,
  type ArchivoADescargar,
} from "@/api/descargas";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { Boton } from "@/components/Boton";
import { Espacios } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Un botón que descarga un archivo del backend y abre el menú de compartir del teléfono, con su estado («Generando PDF...») y el
//       motivo si falla.
// ¿Para qué? Es la parte visible de la descarga de la web (`descargarArchivo`): «Descargar PDF» de Desempeño y las descargas de la Agenda
//           (issue #798) la comparten. La lógica está en `api/descargas.ts`.
// ¿Impacto? Mientras genera, el botón se apaga y no se puede tocar otra vez. Si falla, se queda en pantalla el motivo (el que escribió el
//           backend, «sin conexión» o el texto de respaldo) y el botón sigue disponible. Es el `Boton` común (píldora, 48 px). Regla de una sola acción principal por pantalla (issue #862): es verde (principal) cuando descargar es lo único que se puede hacer en la pantalla (Desempeño) y `secundario` cuando la pantalla ya tiene otra acción principal.
export function BotonDescargar({
  etiqueta,
  generando,
  respaldoDeError,
  archivo,
  deshabilitado = false,
  secundario = false,
  icono,
  accesibilidad,
  alTerminar,
}: {
  etiqueta: string;
  generando: string;
  respaldoDeError: string;
  archivo: () => ArchivoADescargar;
  deshabilitado?: boolean;
  secundario?: boolean;
  icono?: LucideIcon;
  // Para el lector de pantalla, cuando la etiqueta sola no dice qué se descarga.
  accesibilidad?: string;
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

  return (
    <View style={styles.grupo}>
      <Boton
        accesibilidad={bajando ? undefined : accesibilidad}
        alPresionar={() => void descargar()}
        icono={icono}
        cargando={bajando}
        deshabilitado={deshabilitado}
        etiqueta={bajando ? generando : etiqueta}
        variante={secundario ? "secundario" : "principal"}
      />
      {error ? (
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: Espacios.s },
});
