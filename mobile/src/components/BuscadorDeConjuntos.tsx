import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useTranslation } from "react-i18next";

import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import { useTheme } from "@/hooks/use-theme";

export type ConjuntoBuscado = components["schemas"]["ConjuntoVerificadoResponse"];

// ¿Qué? Cuánto se espera después de la última letra antes de buscar, y cuántos conjuntos trae cada búsqueda (el mismo tope de la web).
const ESPERA_BUSQUEDA_MS = 350;
const TOPE_RESULTADOS = 20;
const RUTA_TODOS = "/api/v1/geography/conjuntos/todos";

// ¿Qué? Hoja que sube desde abajo para buscar conjuntos por nombre en el servidor, de a 20, y elegir uno o varios.
// ¿Para qué? Bogotá tiene miles de conjuntos: `SelectorConjunto` filtra en el teléfono una lista corta que ya recibió y aquí no sirve. Es
//           el `ConjuntoCombobox` de la web. Elegir primero la localidad acota la búsqueda y evita nombres repetidos. Lo usan el filtro de
//           «Conjunto» de la lista de residentes (uno) y, más adelante, invitar administrador y asignar conjunto (varios).
// ¿Impacto? La ruta pública del registro (`/geography/conjuntos/{localidad}`) no devuelve el nombre de la localidad: en ese caso la fila muestra solo el nombre del conjunto.
//           Con `multiple` cada fila es una casilla y «Listo» entrega todo lo marcado; sin `multiple` tocar una fila la entrega y cierra.
//           Lo marcado se conserva aunque cambie la búsqueda. Si la búsqueda falla, se dice y se puede escribir de nuevo.
export function BuscadorDeConjuntos({
  visible,
  alCerrar,
  alAceptar,
  localidadId,
  multiple = false,
  elegidos = [],
  titulo,
  ruta = RUTA_TODOS,
}: {
  visible: boolean;
  alCerrar: () => void;
  alAceptar: (conjuntos: ConjuntoBuscado[]) => void;
  localidadId?: number | null;
  multiple?: boolean;
  elegidos?: ConjuntoBuscado[];
  titulo?: string;
  // ¿Qué? Qué conjuntos se buscan: por defecto todos los verificados; «Asignar conjunto» busca solo los que no tienen administrador.
  ruta?: string;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [escrita, setEscrita] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [resultados, setResultados] = useState<ConjuntoBuscado[]>([]);
  const [marcados, setMarcados] = useState<ConjuntoBuscado[]>(elegidos);
  const [cargando, setCargando] = useState(true);
  const [fallo, setFallo] = useState(false);

  // ¿Qué? Espera a que se deje de escribir antes de pedir la búsqueda.
  useEffect(() => {
    const id = setTimeout(() => setBusqueda(escrita.trim()), ESPERA_BUSQUEDA_MS);
    return () => clearTimeout(id);
  }, [escrita]);

  // ¿Qué? Pide los conjuntos que coinciden. Si cambia la búsqueda o la localidad antes de que llegue la respuesta, esa respuesta se
  //       descarta (`vigente`), para que una respuesta lenta no pise a la más nueva.
  useEffect(() => {
    if (!visible) return;
    let vigente = true;
    api
      .get<ConjuntoBuscado[]>(ruta, {
        params: {
          limit: TOPE_RESULTADOS,
          ...(busqueda ? { search: busqueda } : {}),
          ...(localidadId ? { id_localidad: localidadId } : {}),
        },
      })
      .then(({ data }) => {
        if (!vigente) return;
        setResultados(data);
        setFallo(false);
      })
      .catch(() => {
        if (vigente) setFallo(true);
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });
    return () => {
      vigente = false;
    };
  }, [visible, busqueda, localidadId, ruta]);

  function cerrar() {
    setEscrita("");
    setBusqueda("");
    alCerrar();
  }

  function tocar(conjunto: ConjuntoBuscado) {
    if (!multiple) {
      alAceptar([conjunto]);
      cerrar();
      return;
    }
    setMarcados((actual) =>
      actual.some((c) => c.id_conjunto_residencial === conjunto.id_conjunto_residencial)
        ? actual.filter((c) => c.id_conjunto_residencial !== conjunto.id_conjunto_residencial)
        : [...actual, conjunto],
    );
  }

  return (
    <Modal transparent animationType="slide" visible={visible} onRequestClose={cerrar}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.fondo}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("common.close")}
          onPress={cerrar}
          style={StyleSheet.absoluteFill}
        />
        <View style={[styles.hoja, { backgroundColor: theme.panel }]}>
          <View style={[styles.asa, { backgroundColor: theme.border }]} />
          <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
            {titulo ?? t("buscadorConjuntos.titulo")}
          </Text>
          <TextInput
            accessibilityLabel={t("buscadorConjuntos.buscar")}
            autoCorrect={false}
            onChangeText={(texto) => {
              setEscrita(texto);
              setCargando(true);
            }}
            placeholder={t("buscadorConjuntos.buscar")}
            placeholderTextColor={theme.textMuted}
            value={escrita}
            style={[
              styles.buscador,
              { backgroundColor: theme.field, borderColor: theme.borderControl, color: theme.text },
            ]}
          />
          {cargando ? <ActivityIndicator color={theme.accent} /> : null}
          {fallo ? (
            <Text accessibilityRole="alert" style={{ color: theme.error }}>
              {t("buscadorConjuntos.error")}
            </Text>
          ) : null}
          <FlatList
            data={resultados}
            keyboardShouldPersistTaps="handled"
            keyExtractor={(c) => c.id_conjunto_residencial}
            ListEmptyComponent={
              <Text style={[styles.vacio, { color: theme.textMuted }]}>
                {cargando || fallo ? "" : t("buscadorConjuntos.sinResultados")}
              </Text>
            }
            renderItem={({ item }) => {
              const marcado = marcados.some(
                (c) => c.id_conjunto_residencial === item.id_conjunto_residencial,
              );
              return (
                <Pressable
                  accessibilityLabel={
                    item.nombre_localidad
                      ? `${item.nombre_conjunto}, ${item.nombre_localidad}`
                      : item.nombre_conjunto
                  }
                  accessibilityRole={multiple ? "checkbox" : "button"}
                  accessibilityState={multiple ? { checked: marcado } : undefined}
                  onPress={() => tocar(item)}
                  style={[styles.fila, { borderBottomColor: theme.border }]}
                >
                  {multiple ? (
                    <Text accessible={false} style={{ color: theme.link, fontSize: 18 }}>
                      {marcado ? "☑" : "☐"}
                    </Text>
                  ) : null}
                  <View style={styles.textoFila}>
                    <Text style={{ color: theme.text, fontWeight: "600" }}>
                      {item.nombre_conjunto}
                    </Text>
                    {item.nombre_localidad ? (
                      <Text style={{ color: theme.textMuted, fontSize: 12 }}>
                        {item.nombre_localidad}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
              );
            }}
          />
          {multiple ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                alAceptar(marcados);
                cerrar();
              }}
              style={[styles.listo, { backgroundColor: theme.accent }]}
            >
              <Text style={{ color: theme.onAccent, fontWeight: "600" }}>
                {t("buscadorConjuntos.listo", { count: marcados.length })}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.4)" },
  hoja: {
    maxHeight: "80%",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 16,
    gap: 8,
  },
  asa: { alignSelf: "center", width: 40, height: 4, borderRadius: 2 },
  titulo: { fontSize: 18, fontWeight: "700" },
  buscador: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, minHeight: 44 },
  vacio: { textAlign: "center", paddingVertical: 16 },
  fila: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 48,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  textoFila: { flex: 1 },
  listo: {
    minHeight: 48,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
});
