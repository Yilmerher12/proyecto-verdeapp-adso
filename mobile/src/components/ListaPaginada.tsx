import { useRef, useState, type ReactElement, type ReactNode } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ListRenderItem,
} from "react-native";
import Animated, { Keyframe } from "react-native-reanimated";
import { useTranslation } from "react-i18next";

import {
  AvisoDeActualizacion,
  EsqueletoLista,
  EstadoDeError,
  EstadoVacio,
} from "@/components/EstadosComunes";
import { PieDeLista } from "@/components/PieDeLista";
import { Distancias, MAX_TARJETAS_ANIMADAS, Retrasos, Tiempos } from "@/constants/animaciones";
import { Espacios, Medidas, Radios } from "@/constants/theme";
import { useReducirMovimiento } from "@/hooks/use-reducir-movimiento";
import { useTheme } from "@/hooks/use-theme";
import { usePaginado, type Bloque } from "@/hooks/use-paginado";
import { ArrowUp } from "lucide-react-native";

// ¿Qué? Lista con scroll infinito: pide el primer bloque de 20, y al acercarse al final pide el siguiente.
// ¿Para qué? Es la lista de la app para feeds, historiales y directorios (regla de la sección 5 de
//           docs/gestion-proyecto/prototipos/prototipo-navegacion-base-movil.md). Resuelve sola los estados:
//           cargando (silueta), error con «Reintentar», vacío, «cargando más», fallo al cargar más y fin de lista.
// ¿Impacto? `clave` identifica los filtros: al cambiar, la lista se reinicia. `encabezado` (buscador, pastillas de
//           filtro) queda FIJO arriba y se ve en todos los estados, para poder cambiar un filtro aunque no haya
//           resultados. Con `directorio` (listas grandes con buscador) se ve el contador «Mostrando N de T» arriba;
//           sin él, el contador solo sale al terminar la lista. En TODAS las listas, al bajar un buen trecho aparece una flecha
//           redonda «Volver arriba» abajo a la derecha (issue #828). Deslizar hacia abajo
//           desde arriba recarga. Una pantalla de la lista debe ir dentro de <Pantalla>.
//           `cabecera` es otro caso: un bloque largo (resumen, gráfica, pestañas) que va ARRIBA de la lista y se desplaza
//           con ella, porque una lista (FlatList) no puede ir dentro de otra pantalla con scroll. Se ve también cuando
//           la lista está cargando, vacía o con error (entonces todo se desplaza junto en un ScrollView).
// ¿Qué? Envuelve una fila de la lista: las primeras 6 aparecen subiendo 8 px y ganando opacidad, una tras otra (250 ms cada una).
// ¿Para qué? Que la lista no «aparezca de golpe» al abrirse (issue #860). Las filas de más abajo ya salen quietas.
// ¿Impacto? Con «Reducir movimiento» no se anima nada. No cambia el contenido de la fila ni lo que lee el lector de pantalla.
function FilaQueAparece({ indice, children }: { indice: number; children: ReactNode }) {
  const sinMovimiento = useReducirMovimiento();
  if (sinMovimiento || indice >= MAX_TARJETAS_ANIMADAS) return <>{children}</>;
  const aparecer = new Keyframe({
    from: { opacity: 0, transform: [{ translateY: Distancias.tarjeta }] },
    to: { opacity: 1, transform: [{ translateY: 0 }] },
  })
    .duration(Tiempos.tarjeta)
    .delay(indice * Retrasos.tarjeta);
  return (
    <Animated.View entering={aparecer} testID="fila-animada">
      {children}
    </Animated.View>
  );
}

type Props<T> = {
  pedir: (limit: number, offset: number) => Promise<Bloque<T>>;
  clave: string;
  renderItem: ListRenderItem<T>;
  keyExtractor: (item: T) => string;
  vacio: { titulo: string; mensaje: string };
  encabezado?: ReactNode;
  cabecera?: ReactNode;
  directorio?: boolean;
  // ¿Qué? Las filas se ven como una sola tarjeta, separadas por una línea (issue #923).
  agrupada?: boolean;
  // ¿Qué? Como `agrupada`, pero una tarjeta por grupo, con su título dentro (issue #931: una por semana).
  // ¿Impacto? Los elementos de un grupo deben venir seguidos. Al cargar más, el grupo continúa sin repetir el título.
  tituloDeGrupo?: (item: T) => string;
  // ¿Qué? Desde dónde arranca la lista (en píxeles) y qué hacer cada vez que se desplaza.
  // ¿Para qué? Una pantalla que cambia entre una lista y otra cosa (Desempeño: pestañas) la vuelve a armar y la lista volvería
  //           al inicio; con estas dos props la pantalla recuerda dónde estaba la persona y se lo devuelve (issue #828).
  // ¿Impacto? Sin ellas la lista se comporta como siempre. La posición se aplica una sola vez, cuando la lista ya tiene alto.
  desplazamientoInicial?: number;
  alDesplazar?: (y: number) => void;
};

