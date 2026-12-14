import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import {
  alCambiarComunicados,
  elegirComunicado,
  pedirMisComunicados,
  type ComunicadoAdmin,
} from "@/comunicados/admin";
import type { VigenciaComunicado } from "@/comunicados/reglas";
import { ListaPaginada } from "@/components/ListaPaginada";
import { Pantalla } from "@/components/Pantalla";
import { Pestanas } from "@/components/Pestanas";
import { TarjetaComunicadoAdmin } from "@/components/TarjetaComunicadoAdmin";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Pantalla «Comunicados» del Administrador de Conjunto: sus comunicados en las pestañas «Vigentes» y «Vencidos», de a 20.
// ¿Para qué? Es la lista de `AdminConjuntoComunicadosPage.tsx` de la web (sección 4 del prototipo). Lo que publica aquí lo leen los
//           residentes y recicladores en «Avisos».
// ¿Impacto? El servidor filtra cada pestaña. Al publicar, editar o eliminar (ver `comunicados/admin.ts`) la lista vuelve a pedir
//           desde el principio y muestra arriba el aviso de lo que pasó. Cambiar de pestaña también la reinicia.
export default function Comunicados() {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const [vigencia, setVigencia] = useState<VigenciaComunicado>("VIGENTES");
  const [version, setVersion] = useState(0);
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(
    () =>
      alCambiarComunicados((mensaje, irAVigentes) => {
        setVersion((n) => n + 1);
        setAviso(mensaje);
        if (irAVigentes) setVigencia("VIGENTES");
      }),
    [],
  );

  const vacio =
    vigencia === "VIGENTES"
      ? {
          titulo: t("comunicados.admin.vacioTitulo"),
          mensaje: t("comunicados.admin.emptyVigentes"),
        }
      : {
          titulo: t("comunicados.admin.vacioTitulo"),
          mensaje: t("comunicados.admin.emptyVencidos"),
        };

  return (
    <Pantalla>
      <ListaPaginada<ComunicadoAdmin>
        clave={`${vigencia}-${version}`}
        encabezado={
          <View style={styles.encabezado}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push("/admin-conjunto/nuevo-comunicado")}
              style={[styles.nuevo, { backgroundColor: theme.accent }]}
            >
              <Text style={{ color: theme.onAccent, fontSize: 16, fontWeight: "600" }}>
                {`+ ${t("comunicados.admin.newButton")}`}
              </Text>
            </Pressable>
            {aviso ? (
              <Text
                accessibilityLiveRegion="polite"
                style={{ color: theme.link, fontWeight: "600" }}
              >
                {aviso}
              </Text>
            ) : null}
            <Pestanas
              activa={vigencia}
              alElegir={(id) => {
                setAviso(null);
                setVigencia(id);
              }}
              pestanas={[
                { id: "VIGENTES", texto: t("comunicados.admin.tabs.vigentes") },
                { id: "VENCIDOS", texto: t("comunicados.admin.tabs.vencidos") },
              ]}
            />
          </View>
        }
        keyExtractor={(c) => c.id_comunicado}
        pedir={pedirMisComunicados(vigencia)}
        renderItem={({ item }) => (
          <TarjetaComunicadoAdmin
            alAbrir={() => {
              elegirComunicado(item);
              router.push({
                pathname: "/admin-conjunto/comunicado",
                params: { id: item.id_comunicado },
              });
            }}
            comunicado={item}
          />
        )}
        vacio={vacio}
      />
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  encabezado: { padding: 16, paddingBottom: 0, gap: 8 },
  nuevo: { minHeight: 48, borderRadius: 8, alignItems: "center", justifyContent: "center" },
});
