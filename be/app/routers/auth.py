"""
Módulo: routers/auth.py
"""
from fastapi import APIRouter, BackgroundTasks, Depends, Header, Request, Response, status, HTTPException
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from app.config import settings
from app.dependencies import get_current_user, get_db, http_bearer, obtener_token_de_la_peticion
from app.utils.limiter import limiter
from app.utils.security import hash_password, verify_password
from app.utils.audit_log import log_logout, log_password_cambiada, log_registro_solicitado
from app.models.usuario import Usuario
from app.schemas.user import (
    ChangePasswordRequest,
    ForgotPasswordRequest,
    LogoutRequest,
    MessageResponse,
    RefreshTokenRequest,
    ResetPasswordRequest,
    TokenResponse,
    UserCreate,
    UserLogin,
    VerifyEmailRequest,
)
from app.services import auth_service

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])

# ¿Qué? Nombre y ruta de las dos cookies de sesión — un solo lugar para
#       no repetir el string en cada endpoint que las crea o las borra.
_COOKIE_ACCESS = "access_token"
_COOKIE_REFRESH = "refresh_token"
_COOKIE_PATH = "/"

# ¿Qué? Issue #403 (CN-063): el navegador solo manda el refresh_token a las direcciones que
#       empiezan por esta ruta (/api/v1/auth: /refresh y /logout, los únicos que lo leen).
# ¿Para qué? Dura 7 días y es la cookie más valiosa: antes viajaba en CADA petición al
#           backend aunque nadie la usara. El access_token sigue en "/" porque todos
#           los endpoints lo necesitan.
# ¿Impacto? Si algún día otro endpoint necesita el refresh_token, debe colgar de este
#           prefijo (o hay que ampliar la ruta aquí).
_COOKIE_REFRESH_PATH = router.prefix


def _es_cliente_movil(x_client: str | None) -> bool:
    """Dice si la petición viene de la app móvil.

    ¿Qué? La app agrega la cabecera "X-Client: mobile" en login y refresh; el navegador nunca la manda.
    ¿Para qué? Un celular no tiene cookies automáticas: necesita los tokens en el cuerpo de la
              respuesta para guardarlos él mismo en el almacenamiento cifrado del teléfono.
    ¿Impacto? Solo con esta cabecera el cuerpo lleva los tokens. A la web nunca se le entregan ahí:
              un script malicioso (XSS) podría leerlos y httpOnly dejaría de servir.
    """
    return x_client is not None and x_client.lower() == "mobile"


def _fijar_cookies_de_sesion(response: Response, tokens: TokenResponse) -> None:
    """Guarda el access y el refresh token como cookies httpOnly en la respuesta.

    ¿Qué? RNF-001.9: en vez de devolver los tokens en el cuerpo JSON (donde
          cualquier script de la página podría leerlos), se mandan en la
          cabecera Set-Cookie con la marca httpOnly — el navegador los
          guarda solo, y ningún JavaScript, ni siquiera el de VerdeApp,
          puede acceder a su valor.
    ¿Para qué? Cerrar la puerta a que un ataque XSS (inyección de código
              malicioso en el frontend) se robe el token de sesión.
    ¿Impacto? "secure" se apaga solo en desarrollo — en desarrollo local
              la app corre sobre http:// sin TLS, y una cookie "Secure"
              jamás se envía por una conexión sin cifrar, lo que rompería
              el login en las máquinas del equipo. "samesite=strict" es la
              mitigación contra CSRF que reemplaza a la protección natural
              que daba el header Authorization (ver RNF-001.9): el
              navegador nunca manda esta cookie en una petición que se
              origine desde otro sitio. La condición falla cerrado (issue
              #371): cualquier entorno que no sea "development" lleva
              "Secure", incluso uno nuevo que se agregue en el futuro.
    """
    secure = settings.ENVIRONMENT != "development"
    response.set_cookie(
        key=_COOKIE_ACCESS,
        value=tokens.access_token,
        httponly=True,
        secure=secure,
        samesite="strict",
        path=_COOKIE_PATH,
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )
    response.set_cookie(
        key=_COOKIE_REFRESH,
        value=tokens.refresh_token,
        httponly=True,
        secure=secure,
        samesite="strict",
        path=_COOKIE_REFRESH_PATH,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60,
    )
    # ¿Qué? Borra la cookie refresh_token de antes del issue #403, la de ruta "/".
    # ¿Para qué? Un navegador que ya la tenía conserva las dos con el mismo nombre, y el
    #           servidor lee la última que llega, que sería la vieja y ya gastada.
    # ¿Impacto? Se puede quitar cuando ya no quede ninguna sesión de antes del cambio
    #           (el refresh token dura 7 días).
    response.delete_cookie(_COOKIE_REFRESH, path=_COOKIE_PATH)


