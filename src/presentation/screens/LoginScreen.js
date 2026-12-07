import { ROLES } from "../../domain/models/Task.js";
import { showToast } from "../components/uiKit.js";

export function LoginScreen(state) {
  if (state.pending2FA) {
    return `
      <main class="auth-container">
        <div class="card" style="text-align:center;">
          <img src="icons/icon-192.png" alt="Logo Campus Task" style="width:64px; height:64px; border-radius:16px; margin-bottom:10px;" />
          <h2 style="font-size:1.25rem; margin-bottom:6px;">Verificación en 2 Pasos (2FA)</h2>
          <p class="meta" style="margin-bottom:16px;">
            Enviamos un código de 6 dígitos a <strong>${state.pending2FA.user.email}</strong>. Revisa tu bandeja de entrada o spam.
          </p>
          <form id="twofa-form" style="text-align:left;">
            <div class="form-group">
              <label for="otp-code">Código de seguridad (6 dígitos)</label>
              <input id="otp-code" class="input" type="text" inputmode="numeric" maxlength="6" placeholder="000000" required style="text-align:center; font-size:1.3rem; letter-spacing:6px; font-weight:700;" />
            </div>
            <button type="submit" class="btn btn-primary" style="margin-bottom:8px;">Verificar y entrar</button>
            <button type="button" id="resend-2fa" class="btn btn-secondary" style="margin-bottom:8px;">Reenviar código</button>
            <button type="button" id="cancel-2fa" class="btn btn-secondary">Volver</button>
          </form>
        </div>
      </main>
    `;
  }

  const isRegister = state.authMode !== "login";

  return `
    <main class="auth-container">
      <div class="card" style="text-align:center;">
        <img src="icons/icon-192.png" alt="Logo Campus Task" style="width:72px; height:72px; border-radius:18px; margin-bottom:10px; box-shadow:0 8px 20px rgba(29,78,216,0.25);" />
        <h2 style="font-size:1.35rem; margin-bottom:4px;">Campus Task</h2>
        <p class="meta" style="margin-bottom:14px;">Economía colaborativa hiperlocal para tu comunidad</p>

        <div class="tabs-bar two-cols" style="margin-bottom:16px;">
          <button type="button" class="tab-btn ${!isRegister ? "active" : ""}" data-auth-mode="login">Iniciar sesión</button>
          <button type="button" class="tab-btn ${isRegister ? "active" : ""}" data-auth-mode="register">Crear cuenta</button>
        </div>

        <form id="login-form" style="text-align:left;">
          ${
            isRegister
              ? `
            <div class="form-group">
              <label for="first-name">Nombre(s)</label>
              <input id="first-name" class="input" required placeholder="Ej. Daniela" />
            </div>
            <div class="form-row-2">
              <div class="form-group">
                <label for="last-p">Apellido paterno</label>
                <input id="last-p" class="input" required placeholder="Ej. Flores" />
              </div>
              <div class="form-group">
                <label for="last-m">Apellido materno</label>
                <input id="last-m" class="input" required placeholder="Ej. Chávez" />
              </div>
            </div>
            <div class="form-group">
              <label for="reg-role">Rol en la institución / empresa</label>
              <select id="reg-role" class="select">
                ${ROLES.map((r) => `<option value="${r}">${r}</option>`).join("")}
              </select>
            </div>
            <div class="form-group" id="role-code-group" style="display:none;">
              <label for="role-code">Código de autorización institucional (demo: CAMPUS-2026)</label>
              <input id="role-code" class="input" placeholder="Ingresa el código asignado por TI" />
            </div>
          `
              : ""
          }
          <div class="form-group">
            <label for="email">Correo institucional</label>
            <input id="email" class="input" type="email" placeholder="nombre@my.uvm.edu.mx" required />
          </div>
          <div class="form-group">
            <label for="password">Contraseña</label>
            <input id="password" class="input" type="password" placeholder="••••••••" required />
          </div>
          <button type="submit" class="btn btn-primary">
            ${isRegister ? "Registrarme e ingresar" : "Ingresar"}
          </button>
        </form>
      </div>
    </main>
  `;
}

LoginScreen.bind = (vm, state) => {
  if (state.pending2FA) {
    document.getElementById("twofa-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const code = document.getElementById("otp-code").value.trim();
      try {
        await vm.verify2FA(code);
        showToast("Identidad verificada (2FA)");
      } catch (err) {
        showToast(err.message);
      }
    });
    document.getElementById("resend-2fa")?.addEventListener("click", async () => {
      try {
        await vm.resend2FA();
        showToast("Código reenviado a tu correo");
      } catch (err) {
        showToast(err.message);
      }
    });
    document.getElementById("cancel-2fa")?.addEventListener("click", () => vm.cancel2FA());
    return;
  }
  document.querySelectorAll("[data-auth-mode]").forEach((btn) => {
    btn.addEventListener("click", () => vm.setAuthMode(btn.dataset.authMode));
  });

  const roleSelect = document.getElementById("reg-role");
  const codeGroup = document.getElementById("role-code-group");
  roleSelect?.addEventListener("change", () => {
    const needsCode = roleSelect.value !== "Estudiante";
    if (codeGroup) codeGroup.style.display = needsCode ? "flex" : "none";
  });

  document.getElementById("login-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const isRegister = state.authMode !== "login";
    try {
      await vm.login({
        email,
        password,
        firstName: isRegister ? document.getElementById("first-name").value.trim() : "",
        lastNameP: isRegister ? document.getElementById("last-p").value.trim() : "",
        lastNameM: isRegister ? document.getElementById("last-m").value.trim() : "",
        role: isRegister ? document.getElementById("reg-role").value : "Estudiante",
        roleCode: isRegister ? document.getElementById("role-code")?.value.trim() : "",
      });
    } catch (err) {
      showToast(err.message || "Error de autenticación con Firebase");
    }
  });
};
