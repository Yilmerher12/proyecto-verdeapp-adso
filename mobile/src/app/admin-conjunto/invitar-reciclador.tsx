import { useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";

import { EsqueletoLista, EstadoDeError, EstadoVacio } from "@/components/EstadosComunes";
import { FormularioInvitarReciclador } from "@/components/FormularioInvitarReciclador";
import { Pantalla } from "@/components/Pantalla";
import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";
import { useConjuntosAdministrados } from "@/hooks/use-conjuntos-administrados";

// ¿Qué? Pantalla «Invitar reciclador» (`/admin-conjunto/invitar-reciclador?id=...`): el correo de la persona a invitar.
// ¿Para qué? Es el formulario de la sección 3.1 del prototipo del Administrador de Conjunto, con el mismo patrón de «Editar datos».
// ¿Impacto? Busca el conjunto por `id` entre los que administra: si ya no es suyo dice que no está disponible. Al invitar o cancelar
//           vuelve a «Recicladores», que pide las listas de nuevo al recuperar el foco y muestra la invitación pendiente.
export default function InvitarReciclador() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const datos = useConjuntosAdministrados();
  const conjunto = datos.conjuntos.find((c) => c.id_conjunto_residencial === id);

  return (
    <Pantalla sinTeclado>
      <ScrollDeFormulario
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled"
      >
        {datos.cargando ? (
          <EsqueletoLista filas={2} />
        ) : datos.error && !conjunto ? (
          <EstadoDeError error={datos.error} alReintentar={() => void datos.recargar()} />
        ) : !conjunto ? (
          <EstadoVacio
            titulo={t("inicioAdminConjunto.noDisponibleTitulo")}
            mensaje={t("inicioAdminConjunto.noDisponible")}
          />
        ) : (
          <FormularioInvitarReciclador
            idConjunto={conjunto.id_conjunto_residencial}
            alCancelar={() => router.back()}
            alInvitado={() => router.back()}
          />
        )}
      </ScrollDeFormulario>
    </Pantalla>
  );
}

const styles = StyleSheet.create({ contenido: { padding: 16 } });
