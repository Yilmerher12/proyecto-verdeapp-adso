import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";
import { abrirDocumentoLegal } from "@/api/documentos-legales";
import { api } from "@/api/cliente";
import { mensajeDelCambio } from "@/auth/contrasena";
import { AvisoExito } from "@/components/AvisoExito";
import { Boton } from "@/components/Boton";
import { BuscadorDeConjuntos, type ConjuntoBuscado } from "@/components/BuscadorDeConjuntos";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { OpcionesDeUna } from "@/components/OpcionesDeUna";
import { Pantalla } from "@/components/Pantalla";
import { SelectorConjunto } from "@/components/SelectorConjunto";
import { useLocalidades } from "@/hooks/use-localidades";
import { useTheme } from "@/hooks/use-theme";
import { CORREO_MAX_LENGTH } from "@/validacion/correo";
import {
  APELLIDOS_MAX_LENGTH,
  ASOCIACION_MAX_LENGTH,
  NOMBRE_MAX_LENGTH,
  TELEFONO_MAX_LENGTH,
  soloDigitos,
} from "@/validacion/perfil";
import {
  CODIGO_ACCESO_LONGITUD,
  UNIDAD_MAX_LENGTH,
  errorDeCampo,
  registroCompleto,
  type Campo,
  type Rol,
  type ValoresDeRegistro,
} from "@/validacion/registro";

const SIN_LOCALIDAD = "";
const TIPOS_DE_UNIDAD = ["TORRE", "INTERIOR", "BLOQUE", "CASA"] as const;
type TipoDeUnidad = (typeof TIPOS_DE_UNIDAD)[number];
const TEXTO_DE_UNIDAD: Record<TipoDeUnidad, string> = {
  TORRE: "unitTypeTower",
  INTERIOR: "unitTypeInterior",
  BLOQUE: "unitTypeBlock",
  CASA: "unitTypeHouse",
};

const VALORES_VACIOS: ValoresDeRegistro = {
  nombre: "",
  apellidos: "",
  telefono: "",
  localidadId: SIN_LOCALIDAD,
  conjuntoId: "",
  numeroUnidad: "",
  apto: "",
  codigoAcceso: "",
  correo: "",
  confirmarCorreo: "",
  password: "",
  confirmarPassword: "",
};

