import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { useTranslation } from "react-i18next";

import type { FiltroUsuarios, PestanaUsuarios } from "@/admin-sistema/reglas";
import { BuscadorDeConjuntos } from "@/components/BuscadorDeConjuntos";
import { SelectorConjunto } from "@/components/SelectorConjunto";
import { useLocalidades } from "@/hooks/use-localidades";
import { useTheme } from "@/hooks/use-theme";

const ESPERA_BUSQUEDA_MS = 350;
const TODAS = "todas";

// ¿Qué? Los filtros de la lista de usuarios del Administrador del Sistema: buscador por nombre o correo, localidad, conjunto (solo en
//       Residentes) y el interruptor «Solo inactivos» con su número.
// ¿Para qué? Son los filtros de `AdminDashboard.tsx` de la web. Con miles de usuarios, el buscador y los filtros son la forma de llegar a uno.
// ¿Impacto? Cada cambio entrega el filtro nuevo a la pantalla, que reinicia la lista. El buscador espera 350 ms después de la última letra.
//           Cambiar la localidad borra el conjunto elegido (uno de otra localidad ya no tiene sentido). El conjunto se busca en el servidor
//           con `BuscadorDeConjuntos`, acotado a la localidad si hay una.
export function FiltrosUsuarios({
  pestana,
  filtro,
  inactivos,
  alCambiar,
}: {
  pestana: PestanaUsuarios;
  filtro: FiltroUsuarios;
  inactivos?: number;
  alCambiar: (cambio: Partial<FiltroUsuarios>) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const localidades = useLocalidades();
  const [escrita, setEscrita] = useState(filtro.search);
  const [nombreConjunto, setNombreConjunto] = useState<string | null>(null);
  const [buscandoConjunto, setBuscandoConjunto] = useState(false);

  // ¿Qué? Espera a que se deje de escribir antes de avisar el texto nuevo a la pantalla.
  useEffect(() => {
    const id = setTimeout(() => {
      if (escrita.trim() !== filtro.search) alCambiar({ search: escrita.trim() });
    }, ESPERA_BUSQUEDA_MS);
    return () => clearTimeout(id);
  }, [escrita, filtro.search, alCambiar]);

  // ¿Qué? El filtro de conjunto está apagado mientras no haya una localidad elegida.
  // ¿Para qué? Buscar entre cientos de conjuntos de toda Bogotá es largo; con la localidad elegida se busca solo entre los de esa (issue #845).
  const sinLocalidad = filtro.localidadId === null;
  const textoConjunto = sinLocalidad
    ? t("adminSistema.filtros.elegirLocalidadPrimero")
    : (nombreConjunto ?? t("adminSistema.filtros.todosConjuntos"));
  // ¿Qué? En pantalla el campo apagado dice solo «Conjunto»: la frase completa no cabe en media fila (el lector sí la lee).
  const textoVisible = sinLocalidad ? t("adminSistema.filtros.conjunto") : textoConjunto;
  const textoInactivos = t("adminSistema.filtros.soloInactivos", { count: inactivos ?? 0 });

  const opciones = [
    { id: TODAS, nombre: t("adminSistema.filtros.todasLocalidades") },
    ...localidades.map((l) => ({ id: String(l.id_localidad), nombre: l.nombre_localidad })),
  ];

  return (
    <View style={styles.contenedor}>
      <TextInput
        accessibilityLabel={t("adminSistema.filtros.buscar")}
        autoCapitalize="none"
        autoCorrect={false}
        onChangeText={setEscrita}
        placeholder={t("adminSistema.filtros.buscar")}
        placeholderTextColor={theme.textMuted}
        returnKeyType="search"
        value={escrita}
        style={[
          styles.buscador,
          { backgroundColor: theme.field, borderColor: theme.borderControl, color: theme.text },
        ]}
      />
      <View style={styles.par}>
        <View style={styles.mitad}>
          <SelectorConjunto
            sinBuscador
            conjuntos={opciones}
            activo={filtro.localidadId ? String(filtro.localidadId) : TODAS}
            etiqueta={t("adminSistema.filtros.localidad")}
            onCambiar={(id) => {
              setNombreConjunto(null);
              alCambiar({ localidadId: id === TODAS ? null : Number(id), conjuntoId: null });
            }}
            textos={{
              elegir: t("adminSistema.filtros.elegirLocalidad"),
              buscar: t("adminSistema.filtros.buscarLocalidad"),
              sinResultados: t("adminSistema.filtros.sinLocalidades"),
            }}
          />
        </View>
        {pestana === "residentes" ? (
          <View style={[styles.mitad, styles.fila]}>
            <Pressable
              accessibilityLabel={`${t("adminSistema.filtros.conjunto")}: ${textoConjunto}`}
              accessibilityRole="button"
              accessibilityState={{ disabled: sinLocalidad }}
              disabled={sinLocalidad}
              onPress={() => setBuscandoConjunto(true)}
              style={[
                styles.selector,
                { backgroundColor: theme.field, borderColor: theme.borderControl },
                sinLocalidad && styles.apagado,
              ]}
            >
              <Text numberOfLines={1} style={{ color: theme.text, flex: 1 }}>
                {textoVisible}
              </Text>
              <Text accessible={false} style={{ color: theme.textMuted }}>
                ▾
              </Text>
            </Pressable>
            {filtro.conjuntoId ? (
              <Pressable
                accessibilityLabel={t("adminSistema.filtros.quitarConjunto")}
                accessibilityRole="button"
                onPress={() => {
                  setNombreConjunto(null);
                  alCambiar({ conjuntoId: null });
                }}
                style={[styles.quitar, { borderColor: theme.borderControl }]}
              >
                <Text style={{ color: theme.text }}>✕</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </View>
      <View style={styles.interruptor}>
        <Text style={{ color: theme.text, flex: 1 }}>{textoInactivos}</Text>
        <Switch
          accessibilityLabel={textoInactivos}
          onValueChange={(soloInactivos) => alCambiar({ soloInactivos })}
          trackColor={{ true: theme.accent, false: theme.borderControl }}
          value={filtro.soloInactivos}
        />
      </View>
      <BuscadorDeConjuntos
        alAceptar={([conjunto]) => {
          setNombreConjunto(conjunto.nombre_conjunto);
          alCambiar({ conjuntoId: conjunto.id_conjunto_residencial });
        }}
        alCerrar={() => setBuscandoConjunto(false)}
        localidadId={filtro.localidadId}
        visible={buscandoConjunto}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { gap: 8, paddingHorizontal: 16 },
  buscador: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, minHeight: 44 },
  // ¿Qué? Dos campos lado a lado; si no caben (teléfono angosto o letra grande) se apilan.
  par: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  mitad: { flexGrow: 1, flexBasis: 150 },
  interruptor: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44 },
  fila: { flexDirection: "row", gap: 8 },
  selector: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 48,
  },
  apagado: { opacity: 0.5 },
  quitar: {
    minWidth: 44,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
});
