import { SymbolView } from "expo-symbols";
import { useRef, useState, type ReactElement, type ReactNode } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ListRenderItem,
} from "react-native";
import { useTranslation } from "react-i18next";

import { EsqueletoLista, EstadoDeError, EstadoVacio } from "@/components/EstadosComunes";
import { useTheme } from "@/hooks/use-theme";
import { usePaginado, type Bloque } from "@/hooks/use-paginado";

// ¿Qué? Lista con scroll infinito: pide el primer bloque de 20, y al acercarse al final pide el siguiente.
// ¿Para qué? Es la lista de la app para feeds, historiales y directorios (regla de la sección 5 de
//           docs/gestion-proyecto/prototipo-navegacion-base-movil.md). Resuelve sola los estados:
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
type Props<T> = {
  pedir: (limit: number, offset: number) => Promise<Bloque<T>>;
  clave: string;
  renderItem: ListRenderItem<T>;
  keyExtractor: (item: T) => string;
  vacio: { titulo: string; mensaje: string };
  encabezado?: ReactNode;
  cabecera?: ReactNode;
  directorio?: boolean;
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
        renderItem={renderItem}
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
        scrollEventThrottle={100}
        refreshControl={
          <RefreshControl
            refreshing={lista.refrescando}
            onRefresh={() => lista.recargar(true)}
            tintColor={theme.accent}
          />
        }
        ListFooterComponent={
          <View style={styles.pie}>
            {lista.cargandoMas && <ActivityIndicator color={theme.accent} />}
            {lista.errorMas && (
              <>
                <Text style={{ color: theme.textMuted }}>{t("lista.noSePudoCargarMas")}</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void lista.cargarMas()}
                  style={[styles.reintentar, { borderColor: theme.borderControl }]}
                >
                  <Text style={{ color: theme.text }}>{t("estados.reintentar")}</Text>
                </Pressable>
              </>
            )}
            {!lista.hayMas && !lista.cargandoMas && !lista.errorMas && (
              <Text style={{ color: theme.textMuted }}>{mostrando}</Text>
            )}
          </View>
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
      <View style={styles.todo}>{contenido()}</View>
      {lejos && (
        <Pressable
          accessibilityLabel={t("lista.volverArriba")}
          accessibilityRole="button"
          onPress={() => referencia.current?.scrollToOffset({ offset: 0, animated: true })}
          style={[styles.arriba, { backgroundColor: theme.accent }]}
        >
          <SymbolView
            name={{ ios: "arrow.up", android: "arrow_upward" }}
            size={24}
            tintColor={theme.onAccent}
          />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  todo: { flex: 1 },
  contador: { paddingHorizontal: 16, paddingVertical: 8, fontSize: 13 },
  pie: { alignItems: "center", gap: 8, padding: 16 },
  reintentar: {
    minHeight: 44,
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 16,
  },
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
