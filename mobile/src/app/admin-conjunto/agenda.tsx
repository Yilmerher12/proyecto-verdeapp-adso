import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { pedirAgenda } from "@/agenda/api";
import { alCambiarAgenda } from "@/agenda/estado";
import type { ItemAgenda } from "@/agenda/reglas";
import { EsqueletoLista, EstadoDeError, EstadoVacio } from "@/components/EstadosComunes";
import { ListaPaginada } from "@/components/ListaPaginada";
import { Pantalla } from "@/components/Pantalla";
import { Pestanas } from "@/components/Pestanas";
import { SelectorConjunto } from "@/components/SelectorConjunto";
import { TarjetaTemaAgenda } from "@/components/TarjetaTemaAgenda";
import { useConjuntosAdministrados } from "@/hooks/use-conjuntos-administrados";
import { useTheme } from "@/hooks/use-theme";

type Vista = "pendientes" | "archivadas";

// ¿Qué? Pantalla «Agenda» del Administrador de Conjunto: los temas que el comité lleva a su reunión, de a 20, en las pestañas «Por
//       tratar» y «Archivadas», del conjunto que se elija.
// ¿Para qué? Es la lista de `AdminConjuntoAgendaPage.tsx` de la web (sección 5 del prototipo). La agenda es por conjunto y solo la ve
//           su administrador.
// ¿Impacto? Con un solo conjunto no hay selector. Cambiar de conjunto o de pestaña reinicia la lista desde el principio. Al agregar,
//           archivar, restaurar o eliminar un tema (ver `agenda/estado.ts`) la lista vuelve a pedir y muestra arriba qué pasó.
export default function Agenda() {
  const theme = useTheme();
  const { t } = useTranslation();
  const datos = useConjuntosAdministrados();
  const [elegido, setElegido] = useState("");
  const [vista, setVista] = useState<Vista>("pendientes");
  const [version, setVersion] = useState(0);
  const [aviso, setAviso] = useState<string | null>(null);
  const idConjunto = datos.conjuntos.find((c) => c.id_conjunto_residencial === elegido)
    ? elegido
    : (datos.conjuntos[0]?.id_conjunto_residencial ?? "");

  useEffect(
    () =>
      alCambiarAgenda(({ mensaje, vista: nueva }) => {
        setVersion((n) => n + 1);
        setAviso(mensaje);
        if (nueva) setVista(nueva);
      }),
    [],
  );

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
            {aviso ? (
              <Text
                accessibilityLiveRegion="polite"
                style={{ color: theme.link, fontWeight: "600" }}
              >
                {aviso}
              </Text>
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
        renderItem={({ item }) => <TarjetaTemaAgenda tema={item} />}
        vacio={vacio}
      />
    </Pantalla>
  );
}

const styles = StyleSheet.create({ encabezado: { padding: 16, paddingBottom: 0, gap: 8 } });
