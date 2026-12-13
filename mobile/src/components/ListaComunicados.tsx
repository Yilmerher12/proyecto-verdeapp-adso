import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import {
  MINIMO_PARA_ORGANIZAR,
  ORDEN_TIPOS,
  organizarComunicados,
  type TipoComunicado,
} from "@/comunicados/organizar";
import { EsqueletoLista, EstadoDeError, EstadoVacio } from "@/components/EstadosComunes";
import { TarjetaComunicado } from "@/components/TarjetaComunicado";
import { useComunicados } from "@/hooks/use-comunicados";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La pestaña «Comunicados» de Avisos: los comunicados activos de la persona, con los urgentes fijados arriba, el filtro por
//       tipo y las secciones «Esta semana» y «Anteriores».
// ¿Para qué? Es `ComunicadosFeedPage` de la web, de solo lectura, para el Residente y el Reciclador.
// ¿Impacto? El filtro y las secciones aparecen solo con 4 o más comunicados (`MINIMO_PARA_ORGANIZAR`) y el filtro ofrece solo
//           los tipos que existen. Sin comunicados dice «No hay comunicados activos por ahora.». Los pide todos de una vez:
//           el backend no los pagina. Deslizar no recarga: se vuelve a pedir al volver a entrar a la pantalla.
export function ListaComunicados() {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const { cargando, comunicados, error, recargar } = useComunicados();
  const [tipo, setTipo] = useState<TipoComunicado | null>(null);

  if (cargando) return <EsqueletoLista filas={3} />;
  if (error) return <EstadoDeError error={error} alReintentar={recargar} />;
  if (comunicados.length === 0) {
    return (
      <EstadoVacio
        titulo={t("comunicados.feed.vacioTitulo")}
        mensaje={t("comunicados.feed.empty")}
      />
    );
  }

  const organizar = comunicados.length >= MINIMO_PARA_ORGANIZAR;
  const { fijados, estaSemana, anteriores } = organizarComunicados(
    comunicados,
    organizar ? tipo : null,
  );
  const presentes = ORDEN_TIPOS.filter((tp) => comunicados.some((c) => c.tipo === tp));
  const abrir = (id: string) => router.push({ pathname: "/comunicado", params: { id } });
  const tarjeta = (c: (typeof comunicados)[number], fijado: boolean) => (
    <TarjetaComunicado
      key={c.id_comunicado}
      comunicado={c}
      fijado={fijado}
      alAbrir={() => abrir(c.id_comunicado)}
    />
  );

  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      {organizar ? (
        <View
          accessibilityLabel={t("comunicados.feed.filtroLabel")}
          accessibilityRole="radiogroup"
          style={styles.filtro}
        >
          {[null, ...presentes].map((tp) => {
            const activo = tipo === tp;
            return (
              <Pressable
                key={tp ?? "todos"}
                accessibilityRole="radio"
                accessibilityState={{ selected: activo }}
                onPress={() => setTipo(tp)}
                style={[
                  styles.pastilla,
                  {
                    backgroundColor: activo ? theme.accent : theme.card,
                    borderColor: activo ? theme.accent : theme.borderControl,
                  },
                ]}
              >
                <Text style={{ color: activo ? theme.onAccent : theme.text, fontWeight: "600" }}>
                  {tp ? t(`comunicados.tipos.${tp}`) : t("comunicados.feed.filtroTodos")}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {fijados.map((c) => tarjeta(c, true))}

      {organizar ? (
        <>
          {estaSemana.length > 0 ? (
            <View style={styles.seccion}>
              <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
                {t("comunicados.feed.estaSemana")}
              </Text>
              {estaSemana.map((c) => tarjeta(c, false))}
            </View>
          ) : null}
          {anteriores.length > 0 ? (
            <View style={styles.seccion}>
              <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
                {t("comunicados.feed.anteriores")}
              </Text>
              {anteriores.map((c) => tarjeta(c, false))}
            </View>
          ) : null}
        </>
      ) : (
        estaSemana.concat(anteriores).map((c) => tarjeta(c, false))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 16, gap: 12 },
  filtro: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pastilla: {
    minHeight: 44,
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
  },
  seccion: { gap: 12 },
  titulo: { fontSize: 18, fontWeight: "700" },
});
