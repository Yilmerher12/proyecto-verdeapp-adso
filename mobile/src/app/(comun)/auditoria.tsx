import { useLocalSearchParams } from "expo-router";

import { DetalleAuditoria } from "@/components/DetalleAuditoria";
import { Pantalla } from "@/components/Pantalla";

// ¿Qué? Pantalla de una auditoría completa (`/auditoria?id=...`). Se abre al tocar una fila de «Mis auditorías».
// ¿Para qué? Ver la descripción y las fotos de una auditoría ya enviada.
export default function Auditoria() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return (
    <Pantalla>
      <DetalleAuditoria id={id ?? ""} />
    </Pantalla>
  );
}
