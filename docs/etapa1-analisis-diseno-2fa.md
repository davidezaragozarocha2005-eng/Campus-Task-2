# Etapa 1 — Análisis y Diseño: Autenticación en Dos Pasos (2FA)

## 1. Descripción del flujo lógico de sesión y seguridad

El sistema **Campus Task** implementa un modelo de autenticación en dos factores (2FA) basado en **Firebase Authentication** (Primer Factor) y un **código temporal OTP de 6 dígitos por correo mediante EmailJS** (Segundo Factor), gestionado por `AppViewModel.js` y `twoFactorService.js`:

1. **Primer Factor (Identidad — Registro / Login):**
   - El usuario ingresa correo institucional (`@`) y contraseña (mínimo 6 caracteres). En modo registro, si elige un rol distinto a `Estudiante`, debe ingresar el código institucional (`CAMPUS-2026` en modo demo).
   - Si las credenciales son válidas (`firebaseAuthApi.login` o `register`), el sistema **no otorga acceso inmediato** al panel principal: crea un **estado intermedio** `state.pending2FA = { user }` manteniendo `state.user = null`.

2. **Generación del Segundo Factor (OTP de 6 dígitos):**
   - `twoFactorService.sendChallengeEmail(user)` genera un código aleatorio de 6 dígitos (`100000`–`999999`), registra su expiración (`OTP_TTL_MS = 5 minutos`) e inicializa `attempts = 0` (`MAX_2FA_ATTEMPTS = 5`).
   - El código se envía al correo del usuario a través de la API de EmailJS.

3. **Validación, errores e intentos de evasión:**
   - **Código incorrecto:** Incrementa el contador de intentos y muestra los intentos restantes. Al alcanzar **5 intentos fallidos**, invalida el desafío (`activeChallenge = null`) y exige solicitar un nuevo código.
   - **Código expirado:** Si `Date.now() > activeChallenge.expiresAt`, se invalida el desafío y se solicita reenvío.
   - **Reutilización de código:** Al validarse correctamente, `activeChallenge` se limpia (`null`) de inmediato y se emite un token de sesión verificado (`2fa_<uuid>`) con `twoFactorVerified: true`. Reenviar o reingresar el mismo código falla.
   - **Evasión de rutas protegidas:** Tanto `AppViewModel.navigate()` como `main.js` (`render()`) y la lectura inicial de `localStorage` (`isSessionVerified()`) exigen `user.twoFactorVerified === true` y un `sessionToken` con prefijo `2fa_`. Cualquier intento de acceder a `#feed`, `/feed`, `create`, `detail`, `messages` o `profile` antes de completar el paso 2 redirige automáticamente a `login`.

---

## 2. Diagrama de flujo del proceso 2FA

```mermaid
flowchart TD
    A["Inicio: Usuario entra a Campus Task"] --> B{"Tiene sesion verificada 2FA en localStorage?"}
    B -- "Si" --> C["Renderizar Panel Principal (Feed)"]
    B -- "No" --> D["Pantalla Login / Registro (Factor 1)"]
    D --> E["Ingresa correo y password"]
    E --> F{"Credenciales validas en Firebase?"}
    F -- "No" --> G["Mostrar error y permanecer en Login"]
    F -- "Si" --> H["Crear estado intermedio pending2FA"]
    H --> I["Generar OTP 6 digitos (TTL 5 min) y enviar por EmailJS"]
    I --> J["Mostrar Pantalla Verificacion 2FA"]
    J --> K{"Intenta navegar directo a ruta protegida?"}
    K -- "Si" --> L["Bloqueo en AppViewModel.navigate y main.js -> Redirigir a Login"]
    J --> M["Usuario ingresa codigo de 6 digitos"]
    M --> N{"Formato valido y desafio activo?"}
    N -- "No" --> J
    N -- "Si" --> O{"Codigo expirado (> 5 min)?"}
    O -- "Si" --> P["Invalidar desafio y pedir Reenviar codigo"]
    O -- "No" --> Q{"Codigo coincide?"}
    Q -- "No" --> R{"Supero 5 intentos?"}
    R -- "Si" --> P
    R -- "No" --> J
    Q -- "Si" --> S["Limpiar activeChallenge (uso unico) y emitir token 2fa_"]
    S --> T["Guardar usuario con twoFactorVerified = true"]
    T --> C
```

---

## 3. Diagrama de secuencia (Factor 1 + Factor 2 + Bloqueo)

