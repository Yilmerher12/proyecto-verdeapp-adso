import { isAxiosError } from "axios";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import type { Perfil } from "@/auth/SesionProvider";
import {
  APELLIDOS_MAX_LENGTH,
  motivoDeNombre,
  NOMBRE_MAX_LENGTH,
  telefonoValido,
} from "@/validacion/perfil";

type Cuerpo = components["schemas"]["UpdateProfileBody"];

// ¿Qué? Convierte el error de guardar en el texto que ve la persona.
function mensajeDeGuardado(error: unknown, t: ReturnType<typeof useTranslation>["t"]): string {
  if (!isAxiosError(error)) return t("common.saveError");
  if (!error.response) return t("serverError.message");
  if (error.response.status === 429) return t("common.tooManyRequests");
  const detalle = error.response.data?.detail;
  return typeof detalle === "string" ? detalle : t("common.saveError");
}

// ¿Qué? Todo lo del formulario de editar el perfil: lo escrito, los errores de cada campo, si hay cambios sin guardar y `guardar`.
// ¿Para qué? «Cancelar» y «Guardar» están en la barra de la pantalla (issue #880), fuera del formulario: la pantalla necesita saber si
//           hay cambios (para preguntar antes de descartarlos) y llamar a `guardar`. Por eso el estado vive aquí y no dentro del
//           formulario, que solo dibuja los campos.
// ¿Impacto? Cada campo se valida al salir de él y todos juntos al guardar. Al guardar bien llama a `alGuardar` (la pantalla recarga
//           el perfil y sale del modo edición). Si falla, conserva lo escrito y muestra el motivo en `error`.
export function useFormularioPerfil(perfil: Perfil, alGuardar: () => Promise<void>) {
  const { t } = useTranslation();
  const esReciclador = perfil.role_id === 3;
  const telefonoInicial =
    perfil.numero_telefonico === "No registrado" || perfil.numero_telefonico === "N/A"
      ? ""
      : perfil.numero_telefonico;

  const [nombre, setNombre] = useState(perfil.first_name);
  const [apellidos, setApellidos] = useState(perfil.last_name);
  const [telefono, setTelefono] = useState(telefonoInicial);
  const [asociacion, setAsociacion] = useState(perfil.asociacion ?? "");
  const [mostrarContacto, setMostrarContacto] = useState(perfil.mostrar_contacto_directorio);
  const [tocados, setTocados] = useState({ nombre: false, apellidos: false, telefono: false });
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const textoDeNombre = (valor: string, esNombre: boolean): string | undefined => {
    const motivo = motivoDeNombre(valor, esNombre ? NOMBRE_MAX_LENGTH : APELLIDOS_MAX_LENGTH);
    if (!motivo) return undefined;
    if (motivo === "requerido")
      return t(
        esNombre ? "profile.validation.firstNameRequired" : "profile.validation.lastNameRequired",
      );
    if (motivo === "formato") return t("auth.register.validation.nameFormat");
    if (motivo === "largo")
      return t(
        esNombre ? "auth.register.validation.firstNameMax" : "auth.register.validation.lastNameMax",
        { max: esNombre ? NOMBRE_MAX_LENGTH : APELLIDOS_MAX_LENGTH },
      );
    return t(
      esNombre ? "auth.register.validation.firstNameMin" : "auth.register.validation.lastNameMin",
    );
  };

  const errorNombre = textoDeNombre(nombre, true);
  const errorApellidos = textoDeNombre(apellidos, false);
  const errorTelefono = telefonoValido(telefono) ? undefined : t("profile.validation.phoneInvalid");
  const hayErrores = !!(errorNombre || errorApellidos || errorTelefono);

  // ¿Qué? true si algún campo es distinto de lo guardado. Los espacios de los extremos no cuentan: no cambian lo que se envía.
  const hayCambios =
    nombre.trim() !== perfil.first_name ||
    apellidos.trim() !== perfil.last_name ||
    telefono.trim() !== telefonoInicial ||
    (esReciclador &&
      (asociacion.trim() !== (perfil.asociacion ?? "") ||
        mostrarContacto !== perfil.mostrar_contacto_directorio));

  const tocar = (campo: keyof typeof tocados) => setTocados((p) => ({ ...p, [campo]: true }));
  const cambiar = (poner: (texto: string) => void) => (texto: string) => {
    poner(texto);
    setError(null);
  };

  async function guardar() {
    if (guardando) return;
    // Al intentar guardar se muestran los errores de todos los campos, aunque no se hayan tocado.
    setTocados({ nombre: true, apellidos: true, telefono: true });
    if (hayErrores) return;
    setGuardando(true);
    setError(null);
    const cuerpo: Cuerpo = {
      nombre: nombre.trim(),
      apellidos: apellidos.trim(),
      numero_telefonico: telefono.trim() || null,
      asociacion: esReciclador ? asociacion.trim() || null : null,
      mostrar_contacto_directorio: esReciclador ? mostrarContacto : false,
    };
    try {
      await api.put("/api/v1/users/me", cuerpo);
      await alGuardar();
    } catch (e) {
      setError(mensajeDeGuardado(e, t));
      setGuardando(false);
    }
  }

  return {
    nombre: {
      valor: nombre,
      error: tocados.nombre ? errorNombre : undefined,
      alCambiar: cambiar(setNombre),
      alSalir: () => tocar("nombre"),
    },
    apellidos: {
      valor: apellidos,
      error: tocados.apellidos ? errorApellidos : undefined,
      alCambiar: cambiar(setApellidos),
      alSalir: () => tocar("apellidos"),
    },
    telefono: {
      valor: telefono,
      error: tocados.telefono ? errorTelefono : undefined,
      alCambiar: cambiar(setTelefono),
      alSalir: () => tocar("telefono"),
    },
    asociacion: { valor: asociacion, alCambiar: cambiar(setAsociacion) },
    mostrarContacto,
    cambiarMostrarContacto: (valor: boolean) => {
      setMostrarContacto(valor);
      setError(null);
    },
    error,
    guardando,
    hayCambios,
    guardar,
  };
}

export type FormularioPerfil = ReturnType<typeof useFormularioPerfil>;
