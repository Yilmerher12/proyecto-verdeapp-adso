import { useCallback, useRef, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import { BannersInicioAdmin } from "@/components/BannersInicioAdmin";
import { DetalleConjunto } from "@/components/DetalleConjunto";
import {
  AvisoDeActualizacion,
  EsqueletoLista,
  EstadoDeError,
  EstadoVacio,
} from "@/components/EstadosComunes";
import { Pantalla } from "@/components/Pantalla";
import { TarjetaConjuntoAdmin } from "@/components/TarjetaConjuntoAdmin";
import { useConjuntosAdministrados } from "@/hooks/use-conjuntos-administrados";
import { useNotificaciones } from "@/hooks/use-notificaciones";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Inicio del Administrador de Conjunto: la lista de los conjuntos que administra, cada uno como tarjeta que abre su detalle.
//       Con un solo conjunto no hay lista: se muestra directo su detalle.
// ¿Para qué? Sección 3 del prototipo del Administrador de Conjunto. En la web es un panel con un selector de conjunto; en el
//           teléfono cada conjunto abre su pantalla.
// ¿Impacto? Es un ScrollView con «deslizar para actualizar». Al volver a esta pestaña se piden los datos de nuevo (los avisos
//           sin leer cambian al leerlos en el detalle); la primera vez no, porque ya se están cargando. Sin conjuntos asignados
//           dice que hay que hablar con el equipo de VerdeApp.
export default function InicioAdminConjunto() {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const datos = useConjuntosAdministrados();
  const avisos = useNotificaciones();
  const [refrescando, setRefrescando] = useState(false);
  const primera = useRef(true);
  const { recargar } = datos;
  const { recargar: recargarAvisos } = avisos;

  useFocusEffect(
    useCallback(() => {
      if (primera.current) {
        primera.current = false;
        return;
      }
      void recargar();
      void recargarAvisos();
    }, [recargar, recargarAvisos]),
  );

  async function refrescar() {
    setRefrescando(true);
    await Promise.all([recargar(), recargarAvisos()]);
    setRefrescando(false);
  }

  // ¿Qué? Los conjuntos que administra hoy, o `null` mientras no se sepa (cargando o con error): el banner de «Desvinculación
  //       aprobada» espera a saberlo para no salir de más.
  const idsConjuntos =
    datos.cargando || datos.error ? null : datos.conjuntos.map((c) => c.id_conjunto_residencial);

  function contenido() {
    if (datos.cargando) return <EsqueletoLista filas={3} />;
    if (datos.error && datos.conjuntos.length === 0) {
      return <EstadoDeError error={datos.error} alReintentar={() => void recargar()} />;
    }
    if (datos.conjuntos.length === 0) {
      return (
        <EstadoVacio
          titulo={t("inicioAdminConjunto.vacioTitulo")}
          mensaje={t("inicioAdminConjunto.vacio")}
        />
      );
    }
    if (datos.conjuntos.length === 1) {
      const unico = datos.conjuntos[0];
      return (
        <DetalleConjunto
          conjunto={unico}
          avisosSinLeer={datos.sinLeer[unico.id_conjunto_residencial] ?? 0}
          alActualizado={recargar}
        />
      );
    }
    return (
      <>
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
          {t("inicioAdminConjunto.titulo")}
        </Text>
        {datos.conjuntos.map((c) => (
          <TarjetaConjuntoAdmin
            key={c.id_conjunto_residencial}
            conjunto={c}
            sinLeer={datos.sinLeer[c.id_conjunto_residencial] ?? 0}
            alAbrir={() =>
              router.push({
                pathname: "/admin-conjunto/conjunto",
                params: { id: c.id_conjunto_residencial },
              })
            }
          />
        ))}
      </>
    );
  }

  return (
    <Pantalla>
      <ScrollView
        contentContainerStyle={styles.contenido}
        refreshControl={<RefreshControl refreshing={refrescando} onRefresh={refrescar} />}
      >
        {avisos.estado === "listo" ? (
          <BannersInicioAdmin
            notificaciones={avisos.items}
            idsConjuntos={idsConjuntos}
            alVerAuditoria={(id) => router.push({ pathname: "/auditoria", params: { id } })}
            alMarcarLeida={avisos.marcarLeida}
          />
        ) : null}
        {avisos.estado === "error" ? (
          <Text accessibilityRole="alert" style={{ color: theme.error }}>
            {t("inicioAdminConjunto.errorAvisos")}
          </Text>
        ) : null}
        {!datos.cargando && datos.error && datos.conjuntos.length > 0 ? (
          <AvisoDeActualizacion />
        ) : null}
        {contenido()}
        {!datos.cargando && datos.conjuntos.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/admin-conjunto/solicitar-otro-conjunto")}
            style={[
              styles.otroConjunto,
              { backgroundColor: theme.inset, borderColor: theme.borderControl },
            ]}
          >
            <Text style={{ color: theme.text, fontSize: 16, fontWeight: "600" }}>
              {t("inicioAdminConjunto.solicitarOtro")}
            </Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 16, gap: 12 },
  titulo: { fontSize: 17, fontWeight: "700" },
  otroConjunto: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
});