def _borrar_cookies_de_sesion(response: Response) -> None:
    """Le dice al navegador que elimine ambas cookies de sesión (logout)."""
    response.delete_cookie(_COOKIE_ACCESS, path=_COOKIE_PATH)
    response.delete_cookie(_COOKIE_REFRESH, path=_COOKIE_REFRESH_PATH)
    # Issue #403: también la de antes del cambio, que tenía ruta "/" (ver _fijar_cookies_de_sesion).
    response.delete_cookie(_COOKIE_REFRESH, path=_COOKIE_PATH)

@router.post("/register", response_model=MessageResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")
def register(
    request: Request, user_data: UserCreate, background_tasks: BackgroundTasks, db: Session = Depends(get_db)
):
    # ¿Qué? Issue #373 (CN-026): solo un mensaje, igual se haya creado la
    #       cuenta o el correo ya tuviera una. Antes devolvía los datos del
    #       usuario nuevo (con su id), y eso por sí solo delataba cuál de
    #       los dos casos ocurrió.
    auth_service.register_user(db=db, user_data=user_data, background_tasks=background_tasks)
    log_registro_solicitado(user_data.correo_electronico)
    return MessageResponse(message="Registro recibido. Revisa tu correo para activar tu cuenta.")

@router.post("/login", response_model=MessageResponse | TokenResponse)
@limiter.limit("10/minute")
def login(
    request: Request,
    response: Response,
    login_data: UserLogin,
    db: Session = Depends(get_db),
    x_client: str | None = Header(default=None),
):
    # ¿Qué? RNF-001.9: los tokens ya no viajan en el cuerpo de la respuesta
    #       — se guardan como cookies httpOnly, invisibles para JavaScript.
    #       Única excepción: la app móvil (cabecera X-Client: mobile), que no
    #       tiene cookies automáticas y los recibe en el cuerpo.
    # ¿Para qué? El frontend, justo después de este login, llama a
    #           GET /users/me (la cookie ya viaja sola) para obtener los
    #           datos del usuario — nunca necesitó leer el token en sí.
    # ¿Impacto? Las cookies se fijan igual para ambos clientes: la app las ignora.
    tokens = auth_service.login_user(db=db, login_data=login_data)
    _fijar_cookies_de_sesion(response, tokens)
    if _es_cliente_movil(x_client):
        return tokens
    return MessageResponse(message="Sesión iniciada correctamente")

@router.post("/refresh", response_model=MessageResponse | TokenResponse)
# ¿Qué? Issue #310 (CN-013): límite más holgado que el de login porque es
#       uso normal de la sesión, pero sin permitir miles de peticiones.
@limiter.limit("30/minute")
def refresh_token(
    request: Request,
    response: Response,
    token_data: RefreshTokenRequest | None = None,
    db: Session = Depends(get_db),
    x_client: str | None = Header(default=None),
):
    # ¿Qué? El refresh token real de VerdeApp llega por la cookie httpOnly;
    #       el cuerpo (token_data) queda como vía alterna para pruebas
    #       automáticas y herramientas externas, igual que el header
    #       Authorization en get_current_user.
    # ¿Para qué? La app móvil (X-Client: mobile) manda el token en el cuerpo y
    #           recibe el par nuevo también en el cuerpo. En ese modo la
    #           cookie se ignora a propósito.
    # ¿Impacto? Si con la cabecera móvil se leyera la cookie, un script
    #           malicioso (XSS) podría llamar a este endpoint, dejar que el
    #           navegador adjunte la cookie y leer los tokens de la
    #           respuesta: httpOnly no serviría de nada.
    es_movil = _es_cliente_movil(x_client)
    refresh_token_value = (token_data.refresh_token if token_data else None) or (
        None if es_movil else request.cookies.get(_COOKIE_REFRESH)
    )
    if not refresh_token_value:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No hay una sesión activa para renovar. Inicia sesión de nuevo.",
        )
    tokens = auth_service.refresh_access_token(db=db, refresh_token=refresh_token_value)
    _fijar_cookies_de_sesion(response, tokens)
    if es_movil:
        return tokens
    return MessageResponse(message="Sesión renovada correctamente")

