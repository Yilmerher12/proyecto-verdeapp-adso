import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { AvisoExito } from "@/components/AvisoExito";
import { FiltrosPuntos } from "@/components/FiltrosPuntos";
import { ListaPaginada } from "@/components/ListaPaginada";
import { Pantalla } from "@/components/Pantalla";
import { TarjetaPuntoAdmin } from "@/components/TarjetaPuntoAdmin";
import { useResumenPuntos } from "@/hooks/use-resumen-puntos";
import { useTheme } from "@/hooks/use-theme";
import { alCambiarPuntos, elegirPunto, pedirPuntos } from "@/puntos/admin";
import type { FiltroEstadoPunto, PuntoAdmin } from "@/puntos/reglas";

// ¿Qué? Pantalla «Puntos» del Administrador del Sistema: los puntos de acopio (ECA) que ven los demás roles. Resumen arriba, buscador,
//       pastillas de estado, filtro de localidad y la lista, de a 20.
// ¿Para qué? Es `AdminPuntosAcopioPage.tsx` de la web (sección 8 del prototipo), con tarjetas en lugar de tabla.
// ¿Impacto? Los filtros viajan al servidor. Cambiar cualquiera reinicia la lista. Los números del resumen y de las pastillas no dependen
//           de los filtros. Al crear, editar, dar de baja, reactivar o eliminar (ver `puntos/admin.ts`) la lista y el resumen vuelven a
//           pedirse y se muestra arriba el aviso de lo que pasó.
export default function Puntos() {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const resumen = useResumenPuntos();
  const [estado, setEstado] = useState<FiltroEstadoPunto>("todos");
  const [idLocalidad, setIdLocalidad] = useState<number | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const [version, setVersion] = useState(0);
  const [aviso, setAviso] = useState<string | null>(null);
  const cambiarBusqueda = useCallback((texto: string) => setBusqueda(texto), []);

  useEffect(
    () =>
      alCambiarPuntos((mensaje) => {
        setVersion((n) => n + 1);
        setAviso(mensaje);
      }),
    [],
  );

  const conFiltros = estado !== "todos" || idLocalidad !== null || busqueda !== "";
  // «De baja» sin ningún otro filtro: no hay puntos de baja, que es distinto a «ningún punto coincide con tu búsqueda».
  const soloBaja = estado === "baja" && idLocalidad === null && busqueda === "";
  const total = resumen?.total ?? 0;
  const localidades = resumen?.localidades.length ?? 0;

  return (
    <Pantalla>
      <ListaPaginada<PuntoAdmin>
        clave={JSON.stringify({ estado, idLocalidad, busqueda, version })}
        encabezado={
          <View>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push("/admin-sistema/nuevo-punto")}
              style={[styles.nuevo, { backgroundColor: theme.accent }]}
            >
              <Text style={{ color: theme.onAccent, fontSize: 16, fontWeight: "600" }}>
                {`+ ${t("puntosAdmin.form.nuevoBoton")}`}
              </Text>
            </Pressable>
            {resumen ? (
              <Text style={[styles.resumen, { color: theme.textMuted }]}>
                {t("puntosAdmin.resumen.en", {
                  puntos: t("puntosAdmin.resumen.puntos", { count: total }),
                  localidades: t("puntosAdmin.resumen.localidades", { count: localidades }),
                })}
              </Text>
            ) : null}
            {aviso ? (
              <View style={styles.aviso}>
                <AvisoExito texto={aviso} />
              </View>
            ) : null}
            <FiltrosPuntos
              alCambiarBusqueda={cambiarBusqueda}
              alCambiarEstado={(id) => {
                setAviso(null);
                setEstado(id);
              }}
              alCambiarLocalidad={(id) => {
                setAviso(null);
                setIdLocalidad(id);
              }}
              busqueda={busqueda}
              estado={estado}
              idLocalidad={idLocalidad}
              resumen={resumen}
            />
          </View>
        }
        keyExtractor={(p) => p.id_punto_acopio}
        pedir={pedirPuntos(estado, idLocalidad, busqueda)}
        renderItem={({ item }) => (
          <TarjetaPuntoAdmin
            alAbrir={() => {
              elegirPunto(item);
              router.push({
                pathname: "/admin-sistema/punto",
                params: { id: item.id_punto_acopio },
              });
            }}
            punto={item}
          />
        )}
        vacio={
          soloBaja
            ? {
                titulo: t("puntosAdmin.vacioBajaTitulo"),
                mensaje: t("puntosAdmin.vacioBajaMensaje"),
              }
            : conFiltros
              ? {
                  titulo: t("puntosAdmin.vacioFiltroTitulo"),
                  mensaje: t("puntosAdmin.vacioFiltroMensaje"),
                }
              : { titulo: t("puntosAdmin.vacioTitulo"), mensaje: t("puntosAdmin.vacioMensaje") }
        }
      />
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  nuevo: {
    minHeight: 48,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 16,
    marginTop: 16,
  },
  resumen: { paddingHorizontal: 16, paddingTop: 12 },
  aviso: { paddingHorizontal: 16, paddingTop: 12 },
});
