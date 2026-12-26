import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";

import { Boton } from "@/components/Boton";
import { CirculoIcono } from "@/components/CirculoIcono";
import { Fila } from "@/components/Fila";
import { HojaInferior } from "@/components/HojaInferior";
import { Tarjeta } from "@/components/Tarjeta";
import { Espacios } from "@/constants/theme";
import { formatearFecha } from "@/fechas/formato";
import type { Notificacion } from "@/hooks/use-notificaciones";
import { useTheme } from "@/hooks/use-theme";
import { ChevronRight, Link2Off, ListChecks } from "lucide-react-native";

// ¿Qué? Los avisos de arriba del Inicio del Administrador de Conjunto: auditorías nuevas y «Desvinculación aprobada».
// ¿Para qué? Son los banners de la web: avisos que piden reacción y por eso no se mezclan con la lista de la campana. Antes cada
//           auditoría era una caja con su botón y varias empujaban el contenido del Inicio; ahora las auditorías son UNA fila,
//           ocupe lo que ocupe la lista: con una sola abre el resultado y con varias abre una hoja para elegir.
// ¿Impacto? El ícono verde dice «hay algo por revisar» y el gris «solo informa». `idsConjuntos` es la lista de conjuntos que
//           administra hoy, o `null` si todavía no se sabe: el aviso de desvinculación solo sale cuando se sabe que ese conjunto
//           ya no está en la lista (regla de la web). Si marcar como leído falla, se avisa y el aviso se queda. Abrir una
//           auditoría la marca como leída al momento.
export function BannersInicioAdmin({
  notificaciones,
  idsConjuntos,
  alVerAuditoria,
  alMarcarLeida,
}: {
  notificaciones: Notificacion[];
  idsConjuntos: string[] | null;
  alVerAuditoria: (idAuditoria: string) => void;
  alMarcarLeida: (idNotificacion: string) => Promise<boolean>;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [falloAccion, setFalloAccion] = useState(false);
  const [hojaAbierta, setHojaAbierta] = useState(false);
  const margenes = useSafeAreaInsets();

  const auditorias = notificaciones.filter(
    (n) => n.tipo === "AUDITORIA_PUBLICADA" && !n.leida && n.id_referencia,
  );
  const desvinculaciones =
    idsConjuntos === null
      ? []
      : notificaciones.filter(
          (n) =>
            n.tipo === "DESVINCULACION_APROBADA" &&
            !n.leida &&
            !idsConjuntos.includes(n.id_conjunto_residencial ?? ""),
        );

  async function marcar(id: string) {
    setFalloAccion(!(await alMarcarLeida(id)));
  }

  if (auditorias.length === 0 && desvinculaciones.length === 0) return null;

  function abrir(n: Notificacion) {
    setHojaAbierta(false);
    alVerAuditoria(n.id_referencia as string);
    void marcar(n.id);
  }

  const k = "inicioAdminConjunto";
  const varias = auditorias.length > 1;
  const titulo = varias
    ? t(`${k}.auditoriasTitulo`, { count: auditorias.length })
    : t(`${k}.auditoriaTitulo`);
  const detalle = varias
    ? t(`${k}.tocaParaVer`)
    : (auditorias[0]?.nombre_conjunto ?? auditorias[0]?.mensaje);

  return (
    <View style={styles.grupo}>
      {auditorias.length > 0 ? (
        <Tarjeta
          accesibilidad={`${titulo}. ${detalle}`}
          alPresionar={() => (varias ? setHojaAbierta(true) : abrir(auditorias[0]))}
          estilo={styles.fila}
        >
          <CirculoIcono color={theme.accent} fondo={theme.secundario} icono={ListChecks} />
          <View style={styles.textos}>
            <Text style={[styles.titulo, { color: theme.text }]}>{titulo}</Text>
            <Text style={{ color: theme.textMuted }}>{detalle}</Text>
          </View>
          <ChevronRight color={theme.textMuted} size={20} />
        </Tarjeta>
      ) : null}

      {desvinculaciones.map((n) => (
        <Tarjeta key={n.id} estilo={styles.tarjeta}>
          <View style={styles.fila}>
            <CirculoIcono color={theme.textMuted} fondo={theme.inset} icono={Link2Off} />
            <View style={styles.textos}>
              <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
                {t(`${k}.desvinculacionTitulo`)}
              </Text>
              <Text style={{ color: theme.textMuted }}>{n.mensaje}</Text>
            </View>
          </View>
          <Boton
            alPresionar={() => void marcar(n.id)}
            etiqueta={t(`${k}.entendido`)}
            variante="secundario"
          />
        </Tarjeta>
      ))}

      {falloAccion ? (
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {t(`${k}.errorAccion`)}
        </Text>
      ) : null}

      <HojaInferior
        alCerrar={() => setHojaAbierta(false)}
        estiloHoja={[styles.hoja, { paddingBottom: margenes.bottom + Espacios.l }]}
        visible={hojaAbierta && varias}
      >
        <Text accessibilityRole="header" style={[styles.tituloHoja, { color: theme.text }]}>
          {titulo}
        </Text>
        {auditorias.map((n, i) => (
          <Fila key={n.id} primera={i === 0}>
            <Pressable accessibilityRole="button" onPress={() => abrir(n)} style={styles.fila}>
              <View style={styles.textos}>
                <Text style={[styles.titulo, { color: theme.text }]}>
                  {n.nombre_conjunto ?? n.mensaje}
                </Text>
                <Text style={{ color: theme.textMuted }}>{formatearFecha(n.created_at)}</Text>
              </View>
              <ChevronRight color={theme.textMuted} size={20} />
            </Pressable>
          </Fila>
        ))}
      </HojaInferior>
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: Espacios.m },
  tarjeta: { gap: Espacios.m },
  fila: { flexDirection: "row", alignItems: "center", gap: Espacios.m, minHeight: 48 },
  textos: { flex: 1, gap: 2 },
  titulo: { fontSize: 15, fontWeight: "700" },
  hoja: { paddingHorizontal: Espacios.l },
  tituloHoja: { fontSize: 18, fontWeight: "700" },
});
