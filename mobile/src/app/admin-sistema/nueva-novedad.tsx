import { useRouter } from "expo-router";
import { StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";

import { FormularioNovedad } from "@/components/FormularioNovedad";
import { Pantalla } from "@/components/Pantalla";
import { avisarCambioDeNovedades } from "@/novedades/admin";
import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";

// ¿Qué? Pantalla «Nueva novedad» (`/admin-sistema/nueva-novedad`): el formulario para publicar un aviso de la plataforma.
// ¿Para qué? Es el formulario en pantalla completa de la sección 6 del prototipo del Administrador del Sistema.
// ¿Impacto? Al publicar bien avisa a la lista («Novedad publicada.»), que vuelve a pedir desde el principio, y regresa a ella.
export default function NuevaNovedad() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <Pantalla>
      <ScrollDeFormulario
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled"
      >
        <FormularioNovedad
          alCancelar={() => router.back()}
          alGuardado={() => {
            avisarCambioDeNovedades(t("novedades.admin.form.publicada"));
            router.back();
          }}
        />
      </ScrollDeFormulario>
    </Pantalla>
  );
}

const styles = StyleSheet.create({ contenido: { padding: 16 } });
