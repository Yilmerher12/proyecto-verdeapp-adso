import { useFocusEffect, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { pedirUsuarios } from "@/admin-sistema/api";
import { alCambiarUsuario } from "@/admin-sistema/estado";
import {
  PESTANAS_USUARIOS,
  SIN_FILTROS,
  parametrosDeUsuarios,
  resumenDeUsuario,
  type FiltroUsuarios,
  type PestanaUsuarios,
  type Usuario,
} from "@/admin-sistema/reglas";
import { FiltrosUsuarios } from "@/components/FiltrosUsuarios";
import { ListaPaginada } from "@/components/ListaPaginada";
import { Pantalla } from "@/components/Pantalla";
import { Pestanas } from "@/components/Pestanas";
import { TarjetaUsuario } from "@/components/TarjetaUsuario";
import { useTheme } from "@/hooks/use-theme";
import { useTotalesAdmin } from "@/hooks/use-totales-admin";

// ¿Qué? Inicio del Administrador del Sistema: un aviso si hay solicitudes pendientes, las tres pestañas de usuarios (Residentes,
//       Recicladores y Administradores, cada una con su total) y la lista de la pestaña elegida, de a 20.
// ¿Para qué? Es `AdminDashboard.tsx` de la web (sección 4 del prototipo). Los tres totales tocables del prototipo son las propias
//           pestañas: tocar «Residentes 128» abre su lista, y así no se gasta una fila entera de la pantalla en números repetidos.
// ¿Impacto? Los números se vuelven a pedir cada vez que la pantalla vuelve a verse. Cambiar de pestaña reinicia la lista desde el
//           principio. El aviso solo existe si hay pendientes y lleva a la pantalla «Solicitudes».
export default function InicioAdminSistema() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const { totales, inactivos, pendientes, recargar } = useTotalesAdmin();
  const [pestana, setPestana] = useState<PestanaUsuarios>("residentes");
  const [filtro, setFiltro] = useState<FiltroUsuarios>(SIN_FILTROS);
  const cambiarFiltro = useCallback(
    (cambio: Partial<FiltroUsuarios>) => setFiltro((actual) => ({ ...actual, ...cambio })),
    [],
  );

  // ¿Qué? Si una cuenta cambió de estado en su ficha, la lista se pide de nuevo desde el principio (`version` entra en la `clave`).
  const [version, setVersion] = useState(0);
  const [aviso, setAviso] = useState<string | null>(null);
  useEffect(
    () =>
      alCambiarUsuario((cambio) => {
        setVersion((v) => v + 1);
        if (cambio.pestana) setPestana(cambio.pestana);
        setAviso(cambio.mensaje);
        void recargar();
      }),
    [recargar],
  );

  useFocusEffect(
    useCallback(() => {
      void recargar();
    }, [recargar]),
  );

  const texto = (id: PestanaUsuarios) =>
    totales[id] === undefined
      ? t(`adminSistema.pestanas.${id}`)
      : `${t(`adminSistema.pestanas.${id}`)} ${totales[id]}`;

  return (
    <Pantalla>
      <ListaPaginada<Usuario>
        clave={JSON.stringify({ pestana, version, filtro: parametrosDeUsuarios(pestana, filtro) })}
        encabezado={
          <View style={styles.encabezado}>
            {pendientes ? (
              <View
                accessibilityRole="summary"
                style={[styles.aviso, { backgroundColor: theme.warningSoft }]}
              >
                <SymbolView
                  name={{ ios: "bell.badge", android: "notifications_active" }}
                  size={20}
                  tintColor={theme.onWarningSoft}
                />
                <Text style={[styles.textoAviso, { color: theme.onWarningSoft }]}>
                  {t("adminSistema.pendientes", { count: pendientes })}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push("/admin-sistema/solicitudes")}
                  style={[styles.ver, { backgroundColor: theme.card }]}
                >
                  <Text style={{ color: theme.text, fontWeight: "600" }}>
                    {t("adminSistema.verSolicitudes")}
                  </Text>
                </Pressable>
              </View>
            ) : null}
            <Pestanas
              activa={pestana}
              alElegir={(id) => {
                setPestana(id);
                setAviso(null);
              }}
              pestanas={PESTANAS_USUARIOS.map((id) => ({ id, texto: texto(id) }))}
            />
            {aviso ? (
              <Text
                accessibilityLiveRegion="polite"
                accessibilityRole="alert"
                style={[styles.mensaje, { backgroundColor: theme.inset, color: theme.text }]}
              >
                {aviso}
              </Text>
            ) : null}
            {pestana === "administradores" ? (
              <View style={styles.acciones}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push("/admin-sistema/invitar-administrador")}
                  style={[styles.accion, { backgroundColor: theme.accent }]}
                >
                  <Text style={{ color: theme.onAccent, fontWeight: "600" }}>
                    {t("adminSistema.invitarBoton")}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push("/admin-sistema/asignar-conjunto")}
                  style={[
                    styles.accion,
                    {
                      backgroundColor: theme.inset,
                      borderColor: theme.borderControl,
                      borderWidth: 1,
                    },
                  ]}
                >
                  <Text style={{ color: theme.text, fontWeight: "600" }}>
                    {t("adminSistema.asignarBoton")}
                  </Text>
                </Pressable>
              </View>
            ) : null}
            <FiltrosUsuarios
              alCambiar={cambiarFiltro}
              filtro={filtro}
              inactivos={inactivos[pestana]}
              pestana={pestana}
            />
          </View>
        }
        keyExtractor={(usuario) => usuario.Correo}
        pedir={pedirUsuarios(pestana, filtro)}
        renderItem={({ item }) => {
          const resumen = resumenDeUsuario(pestana, item);
          return (
            <TarjetaUsuario
              alAbrir={() =>
                router.push({
                  pathname: "/admin-sistema/usuario",
                  params: { correo: resumen.correo },
                })
              }
              usuario={resumen}
            />
          );
        }}
        vacio={{
          titulo: t("adminSistema.vacioTitulo"),
          mensaje: filtro.soloInactivos
            ? t("adminSistema.filtros.sinInactivos")
            : t("adminSistema.vacioMensaje"),
        }}
      />
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  encabezado: { gap: 8 },
  aviso: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    padding: 12,
  },
  textoAviso: { flex: 1, fontWeight: "600", minWidth: 160 },
  mensaje: { marginHorizontal: 16, borderRadius: 8, padding: 12, fontWeight: "600" },
  acciones: { paddingHorizontal: 16, gap: 8 },
  accion: {
    minHeight: 48,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  ver: {
    minHeight: 44,
    borderRadius: 8,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
  },
});