export function ListaPaginada<T>({
  pedir,
  clave,
  renderItem,
  keyExtractor,
  vacio,
  encabezado,
  cabecera,
  directorio = false,
  agrupada = false,
  tituloDeGrupo,
  desplazamientoInicial = 0,
  alDesplazar,
}: Props<T>): ReactElement {
  const theme = useTheme();
  const { t } = useTranslation();
  const lista = usePaginado(pedir, clave);
  const referencia = useRef<FlatList<T>>(null);
  const [lejos, setLejos] = useState(false);
  const restaurada = useRef(false);

  const mostrando = t("lista.mostrando", { cargados: lista.items.length, total: lista.total });

  function sinLista(estado: ReactElement): ReactElement {
    return cabecera === undefined ? (
      estado
    ) : (
      <ScrollView>
        {cabecera}
        {estado}
      </ScrollView>
    );
  }

  function contenido(): ReactElement {
    if (lista.cargandoInicial) return sinLista(<EsqueletoLista />);
    if (lista.items.length === 0 && lista.errorInicial) {
      return sinLista(
        <EstadoDeError error={lista.errorInicial} alReintentar={() => lista.recargar()} />,
      );
    }
    if (lista.items.length === 0) return sinLista(<EstadoVacio {...vacio} />);

    return (
      <FlatList
        ref={referencia}
        testID="lista-paginada"
        data={lista.items}
        ListHeaderComponent={cabecera === undefined ? undefined : <>{cabecera}</>}
        renderItem={(info) => {
          const titulo = tituloDeGrupo?.(info.item);
          const vecino = (i: number) =>
            tituloDeGrupo && lista.items[i] ? tituloDeGrupo(lista.items[i]) : undefined;
          const primera = tituloDeGrupo ? vecino(info.index - 1) !== titulo : info.index === 0;
          const ultima = tituloDeGrupo
            ? vecino(info.index + 1) !== titulo
            : info.index === lista.items.length - 1;
          return (
            <FilaQueAparece indice={info.index}>
              {agrupada || tituloDeGrupo ? (
                <View
                  style={[
                    styles.grupo,
                    { backgroundColor: theme.card },
                    primera
                      ? styles.primera
                      : { borderTopWidth: Medidas.lineaFina, borderTopColor: theme.border },
                    ultima && styles.ultima,
                  ]}
                >
                  {titulo && primera ? (
                    <Text
                      accessibilityRole="header"
                      style={[
                        styles.tituloDeGrupo,
                        { color: theme.text, borderBottomColor: theme.border },
                      ]}
                    >
                      {titulo}
                    </Text>
                  ) : null}
                  {renderItem(info)}
                </View>
              ) : (
                renderItem(info)
              )}
            </FilaQueAparece>
          );
        }}
        keyExtractor={keyExtractor}
        onEndReached={() => void lista.cargarMas()}
        onEndReachedThreshold={0.5}
        onContentSizeChange={() => {
          if (restaurada.current) return;
          restaurada.current = true;
          if (desplazamientoInicial > 0) {
            referencia.current?.scrollToOffset({ offset: desplazamientoInicial, animated: false });
          }
        }}
        onScroll={(evento) => {
          const y = evento.nativeEvent.contentOffset.y;
          setLejos(y > 600);
          alDesplazar?.(y);
        }}
        // ¿Qué? También se lee la posición al terminar el arrastre y el impulso, y se lee más seguido (cada 16 ms).
        // ¿Para qué? Con una lectura cada 100 ms, Android puede no avisar la última posición de un deslizamiento rápido y la flecha
        //           «Volver arriba» quedaba mal: aparecía o faltaba a veces (issue #843).
        onMomentumScrollEnd={(evento) => setLejos(evento.nativeEvent.contentOffset.y > 600)}
        onScrollEndDrag={(evento) => setLejos(evento.nativeEvent.contentOffset.y > 600)}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={lista.refrescando}
            onRefresh={() => lista.recargar(true)}
            tintColor={theme.accent}
          />
        }
        ListFooterComponent={
          <PieDeLista
            alReintentar={() => void lista.cargarMas()}
            cargandoMas={lista.cargandoMas}
            errorMas={lista.errorMas}
            hayMas={lista.hayMas}
            mostrando={mostrando}
          />
        }
      />
    );
  }

  return (
    <View style={styles.todo}>
      {encabezado}
      {directorio && lista.items.length > 0 && (
        <Text style={[styles.contador, { color: theme.textMuted }]}>{mostrando}</Text>
      )}
      {lista.items.length > 0 && lista.errorInicial && !lista.cargandoInicial ? (
        <AvisoDeActualizacion />
      ) : null}
      <View style={styles.todo}>{contenido()}</View>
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

const styles = StyleSheet.create({
  todo: { flex: 1 },
  grupo: { marginHorizontal: Espacios.l },
  primera: {
    marginTop: Espacios.m,
    borderTopLeftRadius: Radios.tarjeta,
    borderTopRightRadius: Radios.tarjeta,
  },
  ultima: { borderBottomLeftRadius: Radios.tarjeta, borderBottomRightRadius: Radios.tarjeta },
  tituloDeGrupo: {
    fontSize: 15,
    fontWeight: "700",
    paddingHorizontal: Espacios.m,
    paddingVertical: Espacios.m,
    borderBottomWidth: Medidas.lineaFina,
  },
  contador: { paddingHorizontal: 16, paddingVertical: 8, fontSize: 13 },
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
});
