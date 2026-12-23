import { useCallback, useRef, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text } from "react-native";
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
import { SelectorConjunto } from "@/components/SelectorConjunto";
import { useConjuntosAdministrados } from "@/hooks/use-conjuntos-administrados";
import { useNotificaciones } from "@/hooks/use-notificaciones";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Inicio del Administrador de Conjunto: un selector con los conjuntos que administra y debajo el detalle del elegido.
//       Con un solo conjunto no hay selector.
// ¿Para qué? Es el panel de la web. Al entrar queda elegido el primer conjunto con avisos sin leer (si no hay, el primero).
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
  const [elegido, setElegido] = useState<string | null>(null);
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

  // ¿Qué? El conjunto que se muestra. La primera elección se guarda: si no, al leer sus avisos la pantalla saltaría a otro.
  const activo =
    datos.conjuntos.find((c) => c.id_conjunto_residencial === elegido) ??
    datos.conjuntos.find((c) => (datos.sinLeer[c.id_conjunto_residencial] ?? 0) > 0) ??
    datos.conjuntos[0];
  if (activo && elegido !== activo.id_conjunto_residencial) {
    setElegido(activo.id_conjunto_residencial);
  }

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
    return (
      <>
        <SelectorConjunto
          activo={activo.id_conjunto_residencial}
          conjuntos={datos.conjuntos.map((c) => {
            const sinLeer = (datos.sinLeer[c.id_conjunto_residencial] ?? 0) > 0;
            return {
              id: c.id_conjunto_residencial,
              nombre: c.nombre_conjunto,
              marca: sinLeer ? <Text style={{ color: theme.warning }}>●</Text> : undefined,
              marcaTexto: sinLeer ? t("inicioAdminConjunto.conAvisos") : undefined,
            };
          })}
          etiqueta={t("inicioAdminConjunto.selector")}
          onCambiar={setElegido}
        />
        {/* ¿Qué? `key` por conjunto: al cambiar, las pestañas y sus listas empiezan de cero y no muestran datos del anterior. */}
        <DetalleConjunto
          key={activo.id_conjunto_residencial}
          conjunto={activo}
          conSelector={datos.conjuntos.length > 1}
          avisosSinLeer={datos.sinLeer[activo.id_conjunto_residencial] ?? 0}
          alActualizado={recargar}
        />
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
      </ScrollView>
    </Pantalla>
  );
}

const styles = StyleSheet.create({ contenido: { padding: 16, gap: 12 } });
