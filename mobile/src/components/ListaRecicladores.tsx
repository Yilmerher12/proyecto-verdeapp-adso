import { useState } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import { useSesion } from "@/auth/SesionProvider";
import { enlaceDeLlamada } from "@/directorio/enlaces";
import { Boton } from "@/components/Boton";
import { InfoPlegable } from "@/components/InfoPlegable";
import { ListaPaginada } from "@/components/ListaPaginada";
import { Tarjeta } from "@/components/Tarjeta";
import { Espacios } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { Phone } from "lucide-react-native";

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
//           teléfono». «Llamar» abre el marcador del teléfono (`tel:`) y es un botón secundario: se repite en cada tarjeta, y el verde
//           queda para la acción principal de una pantalla. La localidad va una sola vez, en el título de la lista (issue #939).
//           Si el perfil no trae localidad, el título lo avisa.
export function ListaRecicladores() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { perfil } = useSesion();
  const localidad = perfil?.nombre_localidad;
  // La cantidad del título sale de la misma respuesta que llena la lista.
  const [total, setTotal] = useState<number | null>(null);

  async function pedirYContar() {
    const bloque = await pedir();
    setTotal(bloque.total);
    return bloque;
  }

  const cabecera = (
    <View style={styles.cabecera}>
      <InfoPlegable titulo={t("directorio.infoRecicladores.titulo")}>
        <Text style={{ color: theme.text }}>{t("directorio.infoRecicladores.descripcion")}</Text>
        <Text style={{ color: theme.text }}>{t("directorio.infoRecicladores.paraQueSirve")}</Text>
        <Text style={[styles.menor, { color: theme.textMuted }]}>
          {t("directorio.infoRecicladores.fuenteTexto")}
        </Text>
      </InfoPlegable>
      {localidad && total === null ? null : (
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.textMuted }]}>
          {localidad
            ? t("directorio.recyclersTitle", { localidad, total })
            : t("directorio.ownLocalityUnknown")}
        </Text>
      )}
    </View>
  );

  return (
    <ListaPaginada<Reciclador>
      pedir={pedirYContar}
      clave="recicladores"
      keyExtractor={(r) => r.id_reciclador}
      cabecera={cabecera}
      vacio={{
        titulo: t("directorio.vacioRecicladoresTitulo"),
        mensaje: t("directorio.emptyRecyclers"),
      }}
      renderItem={({ item }) => {
        const nombre = `${item.nombre} ${item.apellidos}`;
        const llamada = enlaceDeLlamada(item.numero_telefonico);
        return (
          <View style={styles.item}>
            <Tarjeta estilo={styles.tarjeta}>
              <View style={styles.datos}>
                <Text style={[styles.nombre, { color: theme.text }]}>{nombre}</Text>
                <Text style={{ color: theme.textMuted }}>
                  {item.asociacion || t("directorio.independent")}
                </Text>
              </View>
              {llamada ? (
                <Boton
                  accesibilidad={t("directorio.callAria", { nombre })}
                  alPresionar={() => void Linking.openURL(llamada)}
                  estilo={styles.llamar}
                  etiqueta={t("directorio.call")}
                  icono={Phone}
                  variante="secundario"
                />
              ) : (
                <Text style={[styles.sinTelefono, { color: theme.textMuted }]}>
                  {t("directorio.noPhone")}
                </Text>
              )}
            </Tarjeta>
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  cabecera: { paddingTop: Espacios.m },
  titulo: {
    fontSize: 13,
    fontWeight: "700",
    paddingHorizontal: Espacios.l,
    paddingTop: Espacios.l,
  },
  item: { paddingHorizontal: Espacios.l, paddingTop: Espacios.s },
  tarjeta: { flexDirection: "row", alignItems: "center" },
  datos: { flex: 1, gap: Espacios.xs },
  nombre: { fontSize: 16, fontWeight: "600" },
  menor: { fontSize: 12 },
  llamar: { paddingHorizontal: Espacios.l },
  sinTelefono: { fontSize: 12, maxWidth: 110, textAlign: "right" },
});
