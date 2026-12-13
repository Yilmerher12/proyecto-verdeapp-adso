import { useCallback, useRef } from "react";
import { ScrollView, StyleSheet } from "react-native";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";

import { DetalleConjunto } from "@/components/DetalleConjunto";
import { EsqueletoLista, EstadoDeError, EstadoVacio } from "@/components/EstadosComunes";
import { Pantalla } from "@/components/Pantalla";
import { useConjuntosAdministrados } from "@/hooks/use-conjuntos-administrados";

// ¿Qué? Pantalla de UN conjunto (`/admin-conjunto/conjunto?id=...`), la que se abre al tocar una tarjeta de la lista del Inicio.
// ¿Para qué? Es el detalle del conjunto en su propia pantalla, con flecha de volver y sin botón en la barra de abajo.
// ¿Impacto? Busca el conjunto por `id` entre los que administra: si ya no es suyo (por ejemplo se aprobó su desvinculación) dice
//           que no está disponible en vez de mostrar datos de otro.
export default function Conjunto() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const datos = useConjuntosAdministrados();
  const conjunto = datos.conjuntos.find((c) => c.id_conjunto_residencial === id);
  const primera = useRef(true);
  const { recargar } = datos;

  // ¿Qué? Al volver a esta pantalla (por ejemplo después de «Editar datos del conjunto») se piden los conjuntos de nuevo; la primera
  //       vez no, porque ya se están cargando.
  useFocusEffect(
    useCallback(() => {
      if (primera.current) {
        primera.current = false;
        return;
      }
      void recargar();
    }, [recargar]),
  );

  return (
    <Pantalla>
      <ScrollView contentContainerStyle={styles.contenido}>
        {datos.cargando ? (
          <EsqueletoLista filas={3} />
        ) : datos.error && !conjunto ? (
          <EstadoDeError error={datos.error} alReintentar={() => void datos.recargar()} />
        ) : !conjunto ? (
          <EstadoVacio
            titulo={t("inicioAdminConjunto.noDisponibleTitulo")}
            mensaje={t("inicioAdminConjunto.noDisponible")}
          />
        ) : (
          <DetalleConjunto
            conjunto={conjunto}
            avisosSinLeer={datos.sinLeer[conjunto.id_conjunto_residencial] ?? 0}
            alActualizado={datos.recargar}
          />
        )}
      </ScrollView>
    </Pantalla>
  );
}

const styles = StyleSheet.create({ contenido: { padding: 16 } });
