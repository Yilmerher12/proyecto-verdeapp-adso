import { useTranslation } from "react-i18next";

import { textoDeProgreso } from "@/api/subida";
import { etiquetaDeTema } from "@/auditoria/temas";
import { VentanaConfirmacion } from "@/components/VentanaConfirmacion";

// ¿Qué? La ventana «¿Enviar esta auditoría?»: dice qué se va a calificar (tema, nivel y conjunto), avisa que no se podrá editar y,
//       al confirmar, muestra el progreso de la subida con «Subiendo las fotos…».
// ¿Para qué? Es el paso 6 del prototipo del Reciclador (sección 4.2): una auditoría enviada no se edita ni se borra, así que se
//           confirma antes. Es la ventana común de la app (issue #930): botones lado a lado, como las demás.
// ¿Impacto? `datos` en `null` = ventana cerrada. Mientras sube, los botones se apagan para no enviar dos veces ni cerrar a
//           media subida. Si el envío falla, el motivo sale aquí y «Reintentar» vuelve a enviar.
export function ConfirmarAuditoria({
  datos,
  enviando,
  progreso,
  error,
  alCancelar,
  alConfirmar,
}: {
  datos: { tema: string; nivel: string; conjunto: string } | null;
  enviando: boolean;
  progreso: number | null;
  error: string | null;
  alCancelar: () => void;
  alConfirmar: () => void;
}) {
  const { t } = useTranslation();
  const mensaje = [
    t("auditorias.form.confirmDescripcion", {
      tema: datos ? etiquetaDeTema(datos.tema) : "",
      nivel: datos?.nivel ?? "",
      conjunto: datos?.conjunto ?? "",
    }),
    t("auditorias.form.irreversible"),
    ...(enviando ? [textoDeProgreso(progreso, t), t("auditorias.form.subiendoFotos")] : []),
  ].join("\n\n");

  return (
    <VentanaConfirmacion
      alCancelar={alCancelar}
      alConfirmar={alConfirmar}
      confirmar={t("auditorias.form.confirmarSi")}
      enviando={enviando}
      error={error}
      mensaje={mensaje}
      titulo={t("auditorias.form.confirmTitulo")}
      visible={datos !== null}
    />
  );
}