// ¿Qué? Pantalla de registro de Residente y Reciclador: primero se elige el rol y luego se piden los datos de ese rol.
// ¿Para qué? Es la versión móvil de RegisterPage de la web: los mismos campos, las mismas reglas y los mismos textos. El
//           Administrador de Conjunto no se registra aquí: llega por invitación y la acepta en la web.
// ¿Impacto? Los errores salen al salir de cada campo y el botón se activa solo con todo bien y los términos aceptados. Al
//           terminar el backend manda un correo de activación (el enlace abre la web); la cuenta no entra hasta activarla.
//           Un 429 (5 por minuto) o la falta de conexión se dicen con su texto. Los términos y la privacidad se abren en la web.
//           El rol elegido vive en la dirección (`/registro?rol=residente`) y se elige con `push`: queda un paso más en el historial, así
//           «volver» (la flecha o el gesto del teléfono) lleva del formulario a la elección del rol y de ahí al login. Por eso no hace
//           falta un botón «Cambiar de rol». El título lo pone el encabezado de la navegación.
export default function Registro() {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const localidades = useLocalidades();

  const { rol: rolDeLaDireccion } = useLocalSearchParams<{ rol?: string }>();
  const rol: Rol | null =
    rolDeLaDireccion === "residente" || rolDeLaDireccion === "reciclador" ? rolDeLaDireccion : null;
  const [v, setV] = useState<ValoresDeRegistro>(VALORES_VACIOS);
  const [tipoUnidad, setTipoUnidad] = useState<TipoDeUnidad>("TORRE");
  const [asociacion, setAsociacion] = useState("");
  const [conjunto, setConjunto] = useState<ConjuntoBuscado | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [tocados, setTocados] = useState<Partial<Record<Campo, boolean>>>({});
  const [aceptaTerminos, setAceptaTerminos] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [terminado, setTerminado] = useState(false);

  const k = "auth.register";
  const completo = rol !== null && aceptaTerminos && registroCompleto(rol, v);

  function poner(campo: Campo, texto: string) {
    setV((previo) => ({ ...previo, [campo]: texto }));
    setError(null);
  }

  // ¿Qué? Cambiar de localidad descarta el conjunto ya elegido: puede que no exista en la localidad nueva.
  function elegirLocalidad(id: string) {
    setV((previo) => ({ ...previo, localidadId: id, conjuntoId: "" }));
    setConjunto(null);
  }

  function elegirConjunto(elegido: ConjuntoBuscado) {
    setConjunto(elegido);
    setV((previo) => ({ ...previo, conjuntoId: elegido.id_conjunto_residencial }));
  }

  // ¿Qué? El texto del error de un campo, solo si la persona ya salió de él.
  function textoDelError(campo: Campo): string | undefined {
    const e = tocados[campo] ? errorDeCampo(campo, v) : null;
    return e ? t(e.clave, e.params) : undefined;
  }

  // ¿Qué? Las propiedades comunes de un campo de texto del formulario.
  function campo(c: Campo, etiqueta: string, extra: { max?: number; secreto?: boolean } = {}) {
    return {
      alCambiar: (texto: string) => poner(c, texto),
      error: textoDelError(c),
      etiqueta,
      maxLength: extra.max,
      onBlur: () => setTocados((previo) => ({ ...previo, [c]: true })),
      secreto: extra.secreto,
      valor: v[c],
    };
  }

  async function enviar() {
    if (rol === null) return;
    setError(null);
    setEnviando(true);
    try {
      const esResidente = rol === "residente";
      await api.post("/api/v1/auth/register", {
        rol,
        correo_electronico: v.correo.trim(),
        password: v.password,
        nombre: v.nombre.trim(),
        apellidos: v.apellidos.trim(),
        numero_telefonico: v.telefono.trim() || "N/A",
        ...(esResidente
          ? {
              id_conjunto_residencial: v.conjuntoId,
              torre: `${tipoUnidad} ${v.numeroUnidad.trim()}`.toUpperCase(),
              apto: v.apto.trim().toUpperCase(),
              codigo_acceso: v.codigoAcceso,
            }
          : { localidad_id: Number(v.localidadId), asociacion: asociacion.trim() || undefined }),
      });
      setTerminado(true);
    } catch (e) {
      // Se conserva lo escrito para que la persona corrija solo lo que falló.
      setError(mensajeDelCambio(e, t));
    } finally {
      setEnviando(false);
    }
  }

  if (terminado) {
    return (
      <Pantalla>
        <ScrollDeFormulario
          contentContainerStyle={styles.contenedor}
          style={{ backgroundColor: theme.background }}
        >
          <AvisoExito texto={t(`${k}.success.message`)} />
          <Text style={[styles.subtitulo, { color: theme.textMuted }]}>
            {t(`${k}.success.next`, { email: v.correo.trim() })}
          </Text>
          <Boton
            alPresionar={() => router.replace("/login")}
            etiqueta={t(`${k}.success.backToLogin`)}
          />
        </ScrollDeFormulario>
      </Pantalla>
    );
  }

  if (rol === null) {
    return (
      <Pantalla>
        <ScrollDeFormulario
          contentContainerStyle={styles.contenedor}
          style={{ backgroundColor: theme.background }}
        >
          <Text style={[styles.subtitulo, { color: theme.textMuted }]}>
            {t(`${k}.chooseRoleSubtitle`)}
          </Text>
          {(["residente", "reciclador"] as const).map((opcion) => (
            <Pressable
              key={opcion}
              accessibilityRole="button"
              onPress={() => router.push({ pathname: "/registro", params: { rol: opcion } })}
              style={[
                styles.tarjetaRol,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.nombreRol, { color: theme.text }]}>
                {t(opcion === "residente" ? `${k}.roleResident` : `${k}.roleRecycler`)}
              </Text>
              <Text style={{ color: theme.textMuted }}>
                {t(opcion === "residente" ? `${k}.roleResidentDesc` : `${k}.roleRecyclerDesc`)}
              </Text>
            </Pressable>
          ))}
        </ScrollDeFormulario>
      </Pantalla>
    );
  }

  const opcionesLocalidad = [
    { id: SIN_LOCALIDAD, nombre: t(`${k}.fields.selectLocality`) },
    ...localidades.map((l) => ({ id: String(l.id_localidad), nombre: l.nombre_localidad })),
  ];
  const localidadElegida = v.localidadId !== SIN_LOCALIDAD;

  return (
    <Pantalla>
      <ScrollDeFormulario
        contentContainerStyle={styles.contenedor}
        keyboardShouldPersistTaps="handled"
        style={{ backgroundColor: theme.background }}
      >
        <Text style={[styles.subtitulo, { color: theme.textMuted }]}>
          {t(rol === "residente" ? `${k}.roleResident` : `${k}.roleRecycler`)}
        </Text>

        <CampoDeTexto
          {...campo("nombre", t(`${k}.fields.firstName`), { max: NOMBRE_MAX_LENGTH })}
        />
        <CampoDeTexto
          {...campo("apellidos", t(`${k}.fields.lastName`), { max: APELLIDOS_MAX_LENGTH })}
        />
        <CampoDeTexto
          {...campo("telefono", t(`${k}.fields.phone`), { max: TELEFONO_MAX_LENGTH })}
          alCambiar={(texto) => poner("telefono", soloDigitos(texto).slice(0, TELEFONO_MAX_LENGTH))}
          keyboardType="phone-pad"
        />

        <Text accessibilityRole="header" style={[styles.seccion, { color: theme.text }]}>
          {t(rol === "residente" ? `${k}.fields.residenceHeading` : `${k}.fields.operativeHeading`)}
        </Text>
        <SelectorConjunto
          sinBuscador
          activo={v.localidadId}
          conjuntos={opcionesLocalidad}
          etiqueta={t(`${k}.fields.locality`)}
          onCambiar={elegirLocalidad}
          textos={{
            elegir: t(`${k}.fields.selectLocality`),
            buscar: t(`${k}.fields.searchLocality`),
            sinResultados: t(`${k}.fields.noLocalities`),
          }}
        />

        {rol === "residente" ? (
          <>
            <Boton
              alPresionar={() => setBuscando(true)}
              deshabilitado={!localidadElegida}
              etiqueta={conjunto?.nombre_conjunto ?? t(`${k}.fields.conjuntoPlaceholder`)}
              variante="secundario"
            />
            {!localidadElegida && (
              <Text style={{ color: theme.textMuted }}>{t(`${k}.fields.firstLocality`)}</Text>
            )}
            <OpcionesDeUna
              alElegir={setTipoUnidad}
              deshabilitado={conjunto === null}
              etiqueta={t(`${k}.fields.unitType`)}
              opciones={TIPOS_DE_UNIDAD.map((id) => ({
                id,
                texto: t(`${k}.fields.${TEXTO_DE_UNIDAD[id]}`),
              }))}
              valor={tipoUnidad}
            />
            <CampoDeTexto
              {...campo("numeroUnidad", t(`${k}.fields.unitNumber`), { max: UNIDAD_MAX_LENGTH })}
              editable={conjunto !== null}
              placeholder={t(`${k}.fields.unitNumberPlaceholder`)}
            />
            <CampoDeTexto
              {...campo("apto", t(`${k}.fields.apto`), { max: UNIDAD_MAX_LENGTH })}
              editable={conjunto !== null}
              placeholder={t(`${k}.fields.aptoPlaceholder`)}
            />
            <CampoDeTexto
              {...campo("codigoAcceso", t(`${k}.fields.codigoAcceso`), {
                max: CODIGO_ACCESO_LONGITUD,
              })}
              alCambiar={(texto) =>
                poner(
                  "codigoAcceso",
                  texto.toUpperCase().split(" ").join("").slice(0, CODIGO_ACCESO_LONGITUD),
                )
              }
              ayuda={t(`${k}.fields.codigoAccesoHint`)}
              editable={conjunto !== null}
              placeholder={t(`${k}.fields.codigoAccesoPlaceholder`)}
            />
          </>
        ) : (
          <CampoDeTexto
            alCambiar={setAsociacion}
            etiqueta={t(`${k}.fields.association`)}
            maxLength={ASOCIACION_MAX_LENGTH}
            placeholder={t(`${k}.fields.associationPlaceholder`)}
            valor={asociacion}
          />
        )}

        <CampoDeTexto
          {...campo("correo", t(`${k}.fields.email`), { max: CORREO_MAX_LENGTH })}
          autoComplete="email"
          keyboardType="email-address"
        />
        <CampoDeTexto
          {...campo("confirmarCorreo", t(`${k}.fields.confirmEmail`), { max: CORREO_MAX_LENGTH })}
          keyboardType="email-address"
        />
        <CampoDeTexto
          {...campo("password", t(`${k}.fields.password`), { secreto: true })}
          autoComplete="new-password"
          placeholder={t(`${k}.fields.passwordPlaceholder`)}
        />
        <CampoDeTexto
          {...campo("confirmarPassword", t(`${k}.fields.confirmPassword`), { secreto: true })}
          autoComplete="new-password"
          placeholder={t(`${k}.fields.confirmPasswordPlaceholder`)}
        />

        <View style={styles.terminos}>
          <Pressable
            accessibilityLabel={t(`${k}.acceptTermsLabel`)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: aceptaTerminos }}
            hitSlop={8}
            onPress={() => setAceptaTerminos((previo) => !previo)}
            style={styles.casilla}
          >
            <Text style={{ color: theme.link, fontSize: 24 }}>{aceptaTerminos ? "☑" : "☐"}</Text>
          </Pressable>
          <Text style={[styles.textoTerminos, { color: theme.text }]}>
            {t(`${k}.termsPrefix`)}{" "}
            <Text
              accessibilityRole="link"
              onPress={() => void abrirDocumentoLegal("terminos-de-uso")}
              style={{ color: theme.link, textDecorationLine: "underline" }}
            >
              {t(`${k}.termsLinkLabel`)}
            </Text>{" "}
            {t(`${k}.andThe`)}{" "}
            <Text
              accessibilityRole="link"
              onPress={() => void abrirDocumentoLegal("privacidad")}
              style={{ color: theme.link, textDecorationLine: "underline" }}
            >
              {t(`${k}.privacyLinkLabel`)}
            </Text>{" "}
            {t(`${k}.brandSuffix`)}
          </Text>
        </View>

        {!!error && (
          <Text accessibilityRole="alert" style={{ color: theme.error }}>
            {error}
          </Text>
        )}

        <Boton
          alPresionar={enviar}
          cargando={enviando}
          deshabilitado={!completo}
          etiqueta={t(`${k}.submit`)}
        />
      </ScrollDeFormulario>

      <BuscadorDeConjuntos
        alAceptar={([elegido]) => elegirConjunto(elegido)}
        alCerrar={() => setBuscando(false)}
        ruta={`/api/v1/geography/conjuntos/${v.localidadId}`}
        titulo={t(`${k}.fields.conjunto`)}
        visible={buscando}
      />
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  contenedor: { padding: 20, gap: 14 },
  subtitulo: { fontSize: 15, textAlign: "center" },
  seccion: { fontSize: 17, fontWeight: "700", marginTop: 6 },
  tarjetaRol: { borderWidth: 1, borderRadius: 12, padding: 16, gap: 4 },
  nombreRol: { fontSize: 18, fontWeight: "700" },
  terminos: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  casilla: { minHeight: 44, minWidth: 44, alignItems: "center", justifyContent: "center" },
  textoTerminos: { flex: 1, fontSize: 15, lineHeight: 22, paddingTop: 10 },
});
