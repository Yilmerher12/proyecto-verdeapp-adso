/**
 * Archivo: App.tsx
 * Descripción: Enrutador maestro y control de acceso basado en roles para VerdeApp.
 * ¿Para qué? Aislar los módulos de los Dashboards cumpliendo con la rúbrica del SENA.
 */
import { useState } from "react";
import { createBrowserRouter, RouterProvider, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { RoleGuard } from "@/components/RoleGuard";
import { AppShell } from "@/components/layout/AppShell";
import { ServerErrorBanner } from "@/components/ui/ServerErrorBanner";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useAuth } from "@/hooks/useAuth";
import { RoleId } from "@/types/auth";

// Vistas públicas y de acceso
import { LoginPage } from "@/pages/LoginPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { ForgotPasswordPage } from "@/pages/ForgotPasswordPage";
import { ResetPasswordPage } from "@/pages/ResetPasswordPage";
import { VerifyEmailPage } from "@/pages/VerifyEmailPage";
import { LandingPage } from "@/pages/LandingPage";
import { AceptarInvitacionPage } from "@/pages/AceptarInvitacionPage";

// ¿Qué? Páginas-ruta legales nuevas: cada documento legal y el contacto
//       tienen su propia URL, mostrada como modal sobre el Landing —
//       mismo patrón que ya usan LoginPage y RegisterPage.
import { TerminosModalPage } from "@/pages/TerminosModalPage";
import { PrivacidadModalPage } from "@/pages/PrivacidadModalPage";
import { CookiesModalPage } from "@/pages/CookiesModalPage";
import { ContactoModalPage } from "@/pages/ContactoModalPage";
// Dashboards Especializados por Rol
import { ResidenteDashboard } from "@/pages/dashboards/ResidenteDashboard";
import { RecicladorDashboard } from "@/pages/dashboards/RecicladorDashboard";
import { AdminDashboard } from "@/pages/dashboards/AdminDashboard";
import { AdminConjuntoDashboard } from "@/pages/dashboards/AdminConjuntoDashboard";
import { ChangePasswordPage } from "@/pages/ChangePasswordPage";
import { ProfilePage } from "@/pages/ProfilePage";
import { DirectorioPage } from "@/pages/DirectorioPage";
import { CatalogoEducativoPage } from "@/pages/CatalogoEducativoPage";
import { CategoriaEducativaPage } from "@/pages/CategoriaEducativaPage";
import { QuizLeccionPage } from "@/pages/QuizLeccionPage";
import { LeccionEducativaPage } from "@/pages/LeccionEducativaPage";
import { AdminModuloFormPage } from "@/pages/AdminModuloFormPage";
import { AdminContenidoEducativoPage } from "@/pages/AdminContenidoEducativoPage";
import { AdminCalificacionesPage } from "@/pages/AdminCalificacionesPage";
import { AdminPuntosAcopioPage } from "@/pages/AdminPuntosAcopioPage";
import { AdminConjuntoComunicadosPage } from "@/pages/AdminConjuntoComunicadosPage";
import { AdminConjuntoAgendaPage } from "@/pages/AdminConjuntoAgendaPage";
import { AdminConjuntoDesempenoPage } from "@/pages/AdminConjuntoDesempenoPage";
import { ComunicadosFeedPage } from "@/pages/ComunicadosFeedPage";
import { AdminNovedadesPage } from "@/pages/AdminNovedadesPage";
import { AdminSolicitudesPage } from "@/pages/AdminSolicitudesPage";
import { NovedadesFeedPage } from "@/pages/NovedadesFeedPage";

interface CustomUser {
  role_id?: RoleId;
  id_rol?: RoleId;
  [key: string]: unknown;
}

function DashboardRedirect() {
  const { user } = useAuth();

  const typedUser = user as CustomUser | null;
  const userRole = typedUser?.role_id || typedUser?.id_rol;

  if (userRole === RoleId.ADMIN_SISTEMA) return <Navigate to="/dashboard/admin" replace />;
  if (userRole === RoleId.RECICLADOR) return <Navigate to="/dashboard/reciclador" replace />;
  if (userRole === RoleId.ADMIN_CONJUNTO)
    return <Navigate to="/dashboard/admin-conjunto" replace />;
  return <Navigate to="/dashboard/residente" replace />;
}

