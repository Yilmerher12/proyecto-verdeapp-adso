import { useState, type ReactNode } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useTranslation } from "react-i18next";

import { useTheme } from "@/hooks/use-theme";

export interface OpcionConjunto {
  id: string;
  nombre: string;
  // ¿Qué? Algo pequeño junto al nombre (un contador de avisos, un punto de «necesita auditoría»).
  // ¿Para qué? La pantalla que usa el selector decide qué mostrar; el selector solo lo coloca.
  marca?: ReactNode;
}

interface SelectorConjuntoProps {
  conjuntos: OpcionConjunto[];
  // ¿Qué? Id del conjunto elegido.
  activo: string;
  onCambiar: (id: string) => void;
  // ¿Qué? Nombre del selector para el lector de pantalla (por ejemplo «Conjunto»).
  etiqueta: string;
  // ¿Qué? Textos de la hoja cuando lo que se elige NO es un conjunto (por ejemplo una localidad en el Directorio).
  // ¿Para qué? El selector sirve para cualquier lista corta de opciones; sin esto la hoja diría siempre «Elige un conjunto».
  textos?: { elegir: string; buscar: string; sinResultados: string };
  // ¿Qué? Apaga el buscador de la hoja aunque haya 6 o más opciones.
  // ¿Para qué? Las localidades de Bogotá son unas 20 y se leen de un vistazo: buscar entre ellas estorba más que ayuda (issue #845).
  //           Los conjuntos, que son cientos, siguen con buscador.
  sinBuscador?: boolean;
}

// ¿Qué? Desde cuántos conjuntos la hoja lleva buscador.
// ¿Para qué? Con pocas opciones buscar estorba; con muchas es lo más rápido. Es el mismo umbral que usa la web.
const MIN_CONJUNTOS_CON_BUSCADOR = 6;

// ¿Qué? Quita tildes y pasa a minúsculas ("Usaquén" → "usaquen").
// ¿Para qué? Quien escribe "usaquen" sin tilde debe encontrar "Altos de Usaquén".
const simplificar = (texto: string) => texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// ¿Qué? Selector para elegir UNO entre «mis conjuntos»: una fila con el conjunto actual que, al tocarla, abre desde abajo
//       una hoja con la lista (y un buscador si hay 6 o más). Con un solo conjunto no dibuja nada.
// ¿Para qué? Issue #775: es la versión móvil del `SelectorConjunto` de la web. En el celular no se usan pestañas (no caben
//           los nombres y el dedo falla en objetivos pequeños): siempre es una hoja desde abajo, el patrón nativo de elegir.
// ¿Impacto? Usa el `Modal` que ya trae React Native (ninguna dependencia nueva). Los colores salen de useTheme(). Filtra en el
//           teléfono la lista que recibe; no pide nada al servidor. Todavía ninguna pantalla lo usa: las de Residente, Reciclador
//           y Administrador de Conjunto lo pondrán cuando se construyan.
export function SelectorConjunto({
  conjuntos,
  activo,
  onCambiar,
  etiqueta,
  textos,
  sinBuscador = false,
}: SelectorConjuntoProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [abierto, setAbierto] = useState(false);
  const [consulta, setConsulta] = useState("");

  if (conjuntos.length <= 1) return null;

  const elegido = conjuntos.find((c) => c.id === activo) ?? conjuntos[0];
  const conBuscador = !sinBuscador && conjuntos.length >= MIN_CONJUNTOS_CON_BUSCADOR;
  const buscado = simplificar(consulta.trim());
  const visibles = buscado
    ? conjuntos.filter((c) => simplificar(c.nombre).includes(buscado))
    : conjuntos;

  // ¿Qué? Cierra la hoja y borra lo escrito en el buscador.
  // ¿Para qué? Que la próxima vez que se abra no quede un filtro viejo.
  function cerrar() {
    setAbierto(false);
    setConsulta("");
  }

  function elegir(id: string) {
    onCambiar(id);
    cerrar();
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${etiqueta}: ${elegido.nombre}`}
        onPress={() => setAbierto(true)}
        style={[styles.fila, { backgroundColor: theme.field, borderColor: theme.borderControl }]}
      >
        <Text numberOfLines={1} style={[styles.nombreFila, { color: theme.text }]}>
          {elegido.nombre}
        </Text>
        <Text accessible={false} style={{ color: theme.textMuted }}>
          ▾
        </Text>
      </Pressable>

      <Modal transparent animationType="slide" visible={abierto} onRequestClose={cerrar}>
        <KeyboardAvoidingView behavior="padding" style={styles.fondo}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("common.close")}
            onPress={cerrar}
            style={StyleSheet.absoluteFill}
          />
          <View style={[styles.hoja, { backgroundColor: theme.panel }]}>
            <View style={[styles.asa, { backgroundColor: theme.border }]} />
            <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
              {textos?.elegir ?? t("selectorConjunto.elegir")}
            </Text>

            {conBuscador && (
              <TextInput
                accessibilityLabel={textos?.buscar ?? t("selectorConjunto.buscar")}
                placeholder={textos?.buscar ?? t("selectorConjunto.buscar")}
                placeholderTextColor={theme.textMuted}
                value={consulta}
                onChangeText={setConsulta}
                autoCorrect={false}
                style={[
                  styles.buscador,
                  {
                    backgroundColor: theme.field,
                    borderColor: theme.borderControl,
                    color: theme.text,
                  },
                ]}
              />
            )}

            {visibles.length === 0 ? (
              <Text style={[styles.vacio, { color: theme.textMuted }]}>
                {textos?.sinResultados ?? t("selectorConjunto.sinResultados")}
              </Text>
            ) : (
              <FlatList
                data={visibles}
                keyExtractor={(c) => c.id}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => {
                  const seleccionado = item.id === elegido.id;
                  return (
                    <Pressable
                      accessibilityRole="radio"
                      accessibilityState={{ selected: seleccionado }}
                      accessibilityLabel={item.nombre}
                      onPress={() => elegir(item.id)}
                      style={[styles.opcion, { borderColor: theme.border }]}
                    >
                      <Text
                        style={[
                          styles.nombreOpcion,
                          { color: theme.text, fontWeight: seleccionado ? "700" : "400" },
                        ]}
                      >
                        {item.nombre}
                      </Text>
                      {item.marca}
                      {seleccionado && (
                        <Text accessible={false} style={{ color: theme.accent }}>
                          ✓
                        </Text>
                      )}
                    </Pressable>
                  );
                }}
              />
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  fila: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    minHeight: 48,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 12,
  },
  nombreFila: { flex: 1, fontSize: 16, fontWeight: "600" },
  fondo: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.5)" },
  hoja: {
    maxHeight: "75%",
    paddingHorizontal: 16,
    paddingBottom: 32,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  asa: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, marginVertical: 10 },
  titulo: { fontSize: 18, fontWeight: "700", marginBottom: 12 },
  buscador: {
    minHeight: 48,
    paddingHorizontal: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderRadius: 12,
    fontSize: 16,
  },
  vacio: { paddingVertical: 16, fontSize: 14 },
  opcion: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 52,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  nombreOpcion: { flex: 1, fontSize: 16 },
});
