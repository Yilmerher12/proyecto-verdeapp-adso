import { useLocalSearchParams, usePreventRemove, useRouter } from "expo-router";
import { Check, CircleCheck } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import Animated, { FadeIn } from "react-native-reanimated";

import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";
import { abrirDocumentoLegal } from "@/api/documentos-legales";
import { api } from "@/api/cliente";
import { mensajeDelCambio } from "@/auth/contrasena";
import { Boton } from "@/components/Boton";
import { BarraDeAvance } from "@/components/BarraDeAvance";
import { BuscadorDeConjuntos, type ConjuntoBuscado } from "@/components/BuscadorDeConjuntos";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { EleccionDeRol } from "@/components/EleccionDeRol";
import { OpcionesDeUna } from "@/components/OpcionesDeUna";
import { Pantalla } from "@/components/Pantalla";
import { RequisitosDeContrasena } from "@/components/RequisitosDeContrasena";
import { SelectorConjunto } from "@/components/SelectorConjunto";
import { useLocalidades } from "@/hooks/use-localidades";
import { Tiempos } from "@/constants/animaciones";
import { Espacios, Medidas, Radios } from "@/constants/theme";
import { useReducirMovimiento } from "@/hooks/use-reducir-movimiento";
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
  pasoCompleto,
  pasosDe,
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

