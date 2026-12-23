import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import type { PerfilUsuario } from "@/admin-sistema/api";
import { Avatar } from "@/components/Avatar";
import { DatoDeLectura } from "@/components/DatoDeLectura";
import { formatearFecha } from "@/fechas/formato";
import { Tarjeta } from "@/components/Tarjeta";
import { Fila } from "@/components/Fila";
import { useTheme } from "@/hooks/use-theme";
import { TEXTO_DEL_ROL } from "@/navegacion/barras";
import { CircleCheck, CircleMinus, Lock, MailWarning } from "lucide-react-native";

// ¿Qué? La ficha de un usuario para el Administrador del Sistema: una tarjeta con foto, nombre, rol y la línea que responde
//       «¿puede entrar?», y debajo «Datos personales».
// ¿Para qué? Es el `profilePanel` de `AdminDashboard.tsx` de la web. Los datos propios de cada rol cambian: el residente muestra
//           conjunto y unidad, el reciclador su asociación y si su teléfono es visible, el administrador de conjunto los conjuntos que
//           administra (issue #891).
// ¿Impacto? La línea de estado muestra UNA razón, en este orden: desactivada (solo el administrador la reactiva), correo sin verificar
//           (la persona tiene que hacer algo) y bloqueada por intentos (se libera sola). Va con ícono y palabra, sin rojo. Un dato
//           vacío no se dibuja. El botón de activar o desactivar va en la pantalla que la usa.
export function FichaUsuario({ perfil }: { perfil: PerfilUsuario }) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  // ¿Qué? La hora de ahora, tomada una sola vez al abrir la ficha, para saber si el bloqueo por intentos sigue vigente.
  const [ahora] = useState(() => Date.now());
  const d = perfil.detalle ?? {};
  const nombre =
    [perfil.nombre, perfil.apellidos].filter(Boolean).join(" ") || perfil.correo_electronico;
  const bloqueadoHasta = perfil.bloqueado_hasta ? new Date(perfil.bloqueado_hasta) : null;
  const bloqueada = bloqueadoHasta !== null && bloqueadoHasta.getTime() > ahora;
  const k = "adminSistema.ficha.estado";

  function estadoDeAcceso() {
    if (!perfil.habilitado) {
      const desde = perfil.fecha_desactivacion
        ? t(`${k}.desde`, { fecha: formatearFecha(perfil.fecha_desactivacion) })
        : null;
      const motivo = perfil.motivo_desactivacion
        ? t(`${k}.motivo`, { motivo: perfil.motivo_desactivacion })
        : t("adminSistema.ficha.sinMotivo");
      return {
        Icono: CircleMinus,
        color: theme.textMuted,
        titulo: t(`${k}.desactivada`),
        detalle: [desde, motivo].filter(Boolean).join(" · "),
      };
    }
    if (!perfil.correo_verificado) {
      return {
        Icono: MailWarning,
        color: theme.warning,
        titulo: t(`${k}.sinVerificar`),
        detalle: t(`${k}.sinVerificarDetalle`),
      };
    }
    if (bloqueada && bloqueadoHasta) {
      const hora = bloqueadoHasta.toLocaleTimeString(i18n.language, {
        hour: "2-digit",
        minute: "2-digit",
      });
      return {
        Icono: Lock,
        color: theme.warning,
        titulo: t(`${k}.bloqueada`),
        detalle: t(`${k}.bloqueadaDetalle`, { hora }),
      };
    }
    return {
      Icono: CircleCheck,
      color: theme.link,
      titulo: t(`${k}.puedeEntrar`),
      detalle: t(`${k}.puedeEntrarDetalle`),
    };
  }
  const { Icono, color, titulo, detalle } = estadoDeAcceso();

  const personales: [string, string | null | undefined][] = [
    [t("adminSistema.ficha.campos.correo"), perfil.correo_electronico],
    [t("adminSistema.ficha.campos.telefono"), perfil.telefono],
    [t("adminSistema.ficha.campos.conjunto"), d.conjunto],
    [
      t("adminSistema.ficha.campos.unidad"),
      d.torre || d.apto ? [d.torre, d.apto && `Apto ${d.apto}`].filter(Boolean).join(" · ") : null,
    ],
    [t("adminSistema.ficha.campos.localidad"), d.localidad],
    [t("adminSistema.ficha.campos.asociacion"), d.asociacion],
    [
      t("adminSistema.ficha.campos.directorio"),
      d.mostrar_contacto_directorio === undefined
        ? null
        : d.mostrar_contacto_directorio
          ? t("adminSistema.ficha.visible")
          : t("adminSistema.ficha.oculto"),
    ],
    [t("adminSistema.ficha.campos.conjuntos"), d.conjuntos?.length ? d.conjuntos.join(", ") : null],
  ];

  return (
    <View style={styles.todo}>
      <Tarjeta>
        <View style={styles.encabezado}>
          <Avatar
            perfil={{
              first_name: perfil.nombre ?? "",
              last_name: perfil.apellidos ?? "",
              foto_perfil_url: perfil.foto_perfil_url ?? null,
            }}
            tamano={72}
          />
          <Text accessibilityRole="header" style={[styles.nombre, { color: theme.text }]}>
            {nombre}
          </Text>
          <Text style={{ color: theme.textMuted }}>{t(TEXTO_DEL_ROL[perfil.role_id])}</Text>
        </View>
        <Fila>
          <View accessible accessibilityLabel={`${titulo}, ${detalle}`} style={styles.estado}>
            <View style={styles.tituloEstado}>
              <Icono size={20} color={color} />
              <Text style={{ color, fontWeight: "700" }}>{titulo}</Text>
            </View>
            <Text style={[styles.detalle, { color: theme.textMuted }]}>{detalle}</Text>
          </View>
        </Fila>
      </Tarjeta>

      <Bloque titulo={t("adminSistema.ficha.secciones.personal")}>
        {personales.map(([etiqueta, valor]) =>
          valor ? <DatoDeLectura key={etiqueta} etiqueta={etiqueta} valor={valor} /> : null,
        )}
      </Bloque>
    </View>
  );
}

function Bloque({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <Tarjeta estilo={styles.bloque}>
      <Text accessibilityRole="header" style={[styles.tituloBloque, { color: theme.text }]}>
        {titulo}
      </Text>
      {children}
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  todo: { gap: 16 },
  encabezado: { alignItems: "center", gap: 4 },
  nombre: { fontSize: 20, fontWeight: "700", textAlign: "center" },
  // Centrada como la foto y el nombre de arriba.
  estado: { alignItems: "center", gap: 4 },
  tituloEstado: { flexDirection: "row", alignItems: "center", gap: 6 },
  detalle: { fontSize: 13, textAlign: "center" },
  bloque: { padding: 16, gap: 8 },
  tituloBloque: { fontSize: 16, fontWeight: "700" },
});
