import { Image } from "expo-image";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { problemaDeImagen, type ArchivoParaSubir } from "@/api/subida";
import { HojaDeFoto } from "@/components/HojaDeFoto";
import { Tarjeta } from "@/components/Tarjeta";
import { useTheme } from "@/hooks/use-theme";
import { elegirImagen } from "@/imagenes/selector";
import { Plus, X } from "lucide-react-native";

// ¿Qué? De 1 a 3 fotos por auditoría (la web también las limita a 3).
export const MAXIMO_FOTOS = 3;

// ¿Qué? El campo «Fotos de evidencia (1 a 3)»: miniaturas con su botón de quitar, y «Agregar foto», que abre `HojaDeFoto` (cámara o galería).
// ¿Para qué? Es la parte de fotos de `AuditoriaConjuntoForm.tsx` de la web. Las fotos son obligatorias: el formulario no deja
//           enviar sin al menos una.
// ¿Impacto? Las fotos solo se guardan en la pantalla (no se suben aún): se envían todas juntas con la auditoría, así que si el
//           envío falla siguen aquí y no hay que volver a tomarlas. Una foto que no sea JPG, PNG o WEBP, o pase de 5 MB, se
//           rechaza antes de agregarla y se dice por qué. La cámara pide permiso la primera vez. Cada botón mide 44 px o más.
export function FotosEvidencia({
  fotos,
  alCambiar,
  deshabilitado = false,
}: {
  fotos: ArchivoParaSubir[];
  alCambiar: (fotos: ArchivoParaSubir[]) => void;
  deshabilitado?: boolean;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [aviso, setAviso] = useState<string | null>(null);
  const [eligiendo, setEligiendo] = useState(false);
  const llena = fotos.length >= MAXIMO_FOTOS;

  async function elegir(origen: "camara" | "galeria") {
    setAviso(null);
    const elegida = await elegirImagen(origen, false);
    if (elegida.estado === "sinPermiso") setAviso(t("profile.photo.noCameraPermission"));
    if (elegida.estado !== "ok") return;
    const problema = problemaDeImagen(elegida.archivo);
    if (problema) {
      setAviso(problema === "tipo" ? t("subida.tipoNoPermitido") : t("subida.muyPesada"));
      return;
    }
    alCambiar([...fotos, elegida.archivo].slice(0, MAXIMO_FOTOS));
  }

  return (
    <Tarjeta>
      <View style={styles.encabezado}>
        <Text style={[styles.etiqueta, { color: theme.text }]}>
          {t("auditorias.form.fotosLabel")}
        </Text>
        <Text style={{ color: theme.textMuted }}>
          {t("auditorias.form.fotosContador", { n: fotos.length, max: MAXIMO_FOTOS })}
        </Text>
      </View>
      <View style={styles.fila}>
        {fotos.map((foto, i) => (
          <View key={foto.uri} style={styles.miniatura}>
            <Image
              accessibilityLabel={t("auditorias.form.fotoAria", { n: i + 1 })}
              source={{ uri: foto.uri }}
              contentFit="cover"
              style={[styles.foto, { backgroundColor: theme.inset }]}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("auditorias.form.quitarFoto", { n: i + 1 })}
              disabled={deshabilitado}
              hitSlop={4}
              onPress={() => alCambiar(fotos.filter((_, j) => j !== i))}
              style={[styles.quitar, { backgroundColor: theme.panel, borderColor: theme.border }]}
            >
              <X size={14} color={theme.text} />
            </Pressable>
          </View>
        ))}
        {!llena ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              fotos.length === 0
                ? t("auditorias.form.agregarFoto")
                : t("auditorias.form.agregarOtra")
            }
            accessibilityState={{ disabled: deshabilitado }}
            disabled={deshabilitado}
            onPress={() => setEligiendo(true)}
            style={[
              styles.agregar,
              { borderColor: theme.borderControl, backgroundColor: theme.inset },
            ]}
          >
            <Plus size={24} color={theme.text} />
          </Pressable>
        ) : null}
      </View>
      {llena ? (
        <Text style={{ color: theme.textMuted }}>{t("auditorias.form.maximoAlcanzado")}</Text>
      ) : null}
      <Text style={{ color: theme.textMuted, fontSize: 12 }}>{t("auditorias.form.fotosHint")}</Text>
      {aviso ? (
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {aviso}
        </Text>
      ) : null}

      <HojaDeFoto
        alCerrar={() => setEligiendo(false)}
        alElegir={(origen) => void elegir(origen)}
        titulo={t("auditorias.form.agregarFoto")}
        visible={eligiendo}
      />
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  encabezado: { flexDirection: "row", justifyContent: "space-between" },
  etiqueta: { fontSize: 14, fontWeight: "700" },
  fila: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  miniatura: { width: 88, height: 88 },
  foto: { width: 88, height: 88, borderRadius: 12 },
  quitar: {
    position: "absolute",
    top: -8,
    right: -8,
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  agregar: {
    width: 88,
    height: 88,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
  },
});
