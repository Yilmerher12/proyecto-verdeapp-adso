import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import { mensajeDeSubida, subirMultipart, type ArchivoParaSubir } from "@/api/subida";
import type { components } from "@/api/esquema-api";
import { ConfirmarAuditoria } from "@/components/ConfirmarAuditoria";
import { EsqueletoLista, EstadoDeError, EstadoVacio } from "@/components/EstadosComunes";
import { FormularioAuditoria, type DatosAuditoria } from "@/components/FormularioAuditoria";
import { FotosEvidencia } from "@/components/FotosEvidencia";
import { Pantalla } from "@/components/Pantalla";
import { useConfirmar } from "@/components/VentanaConfirmacion";
import { avisarAuditoriaEnviada } from "@/hooks/cambios-de-auditorias";
import { usePendientesAuditoria } from "@/hooks/use-pendientes-auditoria";
import { useSubida } from "@/hooks/use-subida";
import { useTemasAuditoria } from "@/hooks/use-temas-auditoria";

type Auditoria = components["schemas"]["AuditoriaConjuntoResponse"];

// ¿Qué? Pantalla «Auditar conjunto» del Reciclador: el formulario de una auditoría, a pantalla completa, con la confirmación y
//       el envío.
// ¿Para qué? Se abre con «Auditar ahora» (desde Inicio o desde Auditorías) con `?conjunto=<id>`, así el conjunto ya viene elegido.
//           En la web es una ventana; en el teléfono es una pantalla, porque con el teclado y las fotos una ventana no cabe.
// ¿Impacto? Sin conjuntos o sin temas no hay nada que auditar: dice por qué y ofrece «Reintentar» si fue un fallo. Las fotos, los
//           campos y la confirmación viven aquí: si el envío falla (sin conexión, servidor o tiempo agotado) NADA se borra y la
//           ventana deja reintentar. Al enviar bien se vuelve a «Auditorías» con el aviso «Auditoría enviada.» y el formulario
//           se vacía: la pantalla sigue montada en la barra de pestañas, y sin vaciarla la siguiente auditoría empezaría con
//           las fotos de la anterior. Es una pantalla interna: lleva flecha de volver y no tiene botón en la barra de abajo.
export default function Auditar() {
  const { t } = useTranslation();
  const router = useRouter();
  const { conjunto } = useLocalSearchParams<{ conjunto?: string }>();
  const pendientes = usePendientesAuditoria();
  const temas = useTemasAuditoria();
  const subida = useSubida<Auditoria>();
  const [fotos, setFotos] = useState<ArchivoParaSubir[]>([]);
  const [confirmando, setConfirmando] = useState<DatosAuditoria | null>(null);
  const [intento, setIntento] = useState(0);
  const { pedirConfirmacion, ventana } = useConfirmar();

  function vaciar() {
    setFotos([]);
    setIntento((n) => n + 1);
  }

  // La pantalla sigue montada al salir: si no se vacía, lo descartado volvería a aparecer.
  function salir() {
    vaciar();
    if (router.canGoBack()) router.back();
    else router.replace("/reciclador/auditorias");
  }

  function cancelar(hayDatos: boolean) {
    if (!hayDatos) return salir();
    pedirConfirmacion({
      titulo: t("auditorias.form.descartarTitulo"),
      mensaje: t("auditorias.form.descartarMensaje"),
      confirmar: t("auditorias.form.descartarSi"),
      color: "rojo",
      alConfirmar: salir,
    });
  }

  async function enviar(datos: DatosAuditoria) {
    const resultado = await subida.enviar((alProgreso) =>
      subirMultipart<Auditoria>("/api/v1/auditorias-conjunto", {
        campos: {
          id_conjunto_residencial: datos.idConjunto,
          nivel_desempeno: datos.nivel,
          id_categoria: datos.tema,
          descripcion: datos.descripcion || undefined,
          ids_contenido: datos.lecciones,
        },
        archivos: fotos.map((archivo) => ({ campo: "evidencias", archivo })),
        alProgreso,
      }),
    );
    if (!resultado) return;
    setConfirmando(null);
    vaciar();
    avisarAuditoriaEnviada(datos.idConjunto);
    router.replace({ pathname: "/reciclador/auditorias", params: { enviada: "1" } });
  }

  const nombreConjunto = (id: string) =>
    pendientes.conjuntos.find((c) => c.id_conjunto_residencial === id)?.nombre_conjunto ?? "";

  return (
    <Pantalla sinTeclado>
      {pendientes.cargando || (!temas.temas && !temas.error) ? (
        <View style={styles.contenido}>
          <EsqueletoLista filas={4} />
        </View>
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
          key={`${conjunto ?? ""}-${intento}`}
          conjuntos={pendientes.conjuntos}
          temas={temas.temas ?? []}
          lecciones={temas.lecciones}
          conjuntoInicial={conjunto}
          fotos={fotos.length}
          alCancelar={cancelar}
          deshabilitado={subida.subiendo}
          fotosSlot={
            <FotosEvidencia fotos={fotos} alCambiar={setFotos} deshabilitado={subida.subiendo} />
          }
          alEnviar={(datos) => {
            subida.reiniciar();
            setConfirmando(datos);
          }}
        />
      )}
      <ConfirmarAuditoria
        datos={
          confirmando
            ? {
                tema: temas.temas?.find((x) => x.id === confirmando.tema)?.nombre ?? "",
                nivel: t(`desempeno.niveles.${confirmando.nivel}`),
                conjunto: nombreConjunto(confirmando.idConjunto),
              }
            : null
        }
        enviando={subida.subiendo}
        progreso={subida.progreso}
        error={subida.estado === "error" ? mensajeDeSubida(subida.error, t) : null}
        alCancelar={() => {
          subida.reiniciar();
          setConfirmando(null);
        }}
        alConfirmar={() => confirmando && void enviar(confirmando)}
      />
      {ventana}
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 16 },
});
