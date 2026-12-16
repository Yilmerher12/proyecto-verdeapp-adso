import { useRouter } from "expo-router";
import { StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";

import { avisarCambioDeComunicados } from "@/comunicados/admin";
import { EsqueletoLista, EstadoDeError } from "@/components/EstadosComunes";
import { FormularioComunicado } from "@/components/FormularioComunicado";
import { Pantalla } from "@/components/Pantalla";
import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";
import { useConjuntosAdministrados } from "@/hooks/use-conjuntos-administrados";

// ¿Qué? Pantalla «Nuevo comunicado» (`/admin-conjunto/nuevo-comunicado`): el formulario para publicar.
// ¿Para qué? Es el formulario en pantalla completa de la sección 4 del prototipo del Administrador de Conjunto.
// ¿Impacto? Al publicar bien avisa a la lista («Comunicado publicado.»), que vuelve a pedir desde el principio, y regresa a ella.
export default function NuevoComunicado() {
  const { t } = useTranslation();
  const router = useRouter();
  const datos = useConjuntosAdministrados();

  return (
    <Pantalla>
      <ScrollDeFormulario
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled"
      >
        {datos.cargando ? (
          <EsqueletoLista filas={3} />
        ) : datos.error ? (
          <EstadoDeError error={datos.error} alReintentar={() => void datos.recargar()} />
        ) : (
          <FormularioComunicado
            alCancelar={() => router.back()}
            alPublicado={() => {
              avisarCambioDeComunicados(t("comunicados.admin.publicado"), true);
              router.back();
            }}
            conjuntos={datos.conjuntos}
          />
        )}
      </ScrollDeFormulario>
    </Pantalla>
  );
}

const styles = StyleSheet.create({ contenido: { padding: 16 } });