// ¿Qué? Pantalla de registro de Residente y Reciclador: primero se elige el rol y luego se piden los datos de ese rol, por pasos
//       (Residente: «Tus datos», «Tu conjunto» y «Tu cuenta»; Reciclador: «Tus datos» y «Tu cuenta»), con una barra de avance.
// ¿Para qué? Es la versión móvil de RegisterPage de la web: los mismos campos, las mismas reglas y los mismos textos. El
//           Administrador de Conjunto no se registra aquí: llega por invitación y la acepta en la web.
// ¿Impacto? Los errores salen al salir de cada campo; «Siguiente» se activa con los campos del paso válidos y «Crear cuenta» (solo en
//           «Tu cuenta») con todo bien y los términos aceptados. El `POST` y las reglas son los de siempre (issue #878). Al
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
  const sinMovimiento = useReducirMovimiento();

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
  const [saliendo, setSaliendo] = useState(false);
  // Posición (desde 0) del paso del formulario. Lo escrito vive en este mismo componente, así que se conserva al ir y volver.
  const [paso, setPaso] = useState(0);

  const k = "auth.register";
  const pasos = rol === null ? [] : pasosDe(rol);
  const pasoActual = pasos[paso];
  const pasoListo = rol !== null && pasoActual !== undefined && pasoCompleto(rol, pasoActual, v);
  const esUltimo = paso === pasos.length - 1;

  // ¿Qué? «Volver» (la flecha del encabezado, el gesto o el botón del teléfono) retrocede un paso mientras no se esté en el primero.
  // ¿Para qué? Con el formulario partido en pasos, volver tiene que ir al paso anterior y, desde el primero, a la elección del rol
  //           (issue #878). El paso no es una dirección aparte: lo escrito se conserva porque la pantalla no se cierra.
  //           Con la cuenta ya creada, «volver» lleva al login: volver a los pasos o a elegir rol no tendría sentido.
  //           `saliendo` apaga la barrera ANTES de ir al login: si no, el propio `replace` también quedaría bloqueado y se repetiría sin fin.
  usePreventRemove((paso > 0 || terminado) && !saliendo, () => {
    if (terminado) setSaliendo(true);
    else setPaso((previo) => previo - 1);
  });
  useEffect(() => {
    if (saliendo) router.replace("/login");
  }, [saliendo, router]);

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
        <View style={styles.resultado}>
          <View style={[styles.circulo, { backgroundColor: `${theme.accent}24` }]}>
            <CircleCheck size={32} color={theme.accent} />
          </View>
          <Text
            accessibilityLiveRegion="polite"
            accessibilityRole="alert"
            style={[styles.tituloResultado, { color: theme.text }]}
          >
            {t(`${k}.success.message`)}
          </Text>
          <Text style={[styles.textoResultado, { color: theme.textMuted }]}>
            {t(`${k}.success.next`, { email: v.correo.trim() })}
          </Text>
          <View style={styles.botonResultado}>
            <Boton alPresionar={() => setSaliendo(true)} etiqueta={t(`${k}.success.backToLogin`)} />
          </View>
        </View>
      </Pantalla>
    );
  }

  if (rol === null) {
    return (
      <Pantalla sinTeclado>
        <ScrollDeFormulario
          contentContainerStyle={styles.contenedorCentrado}
          style={{ backgroundColor: theme.inset }}
        >
          <EleccionDeRol
            alElegir={(opcion) => router.push({ pathname: "/registro", params: { rol: opcion } })}
          />
        </ScrollDeFormulario>
      </Pantalla>
    );
  }

  const opcionesLocalidad = [
    { id: SIN_LOCALIDAD, nombre: t(`${k}.fields.selectLocality`) },
    ...localidades.map((l) => ({ id: String(l.id_localidad), nombre: l.nombre_localidad })),
  ];
  const localidadElegida = v.localidadId !== SIN_LOCALIDAD;

  const selectorLocalidad = (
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
  );

  // ¿Qué? Los campos de cada paso. Los de «datos» y «cuenta» son los mismos de antes; solo cambia en qué pantalla se piden.
  const camposDeDatos = (
    <>
      <CampoDeTexto {...campo("nombre", t(`${k}.fields.firstName`), { max: NOMBRE_MAX_LENGTH })} />
      <CampoDeTexto
        {...campo("apellidos", t(`${k}.fields.lastName`), { max: APELLIDOS_MAX_LENGTH })}
      />
      <CampoDeTexto
        {...campo("telefono", t(`${k}.fields.phone`), { max: TELEFONO_MAX_LENGTH })}
        alCambiar={(texto) => poner("telefono", soloDigitos(texto).slice(0, TELEFONO_MAX_LENGTH))}
        keyboardType="phone-pad"
      />
      {rol === "reciclador" && (
        <>
          <Text accessibilityRole="header" style={[styles.seccion, { color: theme.text }]}>
            {t(`${k}.fields.operativeHeading`)}
          </Text>
          {selectorLocalidad}
          <CampoDeTexto
            alCambiar={setAsociacion}
            etiqueta={t(`${k}.fields.association`)}
            maxLength={ASOCIACION_MAX_LENGTH}
            placeholder={t(`${k}.fields.associationPlaceholder`)}
            valor={asociacion}
          />
        </>
      )}
    </>
  );

  const camposDelConjunto = (
    <>
      {selectorLocalidad}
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
  );

  const camposDeCuenta = (
    <>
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
      <RequisitosDeContrasena password={v.password} />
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
          <View
            style={[
              styles.cuadro,
              {
                backgroundColor: aceptaTerminos ? theme.accent : "transparent",
                borderColor: aceptaTerminos ? theme.accent : theme.textMuted,
              },
            ]}
          >
            {aceptaTerminos && <Check size={18} color={theme.onAccent} />}
          </View>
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
    </>
  );

  return (
    <Pantalla sinTeclado>
      <ScrollDeFormulario
        key={paso}
        contentContainerStyle={styles.contenedor}
        keyboardShouldPersistTaps="handled"
        style={{ backgroundColor: theme.inset }}
      >
        <Animated.View
          entering={sinMovimiento ? undefined : FadeIn.duration(Tiempos.desvanecido)}
          style={styles.paso}
        >
          <BarraDeAvance
            actual={paso + 1}
            texto={t(`${k}.steps.progress`, { actual: paso + 1, total: pasos.length })}
            titulo={t(`${k}.steps.${pasoActual}`)}
            total={pasos.length}
          />

          {pasoActual === "datos" && camposDeDatos}
          {pasoActual === "conjunto" && camposDelConjunto}
          {pasoActual === "cuenta" && camposDeCuenta}

          {esUltimo && !!error && (
            <Text accessibilityRole="alert" style={{ color: theme.error }}>
              {error}
            </Text>
          )}

          <View style={styles.botones}>
            {paso > 0 && (
              <Boton
                alPresionar={() => setPaso((previo) => previo - 1)}
                estilo={styles.botonDelPaso}
                etiqueta={t(`${k}.steps.back`)}
                variante="secundario"
              />
            )}
            {esUltimo ? (
              <Boton
                alPresionar={enviar}
                cargando={enviando}
                deshabilitado={!pasoListo || !aceptaTerminos}
                estilo={styles.botonDelPaso}
                etiqueta={t(`${k}.submit`)}
              />
            ) : (
              <Boton
                alPresionar={() => setPaso((previo) => previo + 1)}
                deshabilitado={!pasoListo}
                estilo={styles.botonDelPaso}
                etiqueta={t(`${k}.steps.next`)}
              />
            )}
          </View>
        </Animated.View>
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
  contenedorCentrado: { flexGrow: 1, padding: 20 },
  paso: { gap: 14 },
  botones: { flexDirection: "row", gap: Espacios.s },
  botonDelPaso: { flex: 1 },
  cuadro: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  resultado: {
    flex: 1,
    padding: Espacios.xl,
    alignItems: "center",
    justifyContent: "center",
    gap: Espacios.m,
  },
  circulo: {
    width: Medidas.circuloVacio,
    height: Medidas.circuloVacio,
    borderRadius: Radios.pildora,
    alignItems: "center",
    justifyContent: "center",
  },
  tituloResultado: { fontSize: 22, fontWeight: "700", textAlign: "center" },
  textoResultado: { fontSize: 16, textAlign: "center" },
  botonResultado: { alignSelf: "stretch", marginTop: Espacios.m },
  terminos: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  casilla: { minHeight: 44, minWidth: 44, alignItems: "center", justifyContent: "center" },
  textoTerminos: { flex: 1, fontSize: 15, lineHeight: 22, paddingTop: 10 },
});
