# Etapa 4 — Reporte de Pruebas de Seguridad y Funcionalidad

## 1. Alcance y entorno de pruebas
- **Proyecto:** Campus Task PWA (`campus-task-pwa 5.1`)
- **Módulos evaluados:**
  - `src/domain/services/twoFactorService.js` (generación, vigencia, límite de intentos y un solo uso del código 2FA)
  - `src/presentation/viewmodels/AppViewModel.js` y `src/presentation/main.js` (bloqueo de rutas protegidas y validación de sesión 2FA)
  - `src/domain/services/moderationService.js`, `src/domain/usecases/taskUseCases.js` y `src/domain/models/Task.js` (moderación automática, normalización de acentos, sanitización XSS, reportes y permisos por rol)
- **Ejecución automatizada:** Node.js `v24.15.0` (`node --test tests/*.test.mjs`)
- **Verificación en navegador:** Servidor local en `http://127.0.0.1:4173`

---

## 2. Matriz de pruebas de seguridad 2FA y bloqueo de rutas

| ID | Caso de prueba | Escenario evaluado | Resultado esperado | Resultado obtenido |
| :--- | :--- | :--- | :--- | :---: |
| **SEG-01** | Código 2FA inválido (formato) | Ingreso de `"123"`, `"1234567"` o `"12ab56"` | Rechazo inmediato antes de consultar desafío | **PASS** |
| **SEG-02** | Código 2FA incorrecto | Ingreso de 6 dígitos distintos al generado | Rechazo con contador regresivo de intentos restantes | **PASS** |
| **SEG-03** | Límite de intentos (fuerza bruta) | 5 intentos fallidos consecutivos (`MAX_2FA_ATTEMPTS = 5`) | Bloqueo e invalidación del código activo (`activeChallenge = null`), incluso si luego se ingresa el correcto | **PASS** |
| **SEG-04** | Código 2FA expirado | Avance del reloj simulado a `> 5 minutos` (`OTP_TTL_MS + 1 ms`) | Rechazo con mensaje de expiración y limpieza del desafío | **PASS** |
| **SEG-05** | Reutilización de código | Reenvío del mismo código OTP ya consumido exitosamente | Rechazo (`"No hay un código 2FA activo"`) | **PASS** |
| **SEG-06** | Acceso directo sin sesión | Llamar `navigate()` a `feed`, `create`, `detail`, `messages`, `profile` con `user = null` | Bloqueado (`return false`), mantiene `route = "login"` | **PASS** |
| **SEG-07** | Evasión del paso 2 (`pending2FA`) | Intentar `navigate("feed")`, `navigate("profile")` u `openDm()` tras Factor 1 sin completar Factor 2 | Bloqueado (`return false`), permanece en `login` hasta completar `verify2FA()` | **PASS** |
| **SEG-08** | Sesión manipulada en `localStorage` | Usuario guardado sin `twoFactorVerified: true` o sin token `2fa_` | `isSessionVerified()` retorna `false` y bloquea acceso | **PASS** |
| **SEG-09** | Acceso directo por URL en navegador | Visitar `http://127.0.0.1:4173/feed` sin sesión verificada | Muestra pantalla de Login/Registro sin exponer el feed | **PASS** |
| **SEG-10** | Respaldo local ante `auth/permission-denied-on-the-service` | Registro y login cuando Firebase Auth rechaza servicio, validando hash de contraseña y manteniendo 2FA obligatorio | Registra localmente, rechaza contraseñas erróneas y exige 2FA antes de entrar | **PASS** |
| **SEG-11** | Compatibilidad HTTP local sin `crypto.subtle` | Generación de hash de contraseña y tokens `2fa_` cuando `crypto.subtle` no está disponible | Usa fallback determinista/seguro sin lanzar excepciones | **PASS** |

---

## 3. Matriz de pruebas de moderación y control de acceso

| ID | Caso de prueba | Escenario evaluado | Resultado esperado | Resultado obtenido |
| :--- | :--- | :--- | :--- | :---: |
| **MOD-01** | Texto vacío | Cadena vacía o solo espacios/saltos de línea | Rechazado por `validateText()` | **PASS** |
| **MOD-02** | Palabras prohibidas con y sin acentos | `"idiota"`, `"GORE"`, `"estúpido"`, `"pornografía"`, `"PÉNDEJO"` | Bloqueado tras normalización Unicode `NFD` | **PASS** |
| **MOD-03** | Enlaces externos | URLs `http://` y `https://` en publicaciones, ubicación o comentarios | Bloqueado por política anti-phishing | **PASS** |
| **MOD-04** | Sanitización XSS | Etiquetas `<script>alert("xss")</script>` y comillas `'hola'` en título, ubicación, autor y chat | Caracteres `<`, `>`, `"`, `'` escapados a entidades HTML | **PASS** |
| **MOD-05** | Reporte de publicación | Llamada a `reportPost(id)` desde feed/casos de uso | Marca `reported: true` para ocultar publicación del feed | **PASS** |
| **MOD-06** | Permisos por rol y audiencia | Visibilidad (`canUserSeePost`) y eliminación (`canDeletePost`) por rol | Respeta audiencia y restringe borrado a autor o roles administrativos | **PASS** |

---

## 4. Cómo ejecutar las pruebas

Desde la raíz del proyecto:

```bash
npm test
```

O directamente con Node.js:

```bash
node --test tests/twoFactor.test.mjs tests/moderation.test.mjs tests/routeGuard.test.mjs tests/localAuthFallback.test.mjs
```

**Resumen de la última ejecución:** `17 pruebas ejecutadas — 17 aprobadas, 0 fallidas`.
