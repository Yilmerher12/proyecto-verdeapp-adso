import { useRef, useState, type ReactNode } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ScrollViewInstance,
  type ScrollViewProps,
} from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import { EsqueletoLista, EstadoDeError, EstadoVacio } from "@/components/EstadosComunes";
import { Boton } from "@/components/Boton";
import { GraficaDesempenoSemanal } from "@/components/GraficaDesempenoSemanal";
import { LeyendaNiveles } from "@/components/LeyendaNiveles";
import { FilaAuditoria, ListaAuditoriasSemana } from "@/components/ListaAuditoriasSemana";
import { ListaPaginada } from "@/components/ListaPaginada";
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
import { useAuditoriasPorSemana, type AuditoriaConjunto } from "@/hooks/use-auditorias-semana";
import { useDesempeno } from "@/hooks/use-desempeno";
import type { Bloque } from "@/hooks/use-paginado";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? El panel de Desempeño de un conjunto: los cuatro números, la gráfica de barras por semana (o su tabla) y, debajo,
//       las pestañas «Semana elegida» y «Por tema».
// ¿Para qué? Es `PanelDesempeno` de la web. Está hecho para reutilizarse: recibe el conjunto (`idConjunto`, sin él el backend
//           usa el del Residente) y el período en semanas (`semanas`). El Administrador de Conjunto lo usa con sus selectores de
//           conjunto y de período, que le llegan por `cabecera` (se dibuja arriba de todo, dentro del mismo scroll). Los selectores
//           y el PDF no son parte del panel.
// ¿Impacto? Con menos de 4 auditorías en el período no se dibuja la gráfica (no dice nada): se avisa y se muestra la lista
//           de auditorías del período. La semana que se abre sola es la más reciente con auditorías. Toda la pantalla se
//           desplaza junta; el color nunca es la única señal.
//           `cargarHistorial` (el Residente la pasa) agrega la pestaña «Todas las auditorías», con el historial completo y
//           paginado con scroll infinito. Esa lista no puede ir dentro de un ScrollView, así que en esa pestaña TODO el panel
//           (números, gráfica y pestañas) pasa a ser la cabecera de la lista (`ListaPaginada` con `cabecera`). Con pocas
//           auditorías y `cargarHistorial`, abajo va el historial completo en vez de solo el período.
type Vista = "semana" | "todas" | "temas";

// ¿Qué? Lo que el panel recuerda de dónde estaba la persona: hasta dónde había bajado y dónde queda la barra de pestañas.
// ¿Para qué? Al cambiar de pestaña o de período el panel se vuelve a armar y subía al inicio; así se queda donde estaba (issue #828).
// ¿Impacto? Vive en un `useRef` del panel: no provoca dibujos nuevos. La posición que se devuelve nunca pasa de la barra de
//           pestañas, para que no se pierda de vista si la nueva pestaña es más corta que la anterior.
type Memoria = { offset: number; yPestanas: number };
// ¿Qué? Cómo leer y guardar esa memoria sin tocar el objeto desde otro componente (el panel es quien la modifica).
type Posicion = {
  inicial: () => number;
  guardar: (y: number) => void;
  marcarPestanas: (y: number) => void;
};

// ¿Qué? Un ScrollView que avisa hasta dónde bajó la persona y, al armarse, vuelve a esa posición.
function ScrollRecordado({
  posicion,
  children,
  ...resto
}: { posicion: Posicion; children: ReactNode } & ScrollViewProps) {
  const referencia = useRef<ScrollViewInstance>(null);
  const restaurado = useRef(false);
  return (
    <ScrollView
      ref={referencia}
      {...resto}
      onContentSizeChange={() => {
        if (restaurado.current) return;
        restaurado.current = true;
        const y = posicion.inicial();
        if (y > 0) referencia.current?.scrollTo({ y, animated: false });
      }}
      onScroll={(evento) => {
        posicion.guardar(evento.nativeEvent.contentOffset.y);
      }}
      scrollEventThrottle={100}
      testID="panel-desempeno"
    >
      {children}
    </ScrollView>
  );
}

