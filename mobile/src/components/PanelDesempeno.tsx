import { useRef, useState, type ReactNode } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import {
  AvisoDeActualizacion,
  EsqueletoLista,
  EstadoDeError,
  EstadoVacio,
} from "@/components/EstadosComunes";
import { GraficaDesempenoSemanal } from "@/components/GraficaDesempenoSemanal";
import { FilaMiAuditoria } from "@/components/FilaMiAuditoria";
import { ListaAuditoriasSemana } from "@/components/ListaAuditoriasSemana";
import { Pestanas } from "@/components/Pestanas";
import { PieDeLista } from "@/components/PieDeLista";
import { RankingTemas } from "@/components/RankingTemas";
import { ResumenDesempeno } from "@/components/ResumenDesempeno";
import { Tarjeta } from "@/components/Tarjeta";
import { Medidas } from "@/constants/theme";
import {
  lunesInicial,
  MINIMO_AUDITORIAS_GRAFICA,
  rangoSemana,
  tituloDeSemana,
  totalSemana,
} from "@/desempeno/calculos";
import { useAuditoriasPorSemana, type AuditoriaConjunto } from "@/hooks/use-auditorias-semana";
import { useDesempeno } from "@/hooks/use-desempeno";
import { usePaginado, type Bloque } from "@/hooks/use-paginado";
import { useTheme } from "@/hooks/use-theme";
import { ArrowUp } from "lucide-react-native";

// ¿Qué? El panel de Desempeño de un conjunto: el resumen, la gráfica de barras por semana y, debajo, las pestañas «Semana»,
//       «Todas» (si hay historial) y «Por tema».
// ¿Para qué? Lo usan el Residente y el Administrador de Conjunto: recibe el conjunto (`idConjunto`, sin él el backend usa el
//           del Residente) y el período en semanas (`semanas`). Lo de arriba de cada uno (selectores, descarga o nombre del
//           conjunto) llega por `cabecera` y se desplaza con el panel.
// ¿Impacto? Con menos de 4 auditorías en el período no se dibuja la gráfica: se avisa y se muestra la lista. La semana que se
//           abre sola es la más reciente con auditorías. El color nunca es la única señal.
//           Todo el panel vive en UNA sola lista (`ListaDelPanel`, un FlatList) en todos sus estados (cargando, error, pocos
//           datos y las tres pestañas): el resumen, la gráfica y las pestañas son su cabecera y NO se vuelven a armar al
//           cambiar de pestaña; solo cambia lo de abajo (issue #843).
//           `cargarHistorial` agrega la pestaña «Todas», con el historial completo del conjunto, agrupado por semana y con scroll
//           infinito; no depende del período y solo se pide al abrirla (o de entrada si hay pocas auditorías).
type Vista = "semana" | "todas" | "temas";

// ¿Qué? Cuántos píxeles hay que bajar para que aparezca la flecha «Volver arriba» (la misma distancia que en ListaPaginada).
const DISTANCIA_PARA_VOLVER_ARRIBA = 600;

// ¿Qué? Recargar que no hace nada, para el control de «deslizar para recargar» de las pestañas que no recargan.
const sinRefrescar = () => {};

// ¿Qué? «Historial» de mentira, sin nada. ¿Para qué? `usePaginado` se llama siempre (un hook no puede ir dentro de un if) y el
//       Administrador de Conjunto no pasa `cargarHistorial`; con esto el hook queda quieto y sin pedir nada.
const SIN_HISTORIAL = async (): Promise<Bloque<AuditoriaConjunto>> => ({ items: [], total: 0 });

