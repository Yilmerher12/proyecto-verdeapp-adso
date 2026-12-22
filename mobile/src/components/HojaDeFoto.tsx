import { Camera, ImageIcon } from "lucide-react-native";
import { Pressable, StyleSheet, Text } from "react-native";
import { useTranslation } from "react-i18next";

import { HojaInferior } from "@/components/HojaInferior";
import { Tiempos } from "@/constants/animaciones";
import { Espacios, Medidas } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La hoja inferior para elegir de dónde viene una foto: dos filas con ícono, «Tomar foto» y «Elegir de la galería».
// ¿Para qué? Una sola hoja para las tres listas de elegir foto de la app (la imagen adjunta, la foto de perfil y la evidencia de una
//           auditoría), que antes eran la lista del sistema (`Alert.alert`) y se veía distinta en Android y en iPhone (issue #880).
// ¿Impacto? Al tocar una fila cierra la hoja y, cuando ya terminó de bajar, llama a `alElegir` con el origen: en iPhone no se puede abrir
//           el selector de fotos mientras otra ventana sigue en pantalla. Quien la usa solo abre y cierra la hoja con `visible`.
export function HojaDeFoto({
  visible,
  alCerrar,
  titulo,
  alElegir,
}: {
  visible: boolean;
  alCerrar: () => void;
  titulo: string;
  alElegir: (origen: "camara" | "galeria") => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();

  function elegir(origen: "camara" | "galeria") {
    alCerrar();
    setTimeout(() => alElegir(origen), Tiempos.hoja + 50);
  }

  const opciones = [
    { origen: "camara", Icono: Camera, texto: t("profile.photo.takePhoto") },
    { origen: "galeria", Icono: ImageIcon, texto: t("profile.photo.chooseFromGallery") },
  ] as const;

  return (
    <HojaInferior alCerrar={alCerrar} estiloHoja={styles.hoja} visible={visible}>
      <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
        {titulo}
      </Text>
      {opciones.map(({ origen, Icono, texto }, i) => (
        <Pressable
          key={origen}
          accessibilityRole="button"
          onPress={() => elegir(origen)}
          style={[
            styles.fila,
            i < opciones.length - 1 && {
              borderBottomWidth: Medidas.lineaFina,
              borderBottomColor: theme.border,
            },
          ]}
        >
          <Icono size={24} color={theme.text} />
          <Text style={[styles.texto, { color: theme.text }]}>{texto}</Text>
        </Pressable>
      ))}
    </HojaInferior>
  );
}

const styles = StyleSheet.create({
  hoja: { paddingHorizontal: Espacios.l, paddingBottom: Espacios.xl },
  titulo: { fontSize: 17, fontWeight: "700", paddingBottom: Espacios.s },
  fila: {
    flexDirection: "row",
    alignItems: "center",
    gap: Espacios.m,
    minHeight: Medidas.alturaTactil,
    paddingVertical: Espacios.s,
  },
  texto: { fontSize: 16 },
});
