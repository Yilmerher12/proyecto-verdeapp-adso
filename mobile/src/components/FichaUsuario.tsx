import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import type { PerfilUsuario } from "@/admin-sistema/api";
import { Avatar } from "@/components/Avatar";
import { DatoDeLectura } from "@/components/DatoDeLectura";
import { formatearFecha } from "@/fechas/formato";
import { useTheme } from "@/hooks/use-theme";
import { TEXTO_DEL_ROL } from "@/navegacion/barras";

// ¿Qué? La ficha de un usuario para el Administrador del Sistema: foto, nombre, rol y estado arriba, y tres bloques de datos de solo
//       lectura: «Datos personales», «Cuenta» y, si la cuenta está desactivada, «Cuenta desactivada» con desde cuándo y por qué.
// ¿Para qué? Es el `profilePanel` de `AdminDashboard.tsx` de la web (sección 4 del prototipo). Los datos propios de cada rol cambian: el
//           residente muestra conjunto y unidad, el reciclador su asociación y si su teléfono es visible, el administrador de conjunto
//           los conjuntos que administra.
// ¿Impacto? Solo dibuja lo que recibe; los botones de activar y desactivar van en la pantalla que la usa. El estado va con ícono y con
//           palabra, no solo con color. Un dato vacío no se dibuja.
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
  const si = t("adminSistema.ficha.si");
  const no = t("adminSistema.ficha.no");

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
        <View style={styles.estado}>
          <SymbolView
            name={
              perfil.habilitado
                ? { ios: "checkmark.circle", android: "check_circle" }
                : { ios: "minus.circle", android: "do_not_disturb_on" }
            }
            size={18}
            tintColor={perfil.habilitado ? theme.link : theme.textMuted}
          />
          <Text
            style={{ color: perfil.habilitado ? theme.link : theme.textMuted, fontWeight: "600" }}
          >
            {t(`adminSistema.estado.${perfil.habilitado ? "activo" : "inactivo"}`)}
          </Text>
        </View>
      </View>

      <Bloque titulo={t("adminSistema.ficha.secciones.personal")}>
        {personales.map(([etiqueta, valor]) =>
          valor ? <DatoDeLectura key={etiqueta} etiqueta={etiqueta} valor={valor} /> : null,
        )}
      </Bloque>

      <Bloque titulo={t("adminSistema.ficha.secciones.cuenta")}>
        <DatoDeLectura
          etiqueta={t("adminSistema.ficha.campos.correoVerificado")}
          valor={perfil.correo_verificado ? si : no}
        />
        <DatoDeLectura
          etiqueta={t("adminSistema.ficha.campos.idioma")}
          valor={perfil.idioma === "en" ? t("language.en") : t("language.es")}
        />
        <DatoDeLectura
          etiqueta={t("adminSistema.ficha.campos.bloqueo")}
          valor={
            bloqueada && bloqueadoHasta
              ? t("adminSistema.ficha.bloqueadaHasta", {
                  hora: bloqueadoHasta.toLocaleTimeString(i18n.language, {
                    hour: "2-digit",
                    minute: "2-digit",
                  }),
                })
              : t("adminSistema.ficha.sinBloqueo")
          }
        />
      </Bloque>

      {!perfil.habilitado ? (
        <Bloque titulo={t("adminSistema.ficha.secciones.desactivada")}>
          {perfil.fecha_desactivacion ? (
            <DatoDeLectura
              etiqueta={t("adminSistema.ficha.campos.desde")}
              valor={formatearFecha(perfil.fecha_desactivacion)}
            />
          ) : null}
          <DatoDeLectura
            etiqueta={t("adminSistema.ficha.campos.motivo")}
            valor={perfil.motivo_desactivacion || t("adminSistema.ficha.sinMotivo")}
          />
        </Bloque>
      ) : null}
    </View>
  );
}

function Bloque({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.bloque, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <Text accessibilityRole="header" style={[styles.tituloBloque, { color: theme.text }]}>
        {titulo}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  todo: { gap: 16 },
  encabezado: { alignItems: "center", gap: 4 },
  nombre: { fontSize: 20, fontWeight: "700", textAlign: "center" },
  estado: { flexDirection: "row", alignItems: "center", gap: 4 },
  bloque: { borderWidth: 1, borderRadius: 12, padding: 16, gap: 8 },
  tituloBloque: { fontSize: 16, fontWeight: "700" },
});
