import { useCallback, useRef, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";

import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import { AvisoExito } from "@/components/AvisoExito";
import { FilaMiAuditoria } from "@/components/FilaMiAuditoria";
import { ListaPaginada } from "@/components/ListaPaginada";
import { Pantalla } from "@/components/Pantalla";
import { PendientesAuditoria } from "@/components/PendientesAuditoria";
import { ContenidoDePestana, Pestanas } from "@/components/Pestanas";
import { SelectorConjunto } from "@/components/SelectorConjunto";
import { usePendientesAuditoria } from "@/hooks/use-pendientes-auditoria";
import { lunesDeBogota, rangoSemana } from "@/desempeno/calculos";
import { necesitaAuditoria } from "@/reciclador/reglas";

type Pagina = components["schemas"]["AuditoriasListResponse"];
type Pestana = "porAuditar" | "historial";

// ¿Qué? Pantalla «Auditorías» del Reciclador, con dos pestañas: «Por auditar» (qué conjuntos faltan) e «Historial» (sus
//       auditorías con scroll infinito, una tarjeta por semana).
// ¿Para qué? Son dos trabajos distintos: auditar y revisar lo enviado (issue #931).
// ¿Impacto? Después de enviar se abre «Historial», donde se ve el aviso y la fila nueva. Al volver a la pantalla se piden de
//           nuevo los pendientes y el historial; la primera vez no, porque ya se están cargando. Una lista (FlatList) no puede
//           ir dentro de un ScrollView: por eso el selector es la cabecera de la lista.
// ¿Qué? Pide una página del historial; con `idConjunto` solo las de ese conjunto (el backend acepta `id_conjunto`).
async function pedirMias(limit: number, offset: number, idConjunto: string) {
  const { data } = await api.get<Pagina>("/api/v1/auditorias-conjunto/mias", {
    params: { limit, offset, id_conjunto: idConjunto || undefined },
  });
  return data;
}

// ¿Qué? El título de la semana de una auditoría: «Esta semana», «Semana pasada» o «Del 7 dic al 13 dic».
function tituloDeSemana(instante: string, t: TFunction) {
  const lunes = lunesDeBogota(instante);
  if (lunes === lunesDeBogota(Date.now())) return t("auditorias.estaSemana");
  if (lunes === lunesDeBogota(Date.now() - 7 * 24 * 60 * 60 * 1000)) {
    return t("auditorias.semanaPasada");
  }
  return t("auditorias.semanaRango", rangoSemana(lunes));
}

export default function Auditorias() {
  const { t } = useTranslation();
  const router = useRouter();
  const { enviada } = useLocalSearchParams<{ enviada?: string }>();
  const pendientes = usePendientesAuditoria();
  const [version, setVersion] = useState(0);
  // «» = todos los conjuntos; con un id, solo el historial de ese conjunto.
  const [filtro, setFiltro] = useState("");
  const [pestana, setPestana] = useState<Pestana>(enviada ? "historial" : "porAuditar");
  // Al llegar el aviso de «enviada» con la pantalla ya montada se pasa a «Historial».
  const [enviadaAntes, setEnviadaAntes] = useState(enviada);
  if (enviada !== enviadaAntes) {
    setEnviadaAntes(enviada);
    if (enviada) setPestana("historial");
  }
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

  const faltan = pendientes.cargando
    ? 0
    : pendientes.conjuntos.filter((c) =>
        necesitaAuditoria(pendientes.ultimas, c.id_conjunto_residencial),
      ).length;
  return (
    <Pantalla>
      <Pestanas<Pestana>
        pestanas={[
          {
            id: "porAuditar",
            texto: faltan ? t("auditorias.porAuditarN", { n: faltan }) : t("auditorias.porAuditar"),
          },
          { id: "historial", texto: t("auditorias.historial") },
        ]}
        activa={pestana}
        alElegir={setPestana}
        bajoElTitulo
      />
      <ContenidoDePestana clave={pestana}>
        {pestana === "porAuditar" ? (
          <ScrollView contentContainerStyle={styles.cabecera}>
            <PendientesAuditoria
              conjuntos={pendientes.cargando ? null : pendientes.conjuntos}
              ultimas={pendientes.ultimas}
              error={pendientes.error}
              alAuditar={(conjunto) =>
                router.push({ pathname: "/reciclador/auditar", params: { conjunto } })
              }
              alReintentar={() => void pendientes.recargar()}
            />
          </ScrollView>
        ) : (
          <ListaPaginada
            pedir={(limit, offset) => pedirMias(limit, offset, filtro)}
            clave={`mias|${version}|${filtro}`}
            keyExtractor={(a) => a.id_auditoria}
            tituloDeGrupo={(a) => tituloDeSemana(a.created_at, t)}
            renderItem={({ item }) => (
              <FilaMiAuditoria
                auditoria={item}
                alAbrir={() =>
                  router.push({ pathname: "/auditoria", params: { id: item.id_auditoria } })
                }
              />
            )}
            vacio={{ titulo: t("auditorias.vacioTitulo"), mensaje: t("auditorias.vacio") }}
            cabecera={
              <View style={styles.cabecera}>
                {enviada ? <AvisoExito texto={t("auditorias.enviada")} /> : null}
                <SelectorConjunto
                  activo={filtro}
                  conjuntos={
                    pendientes.conjuntos.length > 1
                      ? [
                          { id: "", nombre: t("auditorias.todosLosConjuntos") },
                          ...pendientes.conjuntos.map((c) => ({
                            id: c.id_conjunto_residencial,
                            nombre: c.nombre_conjunto,
                          })),
                        ]
                      : []
                  }
                  etiqueta={t("auditorias.filtrarPorConjunto")}
                  onCambiar={setFiltro}
                />
              </View>
            }
          />
        )}
      </ContenidoDePestana>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  cabecera: { gap: 16, paddingBottom: 4, paddingHorizontal: 16, paddingTop: 12 },
});