@router.post("/logout", response_model=MessageResponse)
def logout(
    request: Request,
    response: Response,
    logout_data: LogoutRequest | None = None,
    credentials: HTTPAuthorizationCredentials | None = Depends(http_bearer),
    current_user: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # ¿Qué? HU-008/RQF-007 (RN-001): logout real en el servidor, no solo en
    #       el navegador — revoca el access token y el refresh token de la
    #       misma sesión, y le pide al navegador que borre ambas cookies.
    # ¿Para qué? Depends(get_current_user) ya exige un access token válido
    #           y activo para poder llegar aquí — no tendría sentido dejar
    #           "cerrar sesión" a alguien que ni siquiera tiene una sesión
    #           vigente. Ese mismo Depends ya validó el token (cookie o
    #           header), así que aquí solo hace falta recuperar su valor
    #           crudo para poder revocarlo por su "jti".
    # ¿Impacto? current_user no se usa directamente más allá de obligar a
    #           que el token sea válido antes de revocarlo.
    # ¿Qué? Depends(get_current_user) ya exigió y validó un token antes de
    #       llegar aquí, así que access_token_value nunca debería ser None
    #       — pero se revisa igual en vez de forzar el tipo con un "cast",
    #       por si algún día cambia el orden de las dependencias.
    access_token_value = obtener_token_de_la_peticion(request, credentials)
    if not access_token_value:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No se pudo identificar la sesión a cerrar.",
        )
    refresh_token_value = (
        logout_data.refresh_token if logout_data else None
    ) or request.cookies.get(_COOKIE_REFRESH)

    auth_service.logout_user(
        db=db,
        access_token=access_token_value,
        refresh_token=refresh_token_value,
    )
    _borrar_cookies_de_sesion(response)
    log_logout(current_user.correo_electronico)
    return MessageResponse(message="Sesión cerrada correctamente")

@router.post("/change-password", response_model=MessageResponse | TokenResponse)
# ¿Qué? Issue #310 (CN-013): sin límite, alguien con una sesión robada podía
#       probar miles de "contraseñas actuales" por minuto hasta acertar y
#       quedarse con la cuenta. "request" lo exige slowapi para saber la IP.
@limiter.limit("5/minute")
def change_password(
    request: Request,
    response: Response,
    password_data: ChangePasswordRequest,
    current_user: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db),
    x_client: str | None = Header(default=None),
):
    # ¿Qué? Antes esta función llamaba a bcrypt directamente, en vez de usar
    #       hash_password()/verify_password() de app/utils/security.py — el
    #       mismo hashing terminaba con dos implementaciones distintas en el
    #       proyecto. Unificado para que solo exista un lugar que sabe cómo
    #       se hashean las contraseñas (ver patrones-arquitectonicos.md).
    if not verify_password(password_data.current_password, current_user.password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La contraseña actual ingresada es incorrecta."
        )

    current_user.password = hash_password(password_data.new_password)
    # ¿Qué? Issue #308 (CN-010): subir la versión invalida TODAS las
    #       sesiones abiertas de la cuenta, incluida la actual...
    current_user.version_sesion += 1
    db.commit()
    # ¿Qué? ...por eso quien hizo el cambio recibe cookies nuevas con la
    #       versión ya actualizada.
    # ¿Para qué? Sin esto, su siguiente petición daría 401 y axios.ts lo
    #           mandaría al login con "tu sesión expiró", justo después de
    #           ver "contraseña actualizada".
    # ¿Impacto? Se cierran las demás sesiones (otro navegador, otro
    #           dispositivo); la de quien cambió la contraseña continúa.
    # ¿Qué? La app móvil (X-Client: mobile) no lee cookies: recibe los tokens
    #       nuevos también en el cuerpo, igual que en login y refresh.
    # ¿Para qué? Sin ellos la app se quedaría con los tokens anteriores, que
    #           ya no sirven, y su siguiente petición la sacaría al login.
    # ¿Impacto? Sigue exigiendo la contraseña actual, así que un script
    #           malicioso (XSS) no puede aprovechar la cabecera: la web nunca
    #           la manda y, sin esa contraseña, el endpoint responde 400.
    tokens = auth_service.emitir_tokens(current_user)
    _fijar_cookies_de_sesion(response, tokens)

    log_password_cambiada(current_user.correo_electronico)
    if _es_cliente_movil(x_client):
        return tokens
    return MessageResponse(message="Contraseña actualizada exitosamente")

@router.post("/forgot-password", response_model=MessageResponse)
@limiter.limit("5/minute")
def forgot_password(
    request: Request,
    request_data: ForgotPasswordRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    auth_service.request_password_reset(db=db, email=request_data.email, background_tasks=background_tasks)
    return MessageResponse(message="Si el email está registrado, recibirás un enlace de recuperación")

@router.post("/reset-password", response_model=MessageResponse)
# ¿Qué? Issue #310 (CN-013): mismo límite que /forgot-password — sin él se
#       podían probar tokens de recuperación al azar sin freno.
@limiter.limit("5/minute")
def reset_password(request: Request, reset_data: ResetPasswordRequest, db: Session = Depends(get_db)):
    auth_service.reset_password(db=db, reset_data=reset_data)
    return MessageResponse(message="Contraseña restablecida exitosamente")

@router.post("/verify-email", response_model=MessageResponse)
# ¿Qué? Issue #310 (CN-013): mismo motivo que /reset-password.
@limiter.limit("5/minute")
def verify_email(request: Request, request_data: VerifyEmailRequest, db: Session = Depends(get_db)):
    auth_service.verify_email(db=db, token=request_data.token)
    return MessageResponse(message="Email verificado exitosamente. Ya puedes iniciar sesión.")