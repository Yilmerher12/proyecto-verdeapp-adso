import { useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";

import { avisarCambioDeAgenda } from "@/agenda/estado";
import { EsqueletoLista, EstadoDeError, EstadoVacio } from "@/components/EstadosComunes";
import { FormularioTemaAgenda } from "@/components/FormularioTemaAgenda";
import { Pantalla } from "@/components/Pantalla";
import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";
import { useConjuntosAdministrados } from "@/hooks/use-conjuntos-administrados";

// ¿Qué? Pantalla «Agregar tema» (`/admin-conjunto/nuevo-tema-agenda?conjunto=...`): el formulario en pantalla completa.
// ¿Para qué? Es el formulario de la sección 5 del prototipo. El conjunto llega de la lista (el que estaba elegido).
// ¿Impacto? Al guardar bien avisa a la lista («Tema agregado.»), que vuelve a pedir desde el principio en «Por tratar», y regresa a ella.
export default function NuevoTemaAgenda() {
  const { t } = useTranslation();
  const router = useRouter();
  const { conjunto } = useLocalSearchParams<{ conjunto?: string }>();
  const datos = useConjuntosAdministrados();
  const elegido = datos.conjuntos.find((c) => c.id_conjunto_residencial === conjunto);

  return (
    <Pantalla sinTeclado>
      <ScrollDeFormulario
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled"
      >
        {datos.cargando ? (
          <EsqueletoLista filas={3} />
        ) : datos.error ? (
          <EstadoDeError error={datos.error} alReintentar={() => void datos.recargar()} />
        ) : elegido ? (
          <FormularioTemaAgenda
            alCancelar={() => router.back()}
            alGuardado={() => {
              avisarCambioDeAgenda(t("agenda.createdToast"), { vista: "pendientes" });
              router.back();
            }}
            idConjunto={elegido.id_conjunto_residencial}
            nombreConjunto={elegido.nombre_conjunto}
          />
        ) : (
          <EstadoVacio titulo={t("agenda.sinConjuntosTitulo")} mensaje={t("agenda.noConjuntos")} />
        )}
      </ScrollDeFormulario>
    </Pantalla>
  );
}

const styles = StyleSheet.create({ contenido: { padding: 16 } });