export function PanelDesempeno({
  idConjunto,
  semanas,
  cargarHistorial,
  cabecera,
}: {
  idConjunto?: string;
  semanas: number;
  // Lo de arriba de la pantalla (selectores, botón de PDF). Puede ser una función que recibe si el período tiene auditorías
  // (`undefined` mientras carga o si falló): así el botón de PDF se apaga cuando no hay nada que descargar.
  cabecera?: ReactNode | ((hayAuditorias: boolean | undefined) => ReactNode);
  cargarHistorial?: (limit: number, offset: number) => Promise<Bloque<AuditoriaConjunto>>;
}) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { cargando, datos, error, recargar } = useDesempeno(idConjunto, semanas);
  const [vista, setVista] = useState<Vista>("semana");
  const memoria = useRef<Memoria>({ offset: 0, yPestanas: Number.POSITIVE_INFINITY });
  const posicion: Posicion = {
    inicial: () => Math.min(memoria.current.offset, memoria.current.yPestanas),
    guardar: (y) => {
      memoria.current.offset = y;
    },
    marcarPestanas: (y) => {
      memoria.current.yPestanas = y;
    },
  };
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

  // ¿Qué? Pone la `cabecera` (los selectores del Administrador de Conjunto) arriba de lo que se vea, también al cargar o fallar.
  // ¿Para qué? Si falla un conjunto o un período, la persona debe poder elegir otro sin salir de la pantalla.
  const encabezado = (hayAuditorias: boolean | undefined) =>
    typeof cabecera === "function" ? cabecera(hayAuditorias) : cabecera;
  const conCabecera = (contenido: ReactNode) => (
    <ScrollView contentContainerStyle={styles.contenido}>
      {encabezado(undefined)}
      {contenido}
    </ScrollView>
  );
  if (cargando) return conCabecera(<EsqueletoLista filas={6} />);
  if (!datos) return conCabecera(<EstadoDeError error={error} alReintentar={recargar} />);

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
    const avisoPocosDatos = (
      <>
        {encabezado(datos.total > 0)}
        <ResumenDesempeno desempeno={datos} fechaUltima={fechaUltima} />
        <EstadoVacio
          titulo={t("desempeno.sinGrafica")}
          mensaje={t("desempeno.pocosDatos", { minimo: MINIMO_AUDITORIAS_GRAFICA, semanas })}
        />
      </>
    );
    if (cargarHistorial)
      return (
        <HistorialCompleto
          cabecera={avisoPocosDatos}
          cargar={cargarHistorial}
          clave={clave}
          posicion={posicion}
        />
      );
    return (
      <ScrollRecordado contentContainerStyle={styles.contenido} posicion={posicion}>
        {avisoPocosDatos}
        <ListaAuditoriasSemana
          titulo={t("desempeno.semana.tituloPeriodo")}
          auditorias={listaDelPeriodo}
          mensajeVacio={t("desempeno.semana.vaciaPeriodo")}
        />
      </ScrollRecordado>
    );
  }

  const { desde, hasta } = seleccionada
    ? rangoSemana(seleccionada, i18n.language)
    : { desde: "", hasta: "" };
  const tituloSemana = t(
    seleccionada === ultimoLunes ? "desempeno.semana.tituloEnCurso" : "desempeno.semana.titulo",
    { desde, hasta },
  );

  const superior = (
    <>
      {encabezado(datos.total > 0)}
      <ResumenDesempeno desempeno={datos} fechaUltima={fechaUltima} />

      <View style={styles.seccion}>
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
          {t("desempeno.grafica.titulo")}
        </Text>
        <Text style={[styles.ayuda, { color: theme.textMuted }]}>
          {t("desempeno.grafica.ayuda")}
        </Text>
        <Boton
          alPresionar={() => setComoTabla((v) => !v)}
          etiqueta={
            comoTabla ? t("desempeno.grafica.verComoGrafica") : t("desempeno.grafica.verComoTabla")
          }
          variante="secundario"
        />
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

      <View onLayout={(e) => posicion.marcarPestanas(e.nativeEvent.layout.y)}>
        <Pestanas
          pestanas={[
            { id: "semana" as const, texto: t("desempeno.pestanas.semana") },
            ...(cargarHistorial
              ? [{ id: "todas" as const, texto: t("desempeno.pestanas.todas") }]
              : []),
            { id: "temas" as const, texto: t("desempeno.pestanas.temas") },
          ]}
          activa={vista}
          alElegir={setVista}
        />
      </View>
    </>
  );

  if (vista === "todas" && cargarHistorial) {
    return (
      <HistorialCompleto
        cabecera={superior}
        cargar={cargarHistorial}
        clave={clave}
        posicion={posicion}
      />
    );
  }

  return (
    <ScrollRecordado contentContainerStyle={styles.contenido} posicion={posicion}>
      {superior}
      {vista === "semana" ? (
        <ListaAuditoriasSemana
          titulo={tituloSemana}
          auditorias={deSemana(seleccionada)}
          mensajeVacio={t("desempeno.semana.vacia")}
        />
      ) : (
        <RankingTemas temas={datos.temas} />
      )}
    </ScrollRecordado>
  );
}

// ¿Qué? El historial completo de auditorías del conjunto, con scroll infinito, con el resto del panel como cabecera.
// ¿Para qué? La pestaña «Todas las auditorías» (y la lista del Residente con pocas auditorías).
function HistorialCompleto({
  cabecera,
  cargar,
  clave,
  posicion,
}: {
  cabecera: ReactNode;
  cargar: (limit: number, offset: number) => Promise<Bloque<AuditoriaConjunto>>;
  clave: string;
  posicion: Posicion;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <ListaPaginada
      pedir={cargar}
      clave={`historial|${clave}`}
      keyExtractor={(a) => a.id_auditoria}
      renderItem={({ item }) => (
        <View style={styles.filaHistorial}>
          <FilaAuditoria
            auditoria={item}
            alAbrir={() =>
              router.push({ pathname: "/auditoria", params: { id: item.id_auditoria } })
            }
          />
        </View>
      )}
      vacio={{
        titulo: t("desempeno.semana.sinAuditorias"),
        mensaje: t("desempeno.semana.vaciaHistorial"),
      }}
      cabecera={<View style={styles.contenido}>{cabecera}</View>}
      desplazamientoInicial={posicion.inicial()}
      alDesplazar={posicion.guardar}
    />
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 16, gap: 20 },
  filaHistorial: { paddingHorizontal: 16 },
  seccion: { gap: 8 },
  titulo: { fontSize: 18, fontWeight: "700" },
  ayuda: { fontSize: 12 },
});
