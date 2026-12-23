import { useLocalSearchParams } from "expo-router";
import { ScrollView, StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";

import { ComentariosPunto } from "@/components/ComentariosPunto";
import { EstadoVacio } from "@/components/EstadosComunes";
import { Pantalla } from "@/components/Pantalla";
import { puntoElegido } from "@/puntos/admin";

// ¿Qué? Pantalla «Notas internas» de un punto de acopio (`/admin-sistema/comentarios-punto?id=...`): la lista de notas y «+ Nueva nota».
// ¿Para qué? Es la sección 11.4 de la investigación: en pantalla aparte, desde el detalle del punto.
// ¿Impacto? `keyboardShouldPersistTaps` vale también para la hoja que abre esta pantalla: sin él, el primer toque en «Guardar» con el
//           teclado abierto solo lo cerraba. Pide las notas por el id del punto. Si el punto no está (la app se reinició y se llegó directo), dice que ya no está
//           disponible.
export default function ComentariosDePunto() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const punto = id ? puntoElegido(id) : undefined;

  return (
    <Pantalla sinTeclado>
      {punto ? (
        <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
          <ComentariosPunto idPunto={punto.id_punto_acopio} />
        </ScrollView>
      ) : (
        <EstadoVacio
          titulo={t("puntosAdmin.noDisponibleTitulo")}
          mensaje={t("puntosAdmin.noDisponibleMensaje")}
        />
      )}
    </Pantalla>
  );
}

const styles = StyleSheet.create({ contenido: { padding: 16 } });
