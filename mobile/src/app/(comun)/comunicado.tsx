import { useLocalSearchParams } from "expo-router";

import { DetalleComunicado } from "@/components/DetalleComunicado";
import { Pantalla } from "@/components/Pantalla";

// ¿Qué? Pantalla de un comunicado completo (`/comunicado?id=...`). Se abre al tocar una tarjeta de «Avisos».
// ¿Para qué? Leer el texto sin recortar y abrir el adjunto. La usan el Residente y el Reciclador.
export default function Comunicado() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return (
    <Pantalla>
      <DetalleComunicado id={id ?? ""} />
    </Pantalla>
  );
}
