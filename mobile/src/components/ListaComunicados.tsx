import { useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";

import {
  MINIMO_PARA_FILTRAR,
  ORDEN_TIPOS,
  ordenarComunicados,
  type TipoComunicado,
} from "@/comunicados/organizar";
import { EsqueletoLista, EstadoDeError, EstadoVacio } from "@/components/EstadosComunes";
import { SelectorConjunto } from "@/components/SelectorConjunto";
import { TarjetaComunicado } from "@/components/TarjetaComunicado";
import { useSesion } from "@/auth/SesionProvider";
import { useComunicados } from "@/hooks/use-comunicados";

// ¿Qué? La pestaña «Comunicados» de Avisos: el filtro por tipo y una sola lista de tarjetas, con los urgentes primero
//       (issue #907).
// ¿Para qué? Es de solo lectura, para el Residente y el Reciclador.
// ¿Impacto? El filtro aparece solo con 4 o más comunicados (`MINIMO_PARA_FILTRAR`) y ofrece solo los tipos que existen.
//           No lleva encabezados: cada tarjeta ya dice su tipo. Los pide todos de una vez: el backend no los pagina.
export function ListaComunicados() {
  const { t } = useTranslation();
  const router = useRouter();
  const { perfil } = useSesion();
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

  const filtrar = comunicados.length >= MINIMO_PARA_FILTRAR;
  const visibles = ordenarComunicados(comunicados, filtrar ? tipo : null);
  const presentes = ORDEN_TIPOS.filter((tp) => comunicados.some((c) => c.tipo === tp));
  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      {filtrar ? (
        <SelectorConjunto
          etiqueta={t("comunicados.feed.tipo")}
          textos={{
            elegir: t("comunicados.admin.elegirTipo"),
            buscar: t("selectorConjunto.buscar"),
            sinResultados: t("selectorConjunto.sinResultados"),
          }}
          sinBuscador
          conjuntos={[
            { id: "TODOS", nombre: t("comunicados.feed.filtroTodos") },
            ...presentes.map((tp) => ({ id: tp, nombre: t(`comunicados.tipos.${tp}`) })),
          ]}
          activo={tipo ?? "TODOS"}
          onCambiar={(id) => setTipo(id === "TODOS" ? null : (id as TipoComunicado))}
        />
      ) : null}

      {visibles.map((c) => (
        <TarjetaComunicado
          key={c.id_comunicado}
          comunicado={c}
          conConjunto={perfil?.role_id === 3}
          alAbrir={() => router.push({ pathname: "/comunicado", params: { id: c.id_comunicado } })}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 16, gap: 12 },
});
