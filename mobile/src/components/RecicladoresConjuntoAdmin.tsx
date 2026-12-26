import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { AvisoExito } from "@/components/AvisoExito";
import { Boton } from "@/components/Boton";
import { EsqueletoLista, EstadoDeError } from "@/components/EstadosComunes";
import { HojaInvitarReciclador } from "@/components/HojaInvitarReciclador";
import { HojaReciclador } from "@/components/HojaReciclador";
import {
  useRecicladoresConjunto,
  type InvitacionEnviada,
  type RecicladorAutorizado,
} from "@/hooks/use-recicladores-conjunto";
import { Tarjeta } from "@/components/Tarjeta";
import { useTheme } from "@/hooks/use-theme";
import { ChevronRight, CircleCheck, CircleX, Clock } from "lucide-react-native";

// ¿Qué? Pestaña «Recicladores» del detalle de un conjunto: los recicladores autorizados (tocar uno abre su hoja, donde se revoca su acceso) y las
//       invitaciones enviadas con su estado (Pendiente, Aceptada o Rechazada).
// ¿Para qué? Es la pestaña «Recicladores» de la web (RecicladoresConjunto.tsx), sección 3.1 del prototipo.
// ¿Impacto? «+ Invitar reciclador» sube `HojaInvitarReciclador`. Revocar vive en `HojaReciclador`: pide confirmación y el backend avisa al reciclador. El estado de cada invitación se
//           dice con texto e ícono además del color. Al volver a esta pantalla se piden
//           las listas de nuevo; la primera vez no, porque ya se están cargando.
export function RecicladoresConjuntoAdmin({ idConjunto }: { idConjunto: string }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const datos = useRecicladoresConjunto(idConjunto);
  const [elegido, setElegido] = useState<RecicladorAutorizado | null>(null);
  const [invitada, setInvitada] = useState(false);
  const [invitando, setInvitando] = useState(false);
  const primera = useRef(true);
  const { recargar } = datos;

  useFocusEffect(
    useCallback(() => {
      if (primera.current) {
        primera.current = false;
        return;
      }
      void recargar();
    }, [recargar]),
  );

  if (datos.cargando) return <EsqueletoLista filas={3} />;

  return (
    <View style={styles.todo}>
      {invitada ? (
        <View style={styles.margen}>
          <AvisoExito texto={t("adminConjunto.recicladores.invitacionEnviada")} />
        </View>
      ) : null}

      <Boton
        alPresionar={() => {
          setInvitada(false);
          setInvitando(true);
        }}
        estilo={styles.invitar}
        etiqueta={t("adminConjunto.recicladores.invitar")}
      />

      <Text
        accessibilityRole="header"
        style={[styles.subtitulo, styles.margen, { color: theme.textMuted }]}
      >
        {t("adminConjunto.recicladores.autorizados")}
      </Text>
      {datos.errorAutorizados ? (
        <EstadoDeError error={datos.errorAutorizados} alReintentar={() => void recargar()} />
      ) : datos.autorizados.length === 0 ? (
        <Text style={[styles.margen, { color: theme.textMuted }]}>
          {t("adminConjunto.recicladores.sinAutorizados")}
        </Text>
      ) : (
        datos.autorizados.map((r) => (
          <FilaAutorizado key={r.id_reciclador} reciclador={r} alTocar={() => setElegido(r)} />
        ))
      )}

      <Text
        accessibilityRole="header"
        style={[styles.subtitulo, styles.margen, { color: theme.textMuted }]}
      >
        {t("adminConjunto.recicladores.invitaciones")}
      </Text>
      {datos.errorInvitaciones ? (
        <EstadoDeError error={datos.errorInvitaciones} alReintentar={() => void recargar()} />
      ) : datos.invitaciones.length === 0 ? (
        <Text style={[styles.margen, { color: theme.textMuted }]}>
          {t("adminConjunto.recicladores.sinInvitaciones")}
        </Text>
      ) : (
        datos.invitaciones.map((inv) => <FilaInvitacion key={inv.id} invitacion={inv} />)
      )}
      <HojaInvitarReciclador
        alCerrar={() => setInvitando(false)}
        alInvitado={async () => {
          await recargar();
          setInvitada(true);
        }}
        idConjunto={idConjunto}
        visible={invitando}
      />
      <HojaReciclador
        alCerrar={() => setElegido(null)}
        alRevocado={recargar}
        idConjunto={idConjunto}
        reciclador={elegido}
      />
    </View>
  );
}

function FilaAutorizado({
  reciclador: r,
  alTocar,
}: {
  reciclador: RecicladorAutorizado;
  alTocar: () => void;
}) {
  const theme = useTheme();

  return (
    <Tarjeta alPresionar={alTocar} estilo={styles.fila}>
      <View style={styles.datos}>
        <Text style={{ color: theme.text, fontWeight: "600" }}>{`${r.nombre} ${r.apellidos}`}</Text>
        <Text style={{ color: theme.textMuted }}>{r.correo_electronico}</Text>
        {r.asociacion ? (
          <Text style={{ color: theme.textMuted, fontSize: 12 }}>{r.asociacion}</Text>
        ) : null}
      </View>
      <ChevronRight size={20} color={theme.textMuted} />
    </Tarjeta>
  );
}

// ¿Qué? Cada estado con su color, su ícono y su palabra: el color nunca es lo único que dice algo.
function FilaInvitacion({ invitacion: inv }: { invitacion: InvitacionEnviada }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const estado =
    inv.estado === "ACEPTADA"
      ? {
          texto: t("adminConjunto.recicladores.estado.aceptada"),
          fondo: theme.inset,
          color: theme.link,
          icono: CircleCheck,
        }
      : inv.estado === "RECHAZADA"
        ? {
            texto: t("adminConjunto.recicladores.estado.rechazada"),
            fondo: theme.errorSoft,
            color: theme.error,
            icono: CircleX,
          }
        : {
            texto: t("adminConjunto.recicladores.estado.pendiente"),
            fondo: theme.warningSoft,
            color: theme.onWarningSoft,
            icono: Clock,
          };
  const nombre = `${inv.nombre_reciclador} ${inv.apellidos_reciclador}`;

  return (
    <Tarjeta
      accesibilidad={`${nombre}. ${inv.correo_reciclador}. ${estado.texto}`}
      estilo={styles.fila}
    >
      <View style={styles.datos}>
        <Text style={{ color: theme.text, fontWeight: "600" }}>{nombre}</Text>
        <Text style={{ color: theme.textMuted }}>{inv.correo_reciclador}</Text>
      </View>
      <View style={[styles.estado, { backgroundColor: estado.fondo }]}>
        <estado.icono size={14} color={estado.color} />
        <Text style={{ color: estado.color, fontWeight: "700", fontSize: 12 }}>{estado.texto}</Text>
      </View>
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  todo: { gap: 10, paddingVertical: 12 },
  margen: { paddingHorizontal: 16 },
  subtitulo: { fontSize: 12, fontWeight: "700", textTransform: "uppercase", marginTop: 4 },
  fila: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    padding: 12,
    minHeight: 64,
  },
  invitar: { marginHorizontal: 16 },
  datos: { flex: 1, gap: 2 },
  estado: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
});
