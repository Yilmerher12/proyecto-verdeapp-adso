import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import { FormularioPunto } from "@/components/FormularioPunto";
import { Pantalla } from "@/components/Pantalla";
import { avisarCambioDePuntos } from "@/puntos/admin";

// ¿Qué? Pantalla «Nuevo punto de acopio» (`/admin-sistema/nuevo-punto`): el formulario para registrar un punto.
// ¿Para qué? Es el formulario en pantalla completa de la sección 8.3 del prototipo del Administrador del Sistema.
// ¿Impacto? Al guardar bien avisa a la lista («Punto de acopio creado.»), que vuelve a pedir desde el principio, y regresa a ella.
export default function NuevoPunto() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <Pantalla sinTeclado>
      <FormularioPunto
        alCancelar={() => router.back()}
        alGuardado={() => {
          avisarCambioDePuntos(t("puntosAdmin.form.creado"));
          router.back();
        }}
      />
    </Pantalla>
  );
}