// ¿Qué? La lista única del panel. `cabecera` y `pie` son lo de arriba y lo de abajo; `items` son las filas del historial (vacío en
//       las otras pestañas, donde lo de abajo va en el pie).
// ¿Para qué? Que el contenedor de desplazamiento sea siempre el mismo: React lo conserva entre estados y no reconstruye la cabecera.
// ¿Impacto? Debe dibujarse siempre en el mismo lugar del árbol del panel; si no, vuelve a armarse y reaparece el salto.
//           La flecha «Volver arriba» sale en las tres pestañas al bajar más de 600 px (issue #843): antes solo existía en «Todas»,
//           porque «Semana» y «Por tema» no eran una lista.
function ListaDelPanel({
  cabecera,
  pie,
  items,
  alLlegarAlFinal,
  alRefrescar,
  refrescando = false,
  falloAlActualizar = false,
  enTarjeta = false,
}: {
  cabecera: ReactNode;
  pie: ReactNode;
  items: AuditoriaConjunto[];
  alLlegarAlFinal?: () => void;
  alRefrescar?: () => void;
  refrescando?: boolean;
  falloAlActualizar?: boolean;
  enTarjeta?: boolean;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const semanaDe = (a?: AuditoriaConjunto) => (a ? tituloDeSemana(a.created_at, t) : undefined);
  const referencia = useRef<FlatList<AuditoriaConjunto>>(null);
  const [lejos, setLejos] = useState(false);
  // ¿Qué? Decide si se ve la flecha «Volver arriba» según hasta dónde bajó la persona.
  // ¿Para qué? Se llama también al terminar el arrastre y el impulso: con una lectura cada 100 ms, Android puede no avisar la última
  //           posición de un deslizamiento rápido y la flecha se quedaba mal (aparecía o faltaba a veces, issue #843).
  const actualizarLejos = (y: number) => setLejos(y > DISTANCIA_PARA_VOLVER_ARRIBA);
  return (
    <View style={styles.todo}>
      <FlatList
        ref={referencia}
        data={items}
        keyExtractor={(a) => a.id_auditoria}
        ListFooterComponent={<>{pie}</>}
        ListHeaderComponent={
          <>
            {cabecera}
            {falloAlActualizar ? <AvisoDeActualizacion /> : null}
          </>
        }
        onEndReached={alLlegarAlFinal}
        onEndReachedThreshold={0.5}
        onMomentumScrollEnd={(evento) => actualizarLejos(evento.nativeEvent.contentOffset.y)}
        onScroll={(evento) => actualizarLejos(evento.nativeEvent.contentOffset.y)}
        onScrollEndDrag={(evento) => actualizarLejos(evento.nativeEvent.contentOffset.y)}
        // ¿Qué? El control de «deslizar para recargar» va SIEMPRE, aunque la pestaña no recargue nada (entonces queda apagado).
        // ¿Para qué? En Android, un FlatList con refreshControl se dibuja envuelto en otro elemento nativo. Si el control aparece y
        //           desaparece al cambiar de pestaña, React vuelve a armar toda la lista (cabecera y gráfica incluidas) y la pantalla
        //           salta. Solo le pasaba al Residente, que es quien tiene la pestaña «Todas» (issue #843).
        refreshControl={
          <RefreshControl
            enabled={!!alRefrescar}
            onRefresh={alRefrescar ?? sinRefrescar}
            refreshing={refrescando}
            tintColor={theme.accent}
          />
        }
        renderItem={({ item, index }) => {
          const titulo = semanaDe(item);
          const primera = semanaDe(items[index - 1]) !== titulo;
          const ultima = semanaDe(items[index + 1]) !== titulo;
          return (
            <View
              style={[
                styles.filaHistorial,
                { backgroundColor: theme.card },
                // Con pocos datos no hay tarjeta de pestañas: cada semana es su propia tarjeta.
                !enTarjeta && primera && styles.primeraDeSemana,
                !enTarjeta && ultima && styles.ultimaDeSemana,
              ]}
            >
              {primera ? (
                <Text
                  accessibilityRole="header"
                  style={[styles.semana, { color: theme.textMuted }]}
                >
                  {titulo}
                </Text>
              ) : null}
              <View style={[styles.linea, { borderTopColor: theme.border }]}>
                <FilaMiAuditoria
                  auditoria={item}
                  mostrarConjunto={false}
                  alAbrir={() =>
                    router.push({ pathname: "/auditoria", params: { id: item.id_auditoria } })
                  }
                />
              </View>
            </View>
          );
        }}
        scrollEventThrottle={16}
        testID="panel-desempeno"
      />
      {lejos && (
        <Pressable
          accessibilityLabel={t("lista.volverArriba")}
          accessibilityRole="button"
          onPress={() => referencia.current?.scrollToOffset({ offset: 0, animated: true })}
          style={[styles.arriba, { backgroundColor: theme.accent }]}
        >
          <ArrowUp size={24} color={theme.onAccent} />
        </Pressable>
      )}
    </View>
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
  const [todasAbierta, setTodasAbierta] = useState(false);
  const clave = `${idConjunto ?? ""}|${semanas}`;
  const [eleccion, setEleccion] = useState<{ clave: string; lunes: string } | null>(null);

  const pocosDatos = !!datos && datos.total < MINIMO_AUDITORIAS_GRAFICA;
  const lunesPorDefecto = datos ? lunesInicial(datos.semanas) : null;
  const seleccionada = eleccion?.clave === clave ? eleccion.lunes : lunesPorDefecto;

  // ¿Qué? Si hoy se ve el historial completo: en la pestaña «Todas», o debajo del aviso cuando hay pocas auditorías.
  const verHistorial = !!cargarHistorial && !!datos && (pocosDatos || vista === "todas");
  const historial = usePaginado(
    cargarHistorial ?? SIN_HISTORIAL,
    `historial|${idConjunto ?? ""}`,
    verHistorial || (!!cargarHistorial && todasAbierta),
  );

  // ¿Qué? Qué semanas hay que traer: todas las que tienen auditorías si hay pocos datos (lista del período); si no, la
  //       elegida y la inicial (de esta sale la fecha de la última auditoría).
  const necesarias = !datos
    ? []
    : pocosDatos
      ? datos.semanas.filter((s) => totalSemana(s) > 0).map((s) => s.lunes)
      : [...new Set([seleccionada, lunesPorDefecto].filter((l): l is string => !!l))];
  const { deSemana } = useAuditoriasPorSemana(necesarias, idConjunto);

  function elegirVista(nueva: Vista) {
    if (nueva === "todas") setTodasAbierta(true);
    setVista(nueva);
  }

  // ¿Qué? Pone la `cabecera` (los selectores del Administrador de Conjunto) arriba de lo que se vea, también al cargar o fallar.
  // ¿Para qué? Si falla un conjunto o un período, la persona debe poder elegir otro sin salir de la pantalla. Siempre dentro del
  //           mismo recuadro, para que los selectores no se vuelvan a armar al cambiar de estado.
  const encabezado = (hayAuditorias: boolean | undefined) =>
    typeof cabecera === "function" ? cabecera(hayAuditorias) : cabecera;
  // `conPestanas`: sin espacio abajo, para que las pestañas y su contenido formen una sola tarjeta (issue #917).
  const arriba = (resto: ReactNode, conPestanas = false) => (
    <View style={[styles.contenido, conPestanas && styles.sinBorde]}>
      {encabezado(datos ? datos.total > 0 : undefined)}
      {resto}
    </View>
  );
  const abajo = (contenido: ReactNode) => <View style={styles.cuerpo}>{contenido}</View>;
  const cierre = (contenido: ReactNode) => (
    <View style={[styles.pieDeTarjeta, { backgroundColor: theme.card }]}>{contenido}</View>
  );

  if (cargando)
    return (
      <ListaDelPanel
        cabecera={arriba(null)}
        items={[]}
        pie={abajo(
          <>
            <EsqueletoLista forma="grafica" />
            <EsqueletoLista forma="fila" filas={4} />
          </>,
        )}
      />
    );
  if (!datos) {
    return (
      <ListaDelPanel
        cabecera={arriba(null)}
        items={[]}
        pie={abajo(<EstadoDeError error={error} alReintentar={recargar} />)}
      />
    );
  }

  const fechaUltima = datos.total > 0 ? (deSemana(lunesPorDefecto)?.[0]?.created_at ?? null) : null;
  // Tocar una barra siempre lleva a las auditorías de esa semana.
  const elegir = (lunes: string) => {
    setEleccion({ clave, lunes });
    setVista("semana");
  };
  const ultimoLunes = datos.semanas[datos.semanas.length - 1]?.lunes;

  // ¿Qué? Lo de abajo cuando se ve el historial completo: el esqueleto, el error, el vacío o el pie de la lista (cargando más,
  //       reintentar y el contador del final).
  // Con gráfica hay pestañas y el historial va dentro de su tarjeta; con pocos datos va suelto.
  const enTarjeta = !pocosDatos;
  const caja = enTarjeta ? cierre : abajo;
  const pieHistorial = historial.cargandoInicial
    ? caja(<EsqueletoLista forma="fila" filas={8} />)
    : historial.items.length === 0 && historial.errorInicial
      ? caja(
          <EstadoDeError
            error={historial.errorInicial}
            alReintentar={() => historial.recargar()}
          />,
        )
      : historial.items.length === 0
        ? caja(
            <EstadoVacio
              titulo={t("desempeno.semana.sinAuditorias")}
              mensaje={t("desempeno.semana.vaciaHistorial")}
            />,
          )
        : caja(
            <PieDeLista
              alReintentar={() => void historial.cargarMas()}
              cargandoMas={historial.cargandoMas}
              errorMas={historial.errorMas}
              hayMas={historial.hayMas}
              mostrando={t("lista.mostrando", {
                cargados: historial.items.length,
                total: historial.total,
              })}
            />,
          );
  const conHistorial = {
    items: historial.items,
    pie: pieHistorial,
    enTarjeta,
    alLlegarAlFinal: () => void historial.cargarMas(),
    alRefrescar: () => historial.recargar(true),
    refrescando: historial.refrescando,
    falloAlActualizar: historial.items.length > 0 && !!historial.errorInicial,
  };

  if (pocosDatos) {
    const aviso = (
      <>
        <ResumenDesempeno desempeno={datos} fechaUltima={fechaUltima} />
        <EstadoVacio
          titulo={t("desempeno.sinGrafica")}
          mensaje={t("desempeno.pocosDatos", { minimo: MINIMO_AUDITORIAS_GRAFICA, semanas })}
        />
      </>
    );
    if (cargarHistorial) return <ListaDelPanel cabecera={arriba(aviso)} {...conHistorial} />;
    const cargadas = necesarias.map(deSemana);
    const listaDelPeriodo = cargadas.some((l) => l === null)
      ? null
      : cargadas.some((l) => l === undefined)
        ? undefined
        : cargadas.flatMap((l) => l ?? []).sort((a, b) => b.created_at.localeCompare(a.created_at));
    return (
      <ListaDelPanel
        cabecera={arriba(aviso)}
        items={[]}
        pie={abajo(
          <ListaAuditoriasSemana
            titulo={t("desempeno.semana.tituloPeriodo")}
            auditorias={listaDelPeriodo}
            mensajeVacio={t("desempeno.semana.vaciaPeriodo")}
          />,
        )}
      />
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
      <ResumenDesempeno desempeno={datos} fechaUltima={fechaUltima} />

      <Tarjeta>
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
          {t("desempeno.grafica.titulo")}
        </Text>
        <Text style={[styles.ayuda, { color: theme.textMuted }]}>
          {t("desempeno.grafica.ayuda")}
        </Text>
        <GraficaDesempenoSemanal
          semanas={datos.semanas}
          seleccionada={seleccionada}
          alSeleccionar={elegir}
        />
      </Tarjeta>

      <View style={[styles.cabezaDeTarjeta, { backgroundColor: theme.card }]}>
        <Pestanas
          pestanas={[
            { id: "semana" as const, texto: t("desempeno.pestanas.semana") },
            ...(cargarHistorial
              ? [{ id: "todas" as const, texto: t("desempeno.pestanas.todas") }]
              : []),
            { id: "temas" as const, texto: t("desempeno.pestanas.temas") },
          ]}
          activa={vista}
          alElegir={elegirVista}
        />
      </View>
    </>
  );

  if (vista === "todas" && cargarHistorial) {
    return <ListaDelPanel cabecera={arriba(superior, true)} {...conHistorial} />;
  }

  return (
    <ListaDelPanel
      cabecera={arriba(superior, true)}
      items={[]}
      pie={cierre(
        vista === "semana" ? (
          <ListaAuditoriasSemana
            titulo={tituloSemana}
            auditorias={deSemana(seleccionada)}
            mensajeVacio={t("desempeno.semana.vacia")}
          />
        ) : (
          <RankingTemas temas={datos.temas} />
        ),
      )}
    />
  );
}

const styles = StyleSheet.create({
  todo: { flex: 1 },
  arriba: {
    position: "absolute",
    bottom: 16,
    right: 16,
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
  },
  contenido: { padding: 16, gap: 20 },
  cuerpo: { paddingHorizontal: 16, paddingBottom: 16 },
  filaHistorial: { marginHorizontal: 16, paddingHorizontal: 16 },
  primeraDeSemana: { borderTopLeftRadius: 16, borderTopRightRadius: 16, marginTop: 8 },
  ultimaDeSemana: { borderBottomLeftRadius: 16, borderBottomRightRadius: 16 },
  semana: { fontWeight: "700", paddingVertical: 8 },
  linea: { borderTopWidth: Medidas.lineaFina },
  sinBorde: { paddingBottom: 0 },
  cabezaDeTarjeta: { borderTopLeftRadius: 16, borderTopRightRadius: 16, overflow: "hidden" },
  pieDeTarjeta: {
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 16,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  titulo: { fontSize: 18, fontWeight: "700" },
  ayuda: { fontSize: 12 },
});
