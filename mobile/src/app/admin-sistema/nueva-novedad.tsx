import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import { FormularioNovedad } from "@/components/FormularioNovedad";
import { Pantalla } from "@/components/Pantalla";
import { avisarCambioDeNovedades } from "@/novedades/admin";

// ¿Qué? Pantalla «Nueva novedad» (`/admin-sistema/nueva-novedad`): el formulario para publicar un aviso de la plataforma.
// ¿Para qué? Es el formulario en pantalla completa de la sección 6 del prototipo del Administrador del Sistema.
// ¿Impacto? Al publicar bien avisa a la lista («Novedad publicada.»), que vuelve a pedir desde el principio, y regresa a ella.
export default function NuevaNovedad() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <Pantalla sinTeclado>
      <FormularioNovedad
        alCancelar={() => router.back()}
        alGuardado={() => {
          avisarCambioDeNovedades(t("novedades.admin.form.publicada"));
          router.back();
        }}
      />
    </Pantalla>
  );
}
