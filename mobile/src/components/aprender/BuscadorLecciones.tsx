// ¿Qué? El buscador de lecciones con el botón «?» de «¿Cómo funciona?» adentro.
// ¿Para qué? Encontrar qué hacer con un residuo sin recorrer las categorías.
// ¿Impacto? Busca en las lecciones ya cargadas; si no hay resultados, guarda el término para el administrador.
import { useRouter } from "expo-router";
import { ChevronRight, CircleQuestionMark, Search } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useTranslation } from "react-i18next";

import { registrarBusqueda, type ContenidoEducativo } from "@/aprender/api";
import { BUSQUEDA_MINIMA, buscarLecciones } from "@/aprender/buscar";
import { Boton } from "@/components/Boton";
import { HojaInferior } from "@/components/HojaInferior";
import { GrupoDeTarjeta, Tarjeta } from "@/components/Tarjeta";
import { Espacios, Medidas, Radios } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

const ESPERA_REPORTE_MS = 1500;
const PASOS = ["step1", "step2", "step3"] as const;

export function BuscadorLecciones({ contenido }: { contenido: ContenidoEducativo[] }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const [busqueda, setBusqueda] = useState("");
  const [ayuda, setAyuda] = useState(false);
  const reportadas = useRef(new Set<string>());

  const buscando = busqueda.trim().length >= BUSQUEDA_MINIMA;
  const resultados = buscando ? buscarLecciones(contenido, busqueda) : [];
  const sinResultado =
    buscando && contenido.length > 0 && resultados.length === 0 ? busqueda.trim() : "";

  useEffect(() => {
    if (!sinResultado || reportadas.current.has(sinResultado.toLowerCase())) return;
    const espera = setTimeout(() => {
      reportadas.current.add(sinResultado.toLowerCase());
      registrarBusqueda(sinResultado).catch(() => undefined);
    }, ESPERA_REPORTE_MS);
    return () => clearTimeout(espera);
  }, [sinResultado]);

  return (
    <View style={styles.todo}>
      <View style={[styles.campo, { backgroundColor: theme.card }]}>
        <Search color={theme.textMuted} size={20} />
        <TextInput
          accessibilityLabel={t("catalogoEducativo.search.label")}
          maxLength={60}
          onChangeText={setBusqueda}
          placeholder={t("catalogoEducativo.search.placeholder")}
          placeholderTextColor={theme.textMuted}
          returnKeyType="search"
          style={[styles.texto, { color: theme.text }]}
          value={busqueda}
        />
        <Pressable
          accessibilityLabel={t("catalogoEducativo.help.title")}
          accessibilityRole="button"
          onPress={() => setAyuda(true)}
          style={styles.ayuda}
        >
          <CircleQuestionMark color={theme.accent} size={22} />
        </Pressable>
      </View>

      {buscando &&
        (resultados.length === 0 ? (
          <Tarjeta>
            <Text accessibilityLiveRegion="polite" style={{ color: theme.textMuted }}>
              {t("catalogoEducativo.search.empty", { busqueda: busqueda.trim() })}
            </Text>
          </Tarjeta>
        ) : (
          <GrupoDeTarjeta>
            {resultados.slice(0, 6).map((m) => (
              <Tarjeta
                alPresionar={() =>
                  router.push({
                    pathname: "/residente/leccion",
                    params: { id: m.id_contenido },
                  })
                }
                estilo={styles.resultado}
                key={m.id_contenido}
              >
                <View style={styles.centro}>
                  <Text style={[styles.titulo, { color: theme.text }]}>{m.titulo_tema}</Text>
                  <Text style={{ color: theme.textMuted }}>{m.modulo_categoria}</Text>
                </View>
                <ChevronRight color={theme.accent} size={20} />
              </Tarjeta>
            ))}
          </GrupoDeTarjeta>
        ))}

      <HojaInferior alCerrar={() => setAyuda(false)} visible={ayuda}>
        <View style={styles.hoja}>
          <Text accessibilityRole="header" style={[styles.tituloHoja, { color: theme.text }]}>
            {t("catalogoEducativo.help.title")}
          </Text>
          {PASOS.map((paso, i) => (
            <View key={paso} style={styles.paso}>
              <View style={[styles.numero, { backgroundColor: theme.accent }]}>
                <Text style={[styles.titulo, { color: theme.onAccent }]}>{i + 1}</Text>
              </View>
              <Text style={[styles.centro, { color: theme.text }]}>
                {t(`catalogoEducativo.help.${paso}`)}
              </Text>
            </View>
          ))}
          <Boton alPresionar={() => setAyuda(false)} etiqueta={t("catalogoEducativo.help.close")} />
        </View>
      </HojaInferior>
    </View>
  );
}

const styles = StyleSheet.create({
  todo: { gap: Espacios.s },
  campo: {
    minHeight: Medidas.alturaTactil,
    borderRadius: Radios.pildora,
    flexDirection: "row",
    alignItems: "center",
    gap: Espacios.s,
    paddingLeft: Espacios.l,
    paddingRight: Espacios.xs,
  },
  texto: { flex: 1, fontSize: 16 },
  ayuda: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  resultado: { flexDirection: "row", alignItems: "center" },
  centro: { flex: 1 },
  titulo: { fontWeight: "700" },
  hoja: { padding: Espacios.xl, gap: Espacios.m },
  tituloHoja: { fontSize: 18, fontWeight: "700" },
  paso: { flexDirection: "row", alignItems: "center", gap: Espacios.m },
  numero: {
    width: 28,
    height: 28,
    borderRadius: Radios.pildora,
    alignItems: "center",
    justifyContent: "center",
  },
});
