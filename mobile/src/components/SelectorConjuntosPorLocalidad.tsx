import { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput } from "react-native";
import { useTranslation } from "react-i18next";
import { Check, ChevronLeft, ChevronRight } from "lucide-react-native";

import { api } from "@/api/cliente";
import { Boton } from "@/components/Boton";
import type { ConjuntoBuscado } from "@/components/BuscadorDeConjuntos";
import { HojaInferior } from "@/components/HojaInferior";
import { useLocalidadesConFallo, type Localidad } from "@/hooks/use-localidades";
import { useTheme } from "@/hooks/use-theme";

const ESPERA_BUSQUEDA_MS = 350;
// Los mismos topes del backend: resultados por consulta y conjuntos por novedad.
const TOPE_RESULTADOS = 50;
export const MAXIMO_CONJUNTOS = 100;

// Qué muestra la hoja: la pregunta, las localidades o los conjuntos de una localidad.
type Pagina = "destino" | "localidades" | Localidad;

type Props = {
  todos: boolean;
  elegidos: ConjuntoBuscado[];
  alElegirTodos: () => void;
  alAceptar: (conjuntos: ConjuntoBuscado[]) => void;
  // `entroAElegir`: se cerró sin «Listo» después de tocar «Elegir conjuntos».
  alCerrar: (entroAElegir: boolean) => void;
};

// ¿Qué? La hoja del campo «Conjuntos» de una novedad (issue #905). Es UNA sola hoja que va cambiando: primero pregunta «Todos los
//       conjuntos» o «Elegir conjuntos»; luego las localidades de Bogotá; y al tocar una, sus conjuntos con casillas y un buscador.
// ¿Para qué? Una novedad puede ir a conjuntos de varias localidades (uno en Bosa y diez en Suba). Así se navega sin abrir una hoja
//           encima de otra y cada pantalla muestra una sola cosa. Lo marcado se conserva al cambiar de localidad.
// ¿Impacto? El botón atrás de Android vuelve a la pantalla anterior de la hoja; en la primera la cierra. Cerrar sin «Listo» descarta lo
//           marcado. El servidor entrega hasta 50 conjuntos por consulta: si llegan 50, pide escribir el nombre. Con 100 marcados (tope
//           del backend) no deja marcar más.
export function SelectorConjuntosPorLocalidad({ visible, ...props }: Props & { visible: boolean }) {
  // El contenido se monta en cada apertura (`vez`): empieza en la primera pantalla y con lo ya elegido.
  const [vez, setVez] = useState(0);
  const [abierta, setAbierta] = useState(visible);
  if (visible !== abierta) {
    setAbierta(visible);
    if (visible) setVez(vez + 1);
  }
  return <Hoja key={vez} visible={visible} {...props} />;
}

function Hoja({
  visible,
  todos,
  elegidos,
  alElegirTodos,
  alAceptar,
  alCerrar,
}: Props & { visible: boolean }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const k = "novedades.admin";
  const [pagina, setPagina] = useState<Pagina>("destino");
  const [entroAElegir, setEntroAElegir] = useState(false);
  const [marcados, setMarcados] = useState(elegidos);
  const { localidades, fallo, reintentar } = useLocalidadesConFallo();

  const cerrar = () => alCerrar(entroAElegir);
  const atras = () => {
    if (pagina === "destino") return cerrar();
    setPagina(pagina === "localidades" ? "destino" : "localidades");
  };
  const listo = (
    <Boton
      alPresionar={() => alAceptar(marcados)}
      etiqueta={t(`${k}.selector.listo`, { count: marcados.length, maximo: MAXIMO_CONJUNTOS })}
    />
  );
  const titulo = (texto: string) => (
    <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
      {texto}
    </Text>
  );
  const volver = (texto: string) => (
    <Pressable accessibilityRole="button" onPress={atras} style={styles.volver}>
      <ChevronLeft color={theme.link} size={28} />
      <Text style={[styles.textoVolver, { color: theme.link }]}>{texto}</Text>
    </Pressable>
  );
  const fila = [styles.fila, { borderBottomColor: theme.border }];

  return (
    <HojaInferior
      alCerrar={cerrar}
      alVolver={atras}
      alturaMaxima="85%"
      estiloHoja={[styles.hoja, pagina !== "destino" && styles.alta]}
      visible={visible}
    >
      {pagina === "destino" ? (
        <>
          {titulo(t(`${k}.form.elegirDestino`))}
          <Pressable
            accessibilityRole="radio"
            accessibilityState={{ selected: todos }}
            onPress={alElegirTodos}
            style={fila}
          >
            <Text style={[styles.textoFila, { color: theme.text }]}>
              {t(`${k}.form.destinoTodos`)}
            </Text>
            {todos ? <Check color={theme.accent} size={20} /> : null}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setEntroAElegir(true);
              setPagina("localidades");
            }}
            style={fila}
          >
            <Text style={[styles.textoFila, { color: theme.text }]}>
              {t(`${k}.form.destinoElegir`)}
            </Text>
            <ChevronRight color={theme.textMuted} size={20} />
          </Pressable>
        </>
      ) : pagina === "localidades" ? (
        <>
          {volver(t("common.back"))}
          {titulo(t(`${k}.selector.elegirLocalidad`))}
          {fallo ? (
            <>
              <Text accessibilityRole="alert" style={{ color: theme.error }}>
                {t(`${k}.selector.falloLocalidades`)}
              </Text>
              <Boton alPresionar={reintentar} etiqueta={t("common.retry")} variante="secundario" />
            </>
          ) : null}
          <FlatList
            data={localidades}
            keyExtractor={(l) => String(l.id_localidad)}
            renderItem={({ item }) => {
              const n = marcados.filter((c) => c.nombre_localidad === item.nombre_localidad).length;
              return (
                <Pressable
                  accessibilityLabel={
                    n
                      ? `${item.nombre_localidad}, ${t(`${k}.selector.marcados`, { count: n })}`
                      : item.nombre_localidad
                  }
                  accessibilityRole="button"
                  onPress={() => setPagina(item)}
                  style={fila}
                >
                  <Text style={[styles.textoFila, { color: theme.text }]}>
                    {item.nombre_localidad}
                  </Text>
                  {n ? <Text style={[styles.cuenta, { color: theme.accent }]}>{n}</Text> : null}
                  <ChevronRight color={theme.textMuted} size={20} />
                </Pressable>
              );
            }}
          />
          {listo}
        </>
      ) : (
        <>
          {volver(t(`${k}.selector.localidades`))}
          {titulo(pagina.nombre_localidad)}
          <ConjuntosDeLocalidad
            key={pagina.id_localidad}
            alCambiar={setMarcados}
            localidad={pagina}
            marcados={marcados}
          />
          {listo}
        </>
      )}
    </HojaInferior>
  );
}

