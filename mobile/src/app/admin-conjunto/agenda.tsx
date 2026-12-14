import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { cambiarEstadoTema, pedirAgenda } from "@/agenda/api";
import { alCambiarAgenda, avisarCambioDeAgenda, elegirTema } from "@/agenda/estado";
import type { ItemAgenda } from "@/agenda/reglas";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { HojaDescargarAgenda } from "@/components/HojaDescargarAgenda";
import { EsqueletoLista, EstadoDeError, EstadoVacio } from "@/components/EstadosComunes";
import { ListaPaginada } from "@/components/ListaPaginada";
import { Pantalla } from "@/components/Pantalla";
import { Pestanas } from "@/components/Pestanas";
import { SelectorConjunto } from "@/components/SelectorConjunto";
import { TarjetaTemaAgenda } from "@/components/TarjetaTemaAgenda";
import { useConjuntosAdministrados } from "@/hooks/use-conjuntos-administrados";
import { useTheme } from "@/hooks/use-theme";

type Vista = "pendientes" | "archivadas";
const TIEMPO_DESHACER_MS = 6000;

// ¿Qué? Pantalla «Agenda» del Administrador de Conjunto: los temas que el comité lleva a su reunión, de a 20, en las pestañas «Por
//       tratar» y «Archivadas», del conjunto que se elija.
// ¿Para qué? Es la lista de `AdminConjuntoAgendaPage.tsx` de la web (sección 5 del prototipo). La agenda es por conjunto y solo la ve
//           su administrador.
// ¿Impacto? Al archivar un tema el aviso trae «Deshacer» durante 6 segundos (la web lo deja fijo; en el teléfono estorbaría); pasado ese
//           tiempo el tema se recupera desde «Archivadas». Con un solo conjunto no hay selector. Cambiar de conjunto o de pestaña reinicia la lista desde el principio. Al agregar,
//           archivar, restaurar o eliminar un tema (ver `agenda/estado.ts`) la lista vuelve a pedir y muestra arriba qué pasó.
export default function Agenda() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const datos = useConjuntosAdministrados();
  const [elegido, setElegido] = useState("");
  const [vista, setVista] = useState<Vista>("pendientes");
  const [version, setVersion] = useState(0);
  const [aviso, setAviso] = useState<string | null>(null);
  const [descargando, setDescargando] = useState(false);
  const [recienArchivado, setRecienArchivado] = useState<ItemAgenda | null>(null);
  const idConjunto = datos.conjuntos.find((c) => c.id_conjunto_residencial === elegido)
    ? elegido
    : (datos.conjuntos[0]?.id_conjunto_residencial ?? "");

  useEffect(
    () =>
      alCambiarAgenda(({ mensaje, vista: nueva, archivado }) => {
        setVersion((n) => n + 1);
        setAviso(mensaje);
        setRecienArchivado(archivado ?? null);
        if (nueva) setVista(nueva);
      }),
    [],
  );

  // ¿Qué? «Deshacer» dura 6 segundos y desaparece solo; el aviso de texto se queda hasta el próximo cambio.
  useEffect(() => {
    if (!recienArchivado) return;
    const temporizador = setTimeout(() => setRecienArchivado(null), TIEMPO_DESHACER_MS);
    return () => clearTimeout(temporizador);
  }, [recienArchivado]);

  // ¿Qué? Devuelve a «Por tratar» el tema recién archivado. Es el mismo `PATCH` de «Volver a por tratar», a un toque.
  async function deshacer() {
    if (!recienArchivado) return;
    const tema = recienArchivado;
    setRecienArchivado(null);
    try {
      await cambiarEstadoTema(idConjunto, tema.id, "PENDIENTE");
      avisarCambioDeAgenda(null);
    } catch (fallo) {
      setAviso(mensajeDeError(fallo, t("agenda.actionError"), t));
    }
  }

  if (datos.cargando) {
    return (
      <Pantalla>
        <EsqueletoLista filas={4} />
      </Pantalla>
    );
  }
  if (datos.error && datos.conjuntos.length === 0) {
    return (
      <Pantalla>
        <EstadoDeError error={datos.error} alReintentar={() => void datos.recargar()} />
      </Pantalla>
    );
  }
  if (datos.conjuntos.length === 0) {
    return (
      <Pantalla>
        <EstadoVacio titulo={t("agenda.sinConjuntosTitulo")} mensaje={t("agenda.noConjuntos")} />
      </Pantalla>
    );
  }

  const vacio = {
    titulo: t("agenda.vacioTitulo"),
    mensaje: t(vista === "pendientes" ? "agenda.emptyPending" : "agenda.emptyArchived"),
  };

  return (
    <Pantalla>
      <ListaPaginada<ItemAgenda>
        clave={`${idConjunto}|${vista}|${version}`}
        encabezado={
          <View style={styles.encabezado}>
            <SelectorConjunto
              activo={idConjunto}
              conjuntos={datos.conjuntos.map((c) => ({
                id: c.id_conjunto_residencial,
                nombre: c.nombre_conjunto,
              }))}
              etiqueta={t("agenda.conjuntoTabs")}
              onCambiar={(id) => {
                setAviso(null);
                setElegido(id);
              }}
            />
            <View style={styles.acciones}>
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  router.push({
                    pathname: "/admin-conjunto/nuevo-tema-agenda",
                    params: { conjunto: idConjunto },
                  })
                }
                style={[styles.agregar, { backgroundColor: theme.accent }]}
              >
                <Text style={{ color: theme.onAccent, fontSize: 16, fontWeight: "600" }}>
                  + {t("agenda.add")}
                </Text>
              </Pressable>
              <Pressable
                accessibilityLabel={t("agenda.download.button")}
                accessibilityRole="button"
                onPress={() => setDescargando(true)}
                style={[
                  styles.descargar,
                  { backgroundColor: theme.inset, borderColor: theme.borderControl },
                ]}
              >
                <SymbolView
                  name={{ ios: "square.and.arrow.down", android: "download" }}
                  size={18}
                  tintColor={theme.text}
                />
                <Text style={{ color: theme.text, fontSize: 16, fontWeight: "600" }}>
                  {t("agenda.download.short")}
                </Text>
              </Pressable>
            </View>
            {aviso ? (
              <View style={styles.aviso}>
                <Text
                  accessibilityLiveRegion="polite"
                  style={{ color: theme.link, fontWeight: "600", flexShrink: 1 }}
                >
                  {aviso}
                </Text>
                {recienArchivado ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void deshacer()}
                    style={[styles.deshacer, { borderColor: theme.borderControl }]}
                  >
                    <Text style={{ color: theme.link, fontWeight: "600" }}>{t("agenda.undo")}</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}
            <Pestanas
              activa={vista}
              alElegir={(id) => {
                setAviso(null);
                setVista(id);
              }}
              pestanas={[
                { id: "pendientes", texto: t("agenda.pendingTitle") },
                { id: "archivadas", texto: t("agenda.archivedTitle") },
              ]}
            />
            {vista === "archivadas" ? (
              <Text style={{ color: theme.textMuted, fontSize: 13 }}>
                {t("agenda.archivedHint")}
              </Text>
            ) : null}
          </View>
        }
        keyExtractor={(tema) => tema.id}
        pedir={pedirAgenda(idConjunto, vista)}
        renderItem={({ item }) => (
          <TarjetaTemaAgenda
            alAbrir={() => {
              elegirTema({
                tema: item,
                idConjunto,
                nombreConjunto:
                  datos.conjuntos.find((c) => c.id_conjunto_residencial === idConjunto)
                    ?.nombre_conjunto ?? "",
              });
              router.push({ pathname: "/admin-conjunto/tema-agenda", params: { id: item.id } });
            }}
            tema={item}
          />
        )}
        vacio={vacio}
      />
      <HojaDescargarAgenda
        abierta={descargando}
        alCerrar={() => setDescargando(false)}
        estadoInicial={vista === "archivadas" ? "ARCHIVADA" : "PENDIENTE"}
        idConjunto={idConjunto}
        nombreConjunto={
          datos.conjuntos.find((c) => c.id_conjunto_residencial === idConjunto)?.nombre_conjunto ??
          ""
        }
      />
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  encabezado: { padding: 16, paddingBottom: 0, gap: 8 },
  acciones: { flexDirection: "row", gap: 8 },
  agregar: {
    flex: 2,
    minHeight: 48,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  descargar: {
    flex: 1,
    minHeight: 48,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  aviso: { flexDirection: "row", alignItems: "center", gap: 12 },
  deshacer: {
    minHeight: 44,
    minWidth: 44,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
  },
});
