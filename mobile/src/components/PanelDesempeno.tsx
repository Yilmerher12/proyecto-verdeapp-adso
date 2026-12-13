import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { EsqueletoLista, EstadoDeError, EstadoVacio } from "@/components/EstadosComunes";
import { GraficaDesempenoSemanal } from "@/components/GraficaDesempenoSemanal";
import { LeyendaNiveles } from "@/components/LeyendaNiveles";
import { ListaAuditoriasSemana } from "@/components/ListaAuditoriasSemana";
import { Pestanas } from "@/components/Pestanas";
import { RankingTemas } from "@/components/RankingTemas";
import { ResumenDesempeno } from "@/components/ResumenDesempeno";
import { TablaDesempenoSemanal } from "@/components/TablaDesempenoSemanal";
import {
  lunesInicial,
  MINIMO_AUDITORIAS_GRAFICA,
  rangoSemana,
  totalSemana,
} from "@/desempeno/calculos";
import { useAuditoriasPorSemana } from "@/hooks/use-auditorias-semana";
import { useDesempeno } from "@/hooks/use-desempeno";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? El panel de Desempeño de un conjunto: los cuatro números, la gráfica de barras por semana (o su tabla) y, debajo,
//       las pestañas «Semana elegida» y «Por tema».
// ¿Para qué? Es `PanelDesempeno` de la web. Está hecho para reutilizarse: recibe el conjunto (`idConjunto`, sin él el backend
//           usa el del Residente) y el período en semanas (`semanas`). El Administrador de Conjunto lo usará después con sus
//           selectores de conjunto y de período; los selectores y el PDF NO están aquí.
// ¿Impacto? Con menos de 4 auditorías en el período no se dibuja la gráfica (no dice nada): se avisa y se muestra la lista
//           de auditorías del período. La semana que se abre sola es la más reciente con auditorías. Toda la pantalla se
//           desplaza junta; el color nunca es la única señal.
type Vista = "semana" | "temas";

export function PanelDesempeno({ idConjunto, semanas }: { idConjunto?: string; semanas: number }) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { cargando, datos, error, recargar } = useDesempeno(idConjunto, semanas);
  const [vista, setVista] = useState<Vista>("semana");
  const [comoTabla, setComoTabla] = useState(false);
  const clave = `${idConjunto ?? ""}|${semanas}`;
  const [eleccion, setEleccion] = useState<{ clave: string; lunes: string } | null>(null);

  const pocosDatos = !!datos && datos.total < MINIMO_AUDITORIAS_GRAFICA;
  const lunesPorDefecto = datos ? lunesInicial(datos.semanas) : null;
  const seleccionada = eleccion?.clave === clave ? eleccion.lunes : lunesPorDefecto;

  // ¿Qué? Qué semanas hay que traer: todas las que tienen auditorías si hay pocos datos (lista del período); si no, la
  //       elegida y la inicial (de esta sale la fecha de la última auditoría).
  const necesarias = !datos
    ? []
    : pocosDatos
      ? datos.semanas.filter((s) => totalSemana(s) > 0).map((s) => s.lunes)
      : [...new Set([seleccionada, lunesPorDefecto].filter((l): l is string => !!l))];
  const { deSemana } = useAuditoriasPorSemana(necesarias, idConjunto);

  if (cargando) return <EsqueletoLista filas={6} />;
  if (!datos) return <EstadoDeError error={error} alReintentar={recargar} />;

  const fechaUltima = datos.total > 0 ? (deSemana(lunesPorDefecto)?.[0]?.created_at ?? null) : null;
  const elegir = (lunes: string) => setEleccion({ clave, lunes });
  const ultimoLunes = datos.semanas[datos.semanas.length - 1]?.lunes;

  if (pocosDatos) {
    const cargadas = necesarias.map(deSemana);
    const listaDelPeriodo = cargadas.some((l) => l === null)
      ? null
      : cargadas.some((l) => l === undefined)
        ? undefined
        : cargadas.flatMap((l) => l ?? []).sort((a, b) => b.created_at.localeCompare(a.created_at));
    return (
      <ScrollView contentContainerStyle={styles.contenido}>
        <ResumenDesempeno desempeno={datos} fechaUltima={fechaUltima} />
        <EstadoVacio
          titulo={t("desempeno.sinGrafica")}
          mensaje={t("desempeno.pocosDatos", { minimo: MINIMO_AUDITORIAS_GRAFICA, semanas })}
        />
        <ListaAuditoriasSemana
          titulo={t("desempeno.semana.tituloPeriodo")}
          auditorias={listaDelPeriodo}
          mensajeVacio={t("desempeno.semana.vaciaPeriodo")}
        />
      </ScrollView>
    );
  }

  const { desde, hasta } = seleccionada
    ? rangoSemana(seleccionada, i18n.language)
    : { desde: "", hasta: "" };
  const tituloSemana = t(
    seleccionada === ultimoLunes ? "desempeno.semana.tituloEnCurso" : "desempeno.semana.titulo",
    { desde, hasta },
  );

  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <ResumenDesempeno desempeno={datos} fechaUltima={fechaUltima} />

      <View style={styles.seccion}>
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
          {t("desempeno.grafica.titulo")}
        </Text>
        <Text style={[styles.ayuda, { color: theme.textMuted }]}>
          {t("desempeno.grafica.ayuda")}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => setComoTabla((v) => !v)}
          style={[styles.boton, { borderColor: theme.border }]}
        >
          <Text style={{ color: theme.link, fontWeight: "600" }}>
            {comoTabla
              ? t("desempeno.grafica.verComoGrafica")
              : t("desempeno.grafica.verComoTabla")}
          </Text>
        </Pressable>
        <LeyendaNiveles />
        {comoTabla ? (
          <TablaDesempenoSemanal
            semanas={datos.semanas}
            seleccionada={seleccionada}
            alSeleccionar={elegir}
          />
        ) : (
          <GraficaDesempenoSemanal
            semanas={datos.semanas}
            seleccionada={seleccionada}
            alSeleccionar={elegir}
          />
        )}
      </View>

      <Pestanas
        pestanas={[
          { id: "semana" as const, texto: t("desempeno.pestanas.semana") },
          { id: "temas" as const, texto: t("desempeno.pestanas.temas") },
        ]}
        activa={vista}
        alElegir={setVista}
      />

      {vista === "semana" ? (
        <ListaAuditoriasSemana
          titulo={tituloSemana}
          auditorias={deSemana(seleccionada)}
          mensajeVacio={t("desempeno.semana.vacia")}
        />
      ) : (
        <RankingTemas temas={datos.temas} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 16, gap: 20 },
  seccion: { gap: 8 },
  titulo: { fontSize: 18, fontWeight: "700" },
  ayuda: { fontSize: 12 },
  boton: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
});
