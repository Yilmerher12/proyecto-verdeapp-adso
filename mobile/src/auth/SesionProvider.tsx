import { createContext, use, useEffect, useMemo, useState, type ReactNode } from "react";

import { api, registrarAlExpirarSesion } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import { borrarTokens, guardarTokens, leerTokens, type Tokens } from "@/auth/tokens";

// ¿Qué? Los datos del usuario que devuelve GET /users/me. El tipo NO se escribe a mano: sale de
//       be/openapi.json (PerfilResponse), con `pnpm generate:api`.
// ¿Para qué? Si el backend cambia o quita un campo, `pnpm typecheck` falla aquí en vez de romper una pantalla.
// ¿Impacto? role_id: 1 Administrador del Sistema, 2 Residente, 3 Reciclador, 4 Administrador de Conjunto.
//           foto_perfil_url es la ruta ("/uploads/perfiles/...") o null si no hay foto.
export type Perfil = components["schemas"]["PerfilResponse"];

// ¿Qué? En qué punto está la sesión: "cargando" mientras se leen los tokens guardados al abrir la app.
type Estado = "cargando" | "sin-sesion" | "con-sesion";

type ValorSesion = {
  estado: Estado;
  perfil: Perfil | null;
  // ¿Qué? true cuando la sesión terminó sola (el token de renovación venció). El login muestra un aviso.
  sesionExpirada: boolean;
  iniciarSesion: (correo: string, password: string) => Promise<void>;
  cerrarSesion: () => Promise<void>;
  // ¿Qué? Vuelve a pedir el perfil al backend y actualiza el que ven todas las pantallas.
  // ¿Para qué? Después de editar el perfil (nombre, teléfono, foto), «Cuenta» y el encabezado deben mostrar
  //           lo nuevo sin cerrar sesión.
  recargarPerfil: () => Promise<void>;
};

const SesionContext = createContext<ValorSesion | null>(null);

async function pedirPerfil(): Promise<Perfil> {
  const { data } = await api.get<Perfil>("/api/v1/users/me");
  return data;
}

// ¿Qué? Mantiene el estado de la sesión y lo comparte con todas las pantallas.
// ¿Para qué? Es el equivalente de AuthContext.tsx de la web: al abrir la app lee los tokens guardados y,
//           si existen, pide el perfil; así el usuario no tiene que escribir su contraseña otra vez.
// ¿Impacto? Si no hay conexión al abrir la app, se muestra el login pero NO se borran los tokens: al
//           recuperar la red, el siguiente intento puede seguir con la misma sesión.
export function SesionProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado>("cargando");
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [sesionExpirada, setSesionExpirada] = useState(false);

  useEffect(() => {
    registrarAlExpirarSesion(() => {
      setPerfil(null);
      setSesionExpirada(true);
      setEstado("sin-sesion");
    });

    async function restaurarSesion() {
      try {
        if (await leerTokens()) {
          setPerfil(await pedirPerfil());
          setEstado("con-sesion");
          return;
        }
      } catch {
        // Sin conexión, o expo-secure-store no existe (en la web): se muestra el login.
      }
      setEstado((actual) => (actual === "cargando" ? "sin-sesion" : actual));
    }
    void restaurarSesion();

    return () => registrarAlExpirarSesion(null);
  }, []);

  const valor = useMemo<ValorSesion>(
    () => ({
      estado,
      perfil,
      sesionExpirada,
      // ¿Qué? Entra con correo y contraseña: guarda los dos tokens, pide el perfil y marca la sesión activa.
      // ¿Impacto? Si falla el perfil después de guardar los tokens, se borran: no queda una sesión a medias.
      iniciarSesion: async (correo, password) => {
        const { data } = await api.post<Tokens>("/api/v1/auth/login", {
          correo_electronico: correo,
          password,
        });
        await guardarTokens(data);
        try {
          setPerfil(await pedirPerfil());
        } catch (error) {
          await borrarTokens();
          throw error;
        }
        setSesionExpirada(false);
        setEstado("con-sesion");
      },
      // ¿Qué? Cierra la sesión: avisa al backend para que revoque los tokens y borra los del teléfono.
      // ¿Para qué? Revocar evita que alguien que copie el token de renovación pueda seguir usándolo.
      // ¿Impacto? La sesión SIEMPRE se cierra en el teléfono, aunque el aviso al backend falle (sin red
      //           o con el token de acceso vencido, caso en el que /auth/logout responde 401 y el token de
      //           renovación sigue válido hasta que venza solo, a los 7 días). La web hace lo mismo.
      cerrarSesion: async () => {
        const tokens = await leerTokens();
        try {
          if (tokens) {
            await api.post("/api/v1/auth/logout", { refresh_token: tokens.refresh_token });
          }
        } catch {
          // Se ignora a propósito: ver arriba.
        }
        await borrarTokens();
        setPerfil(null);
        setSesionExpirada(false);
        setEstado("sin-sesion");
      },
      recargarPerfil: async () => {
        setPerfil(await pedirPerfil());
      },
    }),
    [estado, perfil, sesionExpirada],
  );

  return <SesionContext value={valor}>{children}</SesionContext>;
}

export function useSesion(): ValorSesion {
  const valor = use(SesionContext);
  if (!valor) throw new Error("useSesion debe usarse dentro de SesionProvider");
  return valor;
}
