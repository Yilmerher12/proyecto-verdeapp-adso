import { useState, type ReactNode } from "react";
import { FlatList, RefreshControl, StyleSheet, Text } from "react-native";
import { useTranslation } from "react-i18next";

import { mensajeDeError } from "@/api/mensaje-de-error";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { ConfirmarSolicitud } from "@/components/ConfirmarSolicitud";
import {
  AvisoDeActualizacion,
  EsqueletoLista,
  EstadoDeError,
  EstadoVacio,
} from "@/components/EstadosComunes";
import { TarjetaDesvinculacion } from "@/components/TarjetaDesvinculacion";
import { useDesvinculaciones } from "@/hooks/use-desvinculaciones";
import { useTheme } from "@/hooks/use-theme";
import { resolverDesvinculacion } from "@/solicitudes/api";
import { avisarCambioDeSolicitudes } from "@/solicitudes/estado";
import {
  MOTIVO_RECHAZO_MAX_LENGTH,
  nombreDelAdministrador,
  type SolicitudDesvinculacion,
} from "@/solicitudes/reglas";

type Ventana = { tipo: "aprobar" | "rechazar"; solicitud: SolicitudDesvinculacion };

// ¿Qué? La lista de solicitudes de desvinculación del Administrador del Sistema, con «Aprobar» y «Rechazar» en cada tarjeta. Las dos
//       acciones abren una ventana de confirmación; rechazar exige escribir el motivo antes de poder enviar.
// ¿Para qué? Es `SolicitudesDesvinculacion.tsx` de la web. Aprobar hace que el administrador deje de administrar ese conjunto; rechazar
//           lo deja como estaba, y por eso pide explicarlo.
// ¿Impacto? Al resolver, la tarjeta se quita de inmediato y se avisa a la barra (`avisarCambioDeSolicitudes`): el número de pendientes baja
//           y la pantalla dice «Solicitud aprobada.» o «Solicitud rechazada.». Si el servidor rechaza (por ejemplo, ya la atendió otra
//           persona), el motivo sale dentro de la ventana y no se pierde lo escrito.
export function ListaDesvinculaciones({
  arriba,
  aviso,
  version = 0,
}: {
  arriba?: ReactNode;
  aviso?: string | null;
  version?: number;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { items, error, refrescando, reintentar, refrescar, quitar } = useDesvinculaciones(version);
  const [ventana, setVentana] = useState<Ventana | null>(null);
  const [motivo, setMotivo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);

  function abrir(tipo: Ventana["tipo"], solicitud: SolicitudDesvinculacion) {
    setMotivo("");
    setErrorAccion(null);
    setVentana({ tipo, solicitud });
  }

  function cerrar() {
    setVentana(null);
    setErrorAccion(null);
  }

  async function confirmar() {
    if (!ventana) return;
    const aprobar = ventana.tipo === "aprobar";
    setEnviando(true);
    setErrorAccion(null);
    try {
      await resolverDesvinculacion(ventana.solicitud.id, aprobar, motivo);
      quitar(ventana.solicitud.id);
      setVentana(null);
      avisarCambioDeSolicitudes(
        t(
          aprobar
            ? "solicitudes.desvinculaciones.aprobada"
            : "solicitudes.desvinculaciones.rechazada",
        ),
      );
    } catch (fallo) {
      setErrorAccion(mensajeDeError(fallo, t("solicitudes.desvinculaciones.errorDefault"), t));
    } finally {
      setEnviando(false);
    }
  }

  const aprobando = ventana?.tipo === "aprobar";
  const nombre = ventana ? nombreDelAdministrador(ventana.solicitud) : "";
  const conjunto = ventana?.solicitud.nombre_conjunto ?? "";

  return (
    <>
      <FlatList
        testID="lista-desvinculaciones"
        contentContainerStyle={styles.contenido}
        data={items ?? []}
        keyExtractor={(s) => s.id}
        ListEmptyComponent={
          items === null ? (
            error ? (
              <EstadoDeError alReintentar={reintentar} error={error} />
            ) : (
              <EsqueletoLista />
            )
          ) : (
            <EstadoVacio
              mensaje={t("solicitudes.desvinculaciones.vacioMensaje")}
              titulo={t("solicitudes.desvinculaciones.vacioTitulo")}
            />
          )
        }
        ListHeaderComponent={
          <>
            {arriba}
            {items !== null && error ? <AvisoDeActualizacion /> : null}
            {aviso ? (
              <Text
                accessibilityLiveRegion="polite"
                accessibilityRole="alert"
                style={[styles.aviso, { backgroundColor: theme.inset, color: theme.text }]}
              >
                {aviso}
              </Text>
            ) : null}
          </>
        }
        refreshControl={
          <RefreshControl onRefresh={refrescar} refreshing={refrescando} tintColor={theme.accent} />
        }
        renderItem={({ item }) => (
          <TarjetaDesvinculacion
            alAprobar={(s) => abrir("aprobar", s)}
            alRechazar={(s) => abrir("rechazar", s)}
            solicitud={item}
          />
        )}
      />
      <ConfirmarSolicitud
        alCancelar={cerrar}
        alConfirmar={() => void confirmar()}
        confirmarDeshabilitado={!aprobando && motivo.trim() === ""}
        enviando={enviando}
        error={errorAccion}
        mensaje={t(
          aprobando
            ? "solicitudes.desvinculaciones.confirmar.aprobarCuerpo"
            : "solicitudes.desvinculaciones.confirmar.rechazarCuerpo",
          { nombre, conjunto },
        )}
        peligro={!aprobando}
        textoConfirmar={t(
          aprobando
            ? "solicitudes.desvinculaciones.confirmar.aprobarSi"
            : "solicitudes.desvinculaciones.confirmar.rechazarSi",
        )}
        titulo={t(
          aprobando
            ? "solicitudes.desvinculaciones.confirmar.aprobarTitulo"
            : "solicitudes.desvinculaciones.confirmar.rechazarTitulo",
        )}
        visible={ventana !== null}
      >
        {ventana && !aprobando ? (
          <CampoDeTexto
            alCambiar={setMotivo}
            etiqueta={t("solicitudes.desvinculaciones.confirmar.motivoEtiqueta")}
            maxLength={MOTIVO_RECHAZO_MAX_LENGTH}
            multiline
            placeholder={t("solicitudes.desvinculaciones.confirmar.motivoEjemplo")}
            valor={motivo}
          />
        ) : null}
      </ConfirmarSolicitud>
    </>
  );
}

const styles = StyleSheet.create({
  contenido: { flexGrow: 1, paddingBottom: 16 },
  aviso: { marginHorizontal: 16, marginTop: 10, borderRadius: 8, padding: 12 },
});
