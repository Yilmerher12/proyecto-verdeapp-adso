import { useCallback, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import { FilaAuditoria } from "@/components/ListaAuditoriasSemana";
import { ListaPaginada } from "@/components/ListaPaginada";
import { Pantalla } from "@/components/Pantalla";
import { PendientesAuditoria } from "@/components/PendientesAuditoria";
import { usePendientesAuditoria } from "@/hooks/use-pendientes-auditoria";
import { useTheme } from "@/hooks/use-theme";

type Pagina = components["schemas"]["AuditoriasListResponse"];

// ¿Qué? Pantalla «Auditorías» del Reciclador: arriba lo pendiente de esta semana por conjunto y debajo «Mis auditorías», su
//       historial con scroll infinito.
// ¿Para qué? Es la pantalla de la barra donde se hace su trabajo semanal (sección 4 del prototipo del Reciclador). «Auditar
//           ahora» abre el formulario.
// ¿Impacto? Los márgenes laterales (16) van en la cabecera y en cada fila, no en la lista, para que la línea de cada fila quede
//           dentro de los márgenes y nada se pegue al borde de la pantalla (issue #826). Toda la pantalla es la lista y los pendientes son su cabecera: una lista (FlatList) no puede ir dentro de un
//           ScrollView. Al volver a la pantalla (por ejemplo después de enviar una auditoría) se piden de nuevo los pendientes
//           y el historial; la primera vez no, porque ya se están cargando.
async function pedirMias(limit: number, offset: number) {
  const { data } = await api.get<Pagina>("/api/v1/auditorias-conjunto/mias", {
    params: { limit, offset },
  });
  return data;
}

export default function Auditorias() {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const { enviada } = useLocalSearchParams<{ enviada?: string }>();
  const pendientes = usePendientesAuditoria();
  const [version, setVersion] = useState(0);
  const primera = useRef(true);
  const { recargar } = pendientes;

  useFocusEffect(
    useCallback(() => {
      if (primera.current) {
        primera.current = false;
        return;
      }
      setVersion((v) => v + 1);
      void recargar();
    }, [recargar]),
  );

  return (
    <Pantalla>
      <ListaPaginada
        pedir={pedirMias}
        clave={`mias|${version}`}
        keyExtractor={(a) => a.id_auditoria}
        renderItem={({ item }) => (
          <View style={styles.fila}>
            <FilaAuditoria
              auditoria={item}
              mostrarConjunto
              alAbrir={() =>
                router.push({ pathname: "/auditoria", params: { id: item.id_auditoria } })
              }
            />
          </View>
        )}
        vacio={{ titulo: t("auditorias.vacioTitulo"), mensaje: t("auditorias.vacio") }}
        cabecera={
          <View style={styles.cabecera}>
            {enviada ? (
              <Text
                accessibilityLiveRegion="polite"
                style={{ color: theme.accent, fontWeight: "700" }}
              >
                {t("auditorias.enviada")}
              </Text>
            ) : null}
            <PendientesAuditoria
              conjuntos={pendientes.cargando ? null : pendientes.conjuntos}
              ultimas={pendientes.ultimas}
              error={pendientes.error}
              alAuditar={(conjunto) =>
                router.push({ pathname: "/reciclador/auditar", params: { conjunto } })
              }
              alReintentar={() => void pendientes.recargar()}
            />
            <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
              {t("auditorias.misAuditorias")}
            </Text>
          </View>
        }
      />
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  cabecera: { gap: 16, paddingBottom: 4, paddingHorizontal: 16, paddingTop: 12 },
  fila: { paddingHorizontal: 16 },
  titulo: { fontSize: 17, fontWeight: "700" },
});
