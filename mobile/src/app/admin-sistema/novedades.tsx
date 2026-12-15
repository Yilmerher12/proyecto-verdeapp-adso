import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { AvisoExito } from "@/components/AvisoExito";
import { FiltrosNovedades } from "@/components/FiltrosNovedades";
import { ListaPaginada } from "@/components/ListaPaginada";
import { Pantalla } from "@/components/Pantalla";
import { TarjetaNovedadAdmin } from "@/components/TarjetaNovedadAdmin";
import { useTheme } from "@/hooks/use-theme";
import { alCambiarNovedades, elegirNovedad, pedirNovedadesAdmin } from "@/novedades/admin";
import type { FiltroAlcance, NovedadAdmin } from "@/novedades/reglas";

// ¿Qué? Pantalla «Novedades» del Administrador del Sistema: los avisos que publica para toda la plataforma y que leen todos los roles
//       en «Avisos del sistema». Buscador, pastillas por rol, interruptor «Ver archivadas» y la lista, de a 20.
// ¿Para qué? Es `AdminNovedadesPage.tsx` de la web (sección 6 del prototipo).
// ¿Impacto? Los filtros viajan al servidor. Cambiar cualquiera reinicia la lista. Al publicar, editar o archivar (ver `novedades/admin.ts`)
//           la lista vuelve a pedir desde el principio y muestra arriba el aviso de lo que pasó.
export default function Novedades() {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const [alcance, setAlcance] = useState<FiltroAlcance>("TODAS");
  const [verArchivadas, setVerArchivadas] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [version, setVersion] = useState(0);
  const [aviso, setAviso] = useState<string | null>(null);
  const cambiarBusqueda = useCallback((texto: string) => setBusqueda(texto), []);

  useEffect(
    () =>
      alCambiarNovedades((mensaje) => {
        setVersion((n) => n + 1);
        setAviso(mensaje);
      }),
    [],
  );

  const conFiltros = alcance !== "TODAS" || busqueda !== "";

  return (
    <Pantalla>
      <ListaPaginada<NovedadAdmin>
        clave={JSON.stringify({ alcance, verArchivadas, busqueda, version })}
        encabezado={
          <View>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push("/admin-sistema/nueva-novedad")}
              style={[styles.nueva, { backgroundColor: theme.accent }]}
            >
              <Text style={{ color: theme.onAccent, fontSize: 16, fontWeight: "600" }}>
                {`+ ${t("novedades.admin.form.nueva")}`}
              </Text>
            </Pressable>
            {aviso ? (
              <View style={styles.aviso}>
                <AvisoExito texto={aviso} />
              </View>
            ) : null}
            <FiltrosNovedades
              alCambiarAlcance={(id) => {
                setAviso(null);
                setAlcance(id);
              }}
              alCambiarArchivadas={(ver) => {
                setAviso(null);
                setVerArchivadas(ver);
              }}
              alCambiarBusqueda={cambiarBusqueda}
              alcance={alcance}
              busqueda={busqueda}
              verArchivadas={verArchivadas}
            />
          </View>
        }
        keyExtractor={(n) => n.id_novedad}
        pedir={pedirNovedadesAdmin(alcance, verArchivadas, busqueda)}
        renderItem={({ item }) => (
          <TarjetaNovedadAdmin
            alAbrir={() => {
              elegirNovedad(item);
              router.push({ pathname: "/admin-sistema/novedad", params: { id: item.id_novedad } });
            }}
            novedad={item}
          />
        )}
        vacio={
          conFiltros
            ? {
                titulo: t("novedades.admin.vacioFiltroTitulo"),
                mensaje: t("novedades.admin.vacioFiltroMensaje"),
              }
            : {
                titulo: t("novedades.admin.vacioTitulo"),
                mensaje: t("novedades.admin.vacioMensaje"),
              }
        }
      />
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  aviso: { paddingHorizontal: 16, paddingTop: 12 },
  nueva: {
    minHeight: 48,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 16,
    marginTop: 16,
  },
});
