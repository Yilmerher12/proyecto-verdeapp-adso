import { useFocusEffect, useRouter } from "expo-router";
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
import { AvisoExito } from "@/components/AvisoExito";
import { Boton } from "@/components/Boton";
import { FiltrosUsuarios } from "@/components/FiltrosUsuarios";
import { ListaPaginada } from "@/components/ListaPaginada";
import { Pantalla } from "@/components/Pantalla";
import { Pestanas } from "@/components/Pestanas";
import { TarjetaUsuario } from "@/components/TarjetaUsuario";
import { useTheme } from "@/hooks/use-theme";
import { useTotalesAdmin } from "@/hooks/use-totales-admin";
import { BellDot, ChevronRight } from "lucide-react-native";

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
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push("/admin-sistema/solicitudes")}
                style={[styles.aviso, { backgroundColor: theme.warningSoft }]}
              >
                <BellDot size={20} color={theme.onWarningSoft} />
                <Text style={[styles.textoAviso, { color: theme.onWarningSoft }]}>
                  {t("adminSistema.pendientes", { count: pendientes })}
                </Text>
                <ChevronRight size={18} color={theme.onWarningSoft} />
              </Pressable>
            ) : null}
            <Pestanas
              activa={pestana}
              alElegir={(id) => {
                setPestana(id);
                setAviso(null);
              }}
              pestanas={PESTANAS_USUARIOS.map((id) => ({ id, texto: texto(id) }))}
            />
            {aviso ? <AvisoExito texto={aviso} /> : null}
            {pestana === "administradores" ? (
              <View style={styles.acciones}>
                <Boton
                  alPresionar={() => router.push("/admin-sistema/invitar-administrador")}
                  estilo={styles.accion}
                  etiqueta={t("adminSistema.invitarBoton")}
                  pequeno
                />
                <Boton
                  alPresionar={() => router.push("/admin-sistema/asignar-conjunto")}
                  estilo={styles.accion}
                  etiqueta={t("adminSistema.asignarBoton")}
                  pequeno
                  variante="secundario"
                />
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
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  textoAviso: { flex: 1, fontWeight: "600" },
  acciones: { flexDirection: "row", paddingHorizontal: 16, gap: 8 },
  accion: { flex: 1 },
});
