import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";

import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import { useSesion } from "@/auth/SesionProvider";
import { enlaceDeLlamada } from "@/directorio/enlaces";
import { InfoPlegable } from "@/components/InfoPlegable";
import { ListaPaginada } from "@/components/ListaPaginada";
import { useTheme } from "@/hooks/use-theme";

type Reciclador = components["schemas"]["RecicladorDirectorioResponse"];

// ¿Qué? Lo máximo que acepta el servidor en una sola petición (`limit` hasta 100). Esta lista no tiene `offset`.
const MAXIMO = 100;

// ¿Qué? `GET /directorio/recicladores` devuelve una lista simple, no `{items, total}`: se arma ese formato para reutilizar la
//       lista de la base (estados de cargando, error con «Reintentar», vacío y recarga con el dedo).
// ¿Impacto? Como `total` es igual a lo recibido, la lista nunca pide un segundo bloque. Si algún día una localidad pasa de 100
//           recicladores, el servidor tendrá que paginar este endpoint.
async function pedir() {
  const { data } = await api.get<Reciclador[]>("/api/v1/directorio/recicladores", {
    params: { limit: MAXIMO },
  });
  return { items: data, total: data.length };
}

// ¿Qué? Los recicladores de la localidad del Residente, cada uno con su botón «Llamar».
// ¿Para qué? Es la pestaña «Recicladores» del Directorio (prototipo del Residente, sección 6.1). La localidad es fija (HU-006,
//           CA-006.6): se muestra «Tu localidad: …» y no se puede cambiar; el servidor además la fuerza para este rol.
// ¿Impacto? El teléfono solo llega si el reciclador lo autorizó; sin él (o con uno que no sirve para marcar) dice «No comparte su
//           teléfono». «Llamar» abre el marcador del teléfono (`tel:`) y mide 44 px. Si el perfil no trae localidad, lo avisa.
export function ListaRecicladores() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { perfil } = useSesion();
  const localidad = perfil?.nombre_localidad;

  const encabezado = (
    <View style={styles.encabezado}>
      <View style={styles.localidad}>
        <SymbolView
          name={{ ios: "mappin.and.ellipse", android: "location_on" }}
          size={18}
          tintColor={theme.textMuted}
        />
        <Text style={{ color: theme.text, fontWeight: "600" }}>
          {localidad
            ? t("directorio.ownLocality", { localidad })
            : t("directorio.ownLocalityUnknown")}
        </Text>
      </View>
      <InfoPlegable titulo={t("directorio.infoRecicladores.titulo")}>
        <Text style={{ color: theme.text }}>{t("directorio.infoRecicladores.descripcion")}</Text>
        <Text style={{ color: theme.text }}>{t("directorio.infoRecicladores.paraQueSirve")}</Text>
        <Text style={[styles.menor, { color: theme.textMuted }]}>
          {t("directorio.infoRecicladores.fuenteTexto")}
        </Text>
      </InfoPlegable>
    </View>
  );

  return (
    <ListaPaginada<Reciclador>
      pedir={pedir}
      clave="recicladores"
      keyExtractor={(r) => r.id_reciclador}
      encabezado={encabezado}
      vacio={{
        titulo: t("directorio.vacioRecicladoresTitulo"),
        mensaje: t("directorio.emptyRecyclers"),
      }}
      renderItem={({ item }) => {
        const nombre = `${item.nombre} ${item.apellidos}`;
        const llamada = enlaceDeLlamada(item.numero_telefonico);
        const detalle = [item.asociacion, item.nombre_localidad].filter(Boolean).join(" · ");
        return (
          <View style={styles.item}>
            <View
              style={[styles.tarjeta, { backgroundColor: theme.card, borderColor: theme.border }]}
            >
              <Text style={[styles.nombre, { color: theme.text }]}>{nombre}</Text>
              {detalle ? <Text style={{ color: theme.textMuted }}>{detalle}</Text> : null}
              {llamada ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t("directorio.callAria", { nombre })}
                  onPress={() => void Linking.openURL(llamada)}
                  style={[styles.boton, { backgroundColor: theme.accent }]}
                >
                  <SymbolView
                    name={{ ios: "phone.fill", android: "call" }}
                    size={18}
                    tintColor={theme.onAccent}
                  />
                  <Text style={[styles.textoBoton, { color: theme.onAccent }]}>
                    {t("directorio.call")}
                  </Text>
                </Pressable>
              ) : (
                <Text style={[styles.menor, { color: theme.textMuted }]}>
                  {t("directorio.noPhone")}
                </Text>
              )}
            </View>
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  encabezado: { gap: 4, paddingTop: 12 },
  localidad: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16 },
  item: { paddingHorizontal: 16, paddingTop: 8 },
  tarjeta: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 6 },
  nombre: { fontSize: 16, fontWeight: "600" },
  menor: { fontSize: 12 },
  boton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 48,
    borderRadius: 8,
    marginTop: 4,
  },
  textoBoton: { fontSize: 16, fontWeight: "600" },
});
