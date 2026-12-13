import { ScrollView, StyleSheet } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";

import { EstadoVacio } from "@/components/EstadosComunes";
import { FichaPuntoAcopio } from "@/components/FichaPuntoAcopio";
import { Pantalla } from "@/components/Pantalla";

// ¿Qué? Pantalla de la ficha de un punto de acopio (`/punto-acopio?...`). Se abre al tocar un punto de la lista.
// ¿Para qué? No hay un endpoint para pedir un solo punto, así que la lista manda los datos en la dirección de la pantalla (cada
//           uno como un parámetro de texto). La usan el Residente y el Reciclador.
// ¿Impacto? Sin nombre o sin dirección (una dirección armada a mano, por ejemplo) no se dibuja la ficha: se avisa que el punto no
//           está disponible.
export default function PuntoAcopio() {
  const { t } = useTranslation();
  const p = useLocalSearchParams<{
    id?: string;
    nombre?: string;
    direccion?: string;
    localidad?: string;
    telefono?: string;
    encargado?: string;
    foto?: string;
    correo?: string;
  }>();

  return (
    <Pantalla>
      {p.nombre && p.direccion ? (
        <ScrollView contentContainerStyle={styles.contenido}>
          <FichaPuntoAcopio
            punto={{
              id_punto_acopio: p.id ?? "",
              nombre: p.nombre,
              direccion: p.direccion,
              nombre_localidad: p.localidad ?? "",
              telefono_contacto: p.telefono || null,
              nombre_encargado: p.encargado || null,
              url_foto: p.foto || null,
              correo_contacto: p.correo || null,
            }}
          />
        </ScrollView>
      ) : (
        <EstadoVacio
          titulo={t("directorio.ficha.noDisponibleTitulo")}
          mensaje={t("directorio.ficha.noDisponibleMensaje")}
        />
      )}
    </Pantalla>
  );
}

const styles = StyleSheet.create({ contenido: { padding: 16 } });