function ConjuntosDeLocalidad({
  localidad,
  marcados,
  alCambiar,
}: {
  localidad: Localidad;
  marcados: ConjuntoBuscado[];
  alCambiar: (conjuntos: ConjuntoBuscado[]) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const k = "novedades.admin.selector";
  const [escrita, setEscrita] = useState("");
  const [busqueda, setBusqueda] = useState("");
  // `null` mientras no ha llegado ninguna respuesta para la búsqueda actual.
  const [respuesta, setRespuesta] = useState<{
    busqueda: string;
    datos: ConjuntoBuscado[];
    fallo: boolean;
  } | null>(null);

  useEffect(() => {
    const id = setTimeout(() => setBusqueda(escrita.trim()), ESPERA_BUSQUEDA_MS);
    return () => clearTimeout(id);
  }, [escrita]);

  useEffect(() => {
    let vigente = true;
    api
      .get<ConjuntoBuscado[]>("/api/v1/geography/conjuntos/todos", {
        params: {
          limit: TOPE_RESULTADOS,
          id_localidad: localidad.id_localidad,
          ...(busqueda ? { search: busqueda } : {}),
        },
      })
      .then(({ data }) => {
        if (vigente) setRespuesta({ busqueda, datos: data, fallo: false });
      })
      .catch(() => {
        if (vigente) setRespuesta({ busqueda, datos: [], fallo: true });
      });
    return () => {
      vigente = false;
    };
  }, [busqueda, localidad.id_localidad]);

  const actual = respuesta?.busqueda === busqueda ? respuesta : null;
  const lleno = marcados.length >= MAXIMO_CONJUNTOS;
  const buscar = t(`${k}.buscarEn`, { localidad: localidad.nombre_localidad });

  return (
    <>
      <TextInput
        accessibilityLabel={buscar}
        autoCorrect={false}
        onChangeText={setEscrita}
        placeholder={buscar}
        placeholderTextColor={theme.textMuted}
        value={escrita}
        style={[
          styles.buscador,
          { backgroundColor: theme.field, borderColor: theme.borderControl, color: theme.text },
        ]}
      />
      {actual ? null : <ActivityIndicator color={theme.accent} />}
      <FlatList
        data={actual?.datos ?? []}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(c) => c.id_conjunto_residencial}
        ListEmptyComponent={
          actual ? (
            <Text style={[styles.nota, { color: theme.textMuted }]}>
              {t(actual.fallo ? "buscadorConjuntos.error" : "buscadorConjuntos.sinResultados")}
            </Text>
          ) : undefined
        }
        ListFooterComponent={
          actual?.datos.length === TOPE_RESULTADOS ? (
            <Text style={[styles.nota, { color: theme.textMuted }]}>{t(`${k}.hayMas`)}</Text>
          ) : undefined
        }
        renderItem={({ item }) => {
          const marcado = marcados.some(
            (c) => c.id_conjunto_residencial === item.id_conjunto_residencial,
          );
          const apagado = lleno && !marcado;
          return (
            <Pressable
              accessibilityLabel={item.nombre_conjunto}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: marcado, disabled: apagado }}
              disabled={apagado}
              onPress={() =>
                alCambiar(
                  marcado
                    ? marcados.filter(
                        (c) => c.id_conjunto_residencial !== item.id_conjunto_residencial,
                      )
                    : [...marcados, item],
                )
              }
              style={[styles.fila, { borderBottomColor: theme.border, opacity: apagado ? 0.5 : 1 }]}
            >
              <Text accessible={false} style={{ color: theme.link, fontSize: 20 }}>
                {marcado ? "☑" : "☐"}
              </Text>
              <Text style={[styles.textoFila, { color: theme.text }]}>{item.nombre_conjunto}</Text>
            </Pressable>
          );
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  hoja: { paddingHorizontal: 16, paddingBottom: 16, gap: 8 },
  // Altura fija al navegar: la hoja no salta de tamaño entre localidades y conjuntos.
  alta: { height: "85%" },
  titulo: { fontSize: 18, fontWeight: "700" },
  volver: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    minHeight: 48,
    paddingRight: 16,
  },
  textoVolver: { fontSize: 16, fontWeight: "700" },
  buscador: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, minHeight: 48 },
  nota: { paddingVertical: 12, textAlign: "center" },
  fila: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 52,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  textoFila: { flex: 1, fontSize: 16 },
  cuenta: { fontSize: 16, fontWeight: "700" },
});
