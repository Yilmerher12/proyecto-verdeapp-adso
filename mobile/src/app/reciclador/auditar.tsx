import { useState } from "react";
import { ScrollView, StyleSheet } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";

import type { ArchivoParaSubir } from "@/api/subida";
import { EsqueletoLista, EstadoDeError, EstadoVacio } from "@/components/EstadosComunes";
import { FormularioAuditoria } from "@/components/FormularioAuditoria";
import { FotosEvidencia } from "@/components/FotosEvidencia";
import { Pantalla } from "@/components/Pantalla";
import { usePendientesAuditoria } from "@/hooks/use-pendientes-auditoria";
import { useTemasAuditoria } from "@/hooks/use-temas-auditoria";

// ¿Qué? Pantalla «Auditar conjunto» del Reciclador: el formulario de una auditoría, a pantalla completa.
// ¿Para qué? Se abre con «Auditar ahora» (desde Inicio o desde Auditorías) con `?conjunto=<id>`, así el conjunto ya viene elegido.
//           En la web es una ventana; en el teléfono es una pantalla, porque con el teclado y las fotos una ventana no cabe.
// ¿Impacto? Sin conjuntos o sin temas no hay nada que auditar: dice por qué y ofrece «Reintentar» si fue un fallo. Es una
//           pantalla interna: lleva flecha de volver y no tiene botón en la barra de abajo.
export default function Auditar() {
  const { t } = useTranslation();
  const { conjunto } = useLocalSearchParams<{ conjunto?: string }>();
  const pendientes = usePendientesAuditoria();
  const temas = useTemasAuditoria();
  const [fotos, setFotos] = useState<ArchivoParaSubir[]>([]);

  return (
    <Pantalla>
      <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
        {pendientes.cargando || (!temas.temas && !temas.error) ? (
          <EsqueletoLista filas={4} />
        ) : pendientes.error && pendientes.conjuntos.length === 0 ? (
          <EstadoDeError error={pendientes.error} alReintentar={() => void pendientes.recargar()} />
        ) : temas.error ? (
          <EstadoDeError error={temas.error} alReintentar={() => void temas.recargar()} />
        ) : pendientes.conjuntos.length === 0 ? (
          <EstadoVacio
            titulo={t("inicioReciclador.sinConjuntosTitulo")}
            mensaje={t("inicioReciclador.sinConjuntos")}
          />
        ) : (
          <FormularioAuditoria
            conjuntos={pendientes.conjuntos}
            temas={temas.temas ?? []}
            conjuntoInicial={conjunto}
            fotos={fotos.length}
            fotosSlot={<FotosEvidencia fotos={fotos} alCambiar={setFotos} />}
            alEnviar={() => {}}
          />
        )}
      </ScrollView>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 16, gap: 16 },
});