function Aplicacion() {
  return (
    <AuthProvider>
      <ServerErrorBanner />
      {/* ¿Qué? ErrorBoundary externo alrededor de todas las rutas.
            ¿Para qué? Atrapa los errores de las páginas públicas (landing,
                       login...) y los del propio AppShell, que no quedan
                       dentro del ErrorBoundary interno de AppShell (issue #378).
            ¿Impacto? Sin él, esos errores seguirían dejando la app en blanco. */}
      <ErrorBoundary>
        <Routes>
          {/* 🔓 Rutas públicas base */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/aceptar-invitacion" element={<AceptarInvitacionPage />} />

          {/* 🔓 Rutas legales — cada una abre su modal sobre el Landing */}
          <Route path="/terminos-de-uso" element={<TerminosModalPage />} />
          <Route path="/privacidad" element={<PrivacidadModalPage />} />
          <Route path="/politica-cookies" element={<CookiesModalPage />} />
          <Route path="/contacto" element={<ContactoModalPage />} />

          {/* 🔒 Rutas Protegidas y Segregadas por Rol de Usuario */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardRedirect />
              </ProtectedRoute>
            }
          />

          <Route
            path="/dashboard/residente"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={[RoleId.RESIDENTE]}>
                  <AppShell>
                    <ResidenteDashboard />
                  </AppShell>
                </RoleGuard>
              </ProtectedRoute>
            }
          />

          <Route
            path="/dashboard/reciclador"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={[RoleId.RECICLADOR]}>
                  <AppShell>
                    <RecicladorDashboard />
                  </AppShell>
                </RoleGuard>
              </ProtectedRoute>
            }
          />

          <Route
            path="/dashboard/admin"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={[RoleId.ADMIN_SISTEMA]}>
                  <AppShell>
                    <AdminDashboard />
                  </AppShell>
                </RoleGuard>
              </ProtectedRoute>
            }
          />

          <Route
            path="/dashboard/admin-conjunto"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={[RoleId.ADMIN_CONJUNTO]}>
                  <AppShell>
                    <AdminConjuntoDashboard />
                  </AppShell>
                </RoleGuard>
              </ProtectedRoute>
            }
          />

          <Route
            path="/change-password"
            element={
              <ProtectedRoute>
                <AppShell>
                  <ChangePasswordPage />
                </AppShell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <AppShell>
                  <ProfilePage />
                </AppShell>
              </ProtectedRoute>
            }
          />

          {/* Directorio — Residente (tabs: recicladores + puntos de acopio) */}
          <Route
            path="/directorio"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={[RoleId.RESIDENTE]}>
                  <AppShell>
                    <DirectorioPage />
                  </AppShell>
                </RoleGuard>
              </ProtectedRoute>
            }
          />

          {/* Puntos de acopio — Reciclador (solo puntos de acopio) */}
          <Route
            path="/puntos-acopio"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={[RoleId.RECICLADOR]}>
                  <AppShell>
                    <DirectorioPage soloAcopio />
                  </AppShell>
                </RoleGuard>
              </ProtectedRoute>
            }
          />

          {/* Catálogo educativo — Residente (solo lectura, RQF-004/HU-005) */}
          <Route
            path="/catalogo-educativo"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={[RoleId.RESIDENTE]}>
                  <AppShell>
                    <CatalogoEducativoPage />
                  </AppShell>
                </RoleGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/catalogo-educativo/leccion/:id"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={[RoleId.RESIDENTE]}>
                  <AppShell>
                    <LeccionEducativaPage />
                  </AppShell>
                </RoleGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/catalogo-educativo/leccion/:id/quiz"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={[RoleId.RESIDENTE]}>
                  <AppShell>
                    <QuizLeccionPage />
                  </AppShell>
                </RoleGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/catalogo-educativo/:categoria"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={[RoleId.RESIDENTE]}>
                  <AppShell>
                    <CategoriaEducativaPage />
                  </AppShell>
                </RoleGuard>
              </ProtectedRoute>
            }
          />

          {/* Gestión de contenido educativo — Admin Sistema (RQF-010) */}
          <Route
            path="/admin/contenido-educativo"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={[RoleId.ADMIN_SISTEMA]}>
                  <AppShell>
                    <AdminContenidoEducativoPage />
                  </AppShell>
                </RoleGuard>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/contenido-educativo/nuevo"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={[RoleId.ADMIN_SISTEMA]}>
                  <AppShell>
                    <AdminModuloFormPage />
                  </AppShell>
                </RoleGuard>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/contenido-educativo/:id/editar"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={[RoleId.ADMIN_SISTEMA]}>
                  <AppShell>
                    <AdminModuloFormPage />
                  </AppShell>
                </RoleGuard>
              </ProtectedRoute>
            }
          />

          {/* Calificaciones por conjunto — Admin Sistema (RQF-009) */}
          <Route
            path="/admin/calificaciones"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={[RoleId.ADMIN_SISTEMA]}>
                  <AppShell>
                    <AdminCalificacionesPage />
                  </AppShell>
                </RoleGuard>
              </ProtectedRoute>
            }
          />

          {/* Gestión de puntos de acopio — Admin Sistema (RQF-011) */}
          <Route
            path="/admin/puntos-acopio"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={[RoleId.ADMIN_SISTEMA]}>
                  <AppShell>
                    <AdminPuntosAcopioPage />
                  </AppShell>
                </RoleGuard>
              </ProtectedRoute>
            }
          />

          {/* Comunicados del conjunto — Admin Conjunto gestiona (RQF-014) */}
          <Route
            path="/admin-conjunto/comunicados"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={[RoleId.ADMIN_CONJUNTO]}>
                  <AppShell>
                    <AdminConjuntoComunicadosPage />
                  </AppShell>
                </RoleGuard>
              </ProtectedRoute>
            }
          />

          {/* Agenda del comité — privada del Admin de Conjunto (RQF-020) */}
          <Route
            path="/admin-conjunto/agenda"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={[RoleId.ADMIN_CONJUNTO]}>
                  <AppShell>
                    <AdminConjuntoAgendaPage />
                  </AppShell>
                </RoleGuard>
              </ProtectedRoute>
            }
          />

          {/* Desempeño semanal del conjunto — Admin de Conjunto (RQF-009, HU-052) */}
          <Route
            path="/admin-conjunto/desempeno"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={[RoleId.ADMIN_CONJUNTO]}>
                  <AppShell>
                    <AdminConjuntoDesempenoPage />
                  </AppShell>
                </RoleGuard>
              </ProtectedRoute>
            }
          />

          {/* Comunicados del conjunto — Residente/Reciclador ven el feed (RQF-014) */}
          <Route
            path="/comunicados"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={[RoleId.RESIDENTE, RoleId.RECICLADOR]}>
                  <AppShell>
                    <ComunicadosFeedPage />
                  </AppShell>
                </RoleGuard>
              </ProtectedRoute>
            }
          />

          {/* Solicitudes (soporte técnico y desvinculaciones) — Admin Sistema (issue #596) */}
          <Route
            path="/admin/solicitudes"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={[RoleId.ADMIN_SISTEMA]}>
                  <AppShell>
                    <AdminSolicitudesPage />
                  </AppShell>
                </RoleGuard>
              </ProtectedRoute>
            }
          />

          {/* Novedades de la plataforma — Admin Sistema gestiona (RQF-015) */}
          <Route
            path="/admin/novedades"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={[RoleId.ADMIN_SISTEMA]}>
                  <AppShell>
                    <AdminNovedadesPage />
                  </AppShell>
                </RoleGuard>
              </ProtectedRoute>
            }
          />

          {/* Novedades de la plataforma — Residente/Reciclador/Admin Conjunto ven el feed (RQF-015) */}
          <Route
            path="/novedades"
            element={
              <ProtectedRoute>
                <RoleGuard
                  allowedRoles={[RoleId.RESIDENTE, RoleId.RECICLADOR, RoleId.ADMIN_CONJUNTO]}
                >
                  <AppShell>
                    <NovedadesFeedPage />
                  </AppShell>
                </RoleGuard>
              </ProtectedRoute>
            }
          />

          {/* Catch-all global */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </ErrorBoundary>
    </AuthProvider>
  );
}

// ¿Qué? Un enrutador "con datos" con una sola ruta comodín; las rutas reales siguen en <Routes>, dentro de Aplicacion.
// ¿Para qué? Solo este tipo de enrutador permite useBlocker: preguntar antes de salir de un formulario con cambios,
//            incluida la flecha «atrás» del navegador.
// ¿Impacto? Con <BrowserRouter> el formulario de módulo perdería los cambios sin avisar.
function App() {
  const [router] = useState(() => createBrowserRouter([{ path: "*", element: <Aplicacion /> }]));
  return <RouterProvider router={router} />;
}

export default App;