```mermaid
sequenceDiagram
    actor U as Usuario
    participant UI as LoginScreen / main.js
    participant VM as AppViewModel
    participant FB as Firebase Auth
    participant OTP as twoFactorService
    participant EJS as EmailJS API

    U->>UI: Ingresa correo y password
    UI->>VM: login(credenciales)
    VM->>FB: signInWithEmailAndPassword / createUser
    FB-->>VM: Identidad confirmada (Factor 1)
    VM->>OTP: sendChallengeEmail(user)
    OTP->>OTP: Genera codigo 6 digitos (expira en 5m, 0/5 intentos)
    OTP->>EJS: POST /api/v1.0/email/send
    EJS-->>OTP: 200 OK
    VM-->>UI: state.pending2FA = user, state.user = null
    UI-->>U: Muestra formulario de Verificacion 2FA

    Note over U,VM: Si intenta acceder a #feed o navigate("feed"), isSessionVerified() = false -> bloqueado

    U->>UI: Ingresa codigo OTP de 6 digitos
    UI->>VM: verify2FA(code)
    VM->>OTP: verifyCode(code)
    OTP->>OTP: Valida formato, vigencia, intentos y coincidencia
    OTP->>OTP: activeChallenge = null (evita reutilizacion)
    OTP-->>VM: verified = true, token = "2fa_..."
    VM->>VM: user.twoFactorVerified = true y guarda en cacheStorage
    VM->>UI: navigate("feed")
    UI-->>U: Renderiza Panel Principal (Feed)
```

---

## 4. Bocetos (Wireframes) de pantallas

### 4.1 Pantalla de Login / Registro (Factor 1)

```text
+-----------------------------------------------------------------------+
| [Logo] Campus Task                                       (● En linea) |
+-----------------------------------------------------------------------+
|                                                                       |
|                   +-------------------------------+                   |
|                   |            [Logo]             |                   |
|                   |          Campus Task          |                   |
|                   |  Economia colaborativa local  |                   |
|                   |                             |                   |
|                   | [ Iniciar sesion | Crear cta ]|                   |
|                   |                             |                   |
|                   | Correo institucional          |                   |
|                   | [ nombre@my.uvm.edu.mx      ] |                   |
|                   |                             |                   |
|                   | Contrasena                    |                   |
|                   | [ •••••••••••               ] |                   |
|                   |                             |                   |
|                   | [         Ingresar          ] |                   |
|                   +-------------------------------+                   |
|                                                                       |
+-----------------------------------------------------------------------+
```

### 4.2 Pantalla de Verificación 2FA (Estado Intermedio `pending2FA`)

```text
+-----------------------------------------------------------------------+
| [Logo] Campus Task                                       (● En linea) |
+-----------------------------------------------------------------------+
|                                                                       |
|                   +-------------------------------+                   |
|                   |            [Logo]             |                   |
|                   |   Verificacion en 2 Pasos     |                   |
|                   |                               |                   |
|                   | Enviamos un codigo de 6       |                   |
|                   | digitos a usuario@my.uvm.mx   |                   |
|                   |                               |                   |
|                   | Codigo de seguridad           |                   |
|                   | [     0  0  0  0  0  0      ] |                   |
|                   |                               |                   |
|                   | [    Verificar y entrar     ] |                   |
|                   | [      Reenviar codigo      ] |                   |
|                   | [          Volver           ] |                   |
|                   +-------------------------------+                   |
|                                                                       |
+-----------------------------------------------------------------------+
```

### 4.3 Panel Principal (Feed protegido post-2FA)

```text
+-----------------------------------------------------------------------+
| [Logo] Campus Task                                       (● En linea) |
+-------------------+---------------------------------------------------+
| [Inicio] (activo) | Filtros: [Todas] [Tarea] [Evento] [Obj.] [Aviso]  |
| [Publicar]        |---------------------------------------------------|
| [Mensajes] (1)    | +-----------------------+ +---------------------+ |
| [Perfil]          | | Daniela Flores  $45   | | David Zaragoza Free | |
|                   | | Edificio B · Hoy      | | Biblioteca · Hoy    | |
|                   | | [♥ 3] [💬 1] [🚩]     | | [♥ 7] [💬 1] [🚩]   | |
|                   | | [Tarea] Impresiones   | | [Obj.] Credencial   | |
|                   | | Disponible [Ver ->]   | | Disponible [Ver ->] | |
|                   | +-----------------------+ +---------------------+ |
+-------------------+---------------------------------------------------+
```
