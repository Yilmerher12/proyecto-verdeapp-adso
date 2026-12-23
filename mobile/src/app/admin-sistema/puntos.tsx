import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslation } from "react-i18next";

import { AvisoExito } from "@/components/AvisoExito";
import { Boton } from "@/components/Boton";
import { FiltrosPuntos } from "@/components/FiltrosPuntos";
import { ListaPaginada } from "@/components/ListaPaginada";
import { Pantalla } from "@/components/Pantalla";
import { Pestanas } from "@/components/Pestanas";
import { TarjetaPuntoAdmin } from "@/components/TarjetaPuntoAdmin";
import { useResumenPuntos } from "@/hooks/use-resumen-puntos";
import { alCambiarPuntos, elegirPunto, pedirPuntos } from "@/puntos/admin";
import {
  FILTROS_DE_ESTADO,
  conteoDeEstado,
  type FiltroEstadoPunto,
  type PuntoAdmin,
} from "@/puntos/reglas";
import { Espacios } from "@/constants/theme";

// ¿Qué? Pantalla «Puntos» del Administrador del Sistema: los puntos de acopio (ECA) que ven los demás roles. Pestañas de estado (abre en
//       «Activos»), «+ Nuevo punto», buscador, filtro de localidad y la lista, de a 20.
// ¿Para qué? Es `AdminPuntosAcopioPage.tsx` de la web (sección 8 del prototipo), con tarjetas en lugar de tabla.
// ¿Impacto? Los filtros viajan al servidor. Cambiar cualquiera reinicia la lista. Los números de las pestañas no dependen
//           de los filtros. Al crear, editar, dar de baja, reactivar o eliminar (ver `puntos/admin.ts`) la lista y los números vuelven a
//           pedirse y se muestra arriba el aviso de lo que pasó.
export default function Puntos() {
  const { t } = useTranslation();
  const router = useRouter();
  const resumen = useResumenPuntos();
  const [estado, setEstado] = useState<FiltroEstadoPunto>("activos");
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

  // ¿Qué? La pestaña de estado no cuenta como filtro: una pestaña vacía no es «nada coincide con tu búsqueda».
  const conFiltros = idLocalidad !== null || busqueda !== "";
  const clavesVacio = conFiltros
    ? "vacioFiltro"
    : estado === "baja"
      ? "vacioBaja"
      : estado === "activos" && resumen?.total
        ? "vacioActivos"
        : "vacio";

  return (
    <Pantalla>
      <ListaPaginada<PuntoAdmin>
        clave={JSON.stringify({ estado, idLocalidad, busqueda, version })}
        encabezado={
          <View style={styles.encabezado}>
            <Pestanas
              activa={estado}
              alElegir={(id) => {
                setAviso(null);
                setEstado(id);
              }}
              pestanas={FILTROS_DE_ESTADO.map((id) => ({
                id,
                texto: resumen
                  ? `${t(`puntosAdmin.estados.${id}`)} ${conteoDeEstado(resumen, id)}`
                  : t(`puntosAdmin.estados.${id}`),
              }))}
            />
            {aviso ? (
              <View style={styles.margen}>
                <AvisoExito texto={aviso} />
              </View>
            ) : null}
            <Boton
              alPresionar={() => router.push("/admin-sistema/nuevo-punto")}
              estilo={styles.margen}
              etiqueta={`+ ${t("puntosAdmin.form.nuevoBoton")}`}
            />
            <FiltrosPuntos
              alCambiarBusqueda={cambiarBusqueda}
              alCambiarLocalidad={(id) => {
                setAviso(null);
                setIdLocalidad(id);
              }}
              busqueda={busqueda}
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
            ocultarActivo={estado === "activos"}
            punto={item}
          />
        )}
        vacio={{
          titulo: t(`puntosAdmin.${clavesVacio}Titulo`),
          mensaje: t(`puntosAdmin.${clavesVacio}Mensaje`),
        }}
      />
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  encabezado: { gap: Espacios.s },
  margen: { marginHorizontal: Espacios.l },
});
