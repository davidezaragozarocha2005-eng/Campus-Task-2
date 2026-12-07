import { ROLES } from "../../domain/models/Task.js";
import { showToast } from "../components/uiKit.js";

function renderWalletTab(user) {
  const txRows = (user.transactions || [])
    .map(
      (tx) => `
      <div class="tx-item">
        <div>
          <div style="font-size:0.86rem; font-weight:600;">${tx.title}</div>
          <div class="meta">${tx.date}</div>
        </div>
        <span class="${tx.type === "income" ? "tx-plus" : "tx-minus"}">
          ${tx.type === "income" ? "+" : "-"}$${tx.amount} MXN
        </span>
      </div>
    `
    )
    .join("");

  return `
    <div class="card wallet-banner">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span style="font-size:0.8rem; opacity:0.9;">Saldo disponible</span>
        <span style="font-size:0.75rem; background:rgba(255,255,255,0.2); padding:3px 9px; border-radius:999px;">
          ${user.paymentMethod}
        </span>
      </div>
      <div class="wallet-amount">$${user.balance}.00 MXN</div>
      <button id="withdraw-btn" class="btn" style="background:#ffffff; color:var(--primary);">
        Retirar fondos a mi cuenta
      </button>
    </div>

    <div class="card">
      <h3 style="font-size:0.95rem; margin-bottom:8px;">Movimientos recientes</h3>
      ${txRows || '<p class="meta">Sin transacciones registradas.</p>'}
    </div>
  `;
}

function renderHistoryTab(user, filter) {
  const items = (user.history || []).filter(
    (item) => filter === "Todas" || item.role === filter
  );

  const cards = items
    .map(
      (item) => `
      <div class="tx-item">
        <div>
          <div style="font-size:0.88rem; font-weight:600;">${item.title}</div>
          <div class="meta">${item.date} · ${item.role} · ★ ${item.rating}</div>
        </div>
        <div style="text-align:right;">
          <div style="font-weight:700; font-size:0.86rem;">$${item.amount} MXN</div>
          <span class="status-pill completada">${item.status}</span>
        </div>
      </div>
    `
    )
    .join("");

  return `
    <div class="card">
      <div class="filter-row">
        ${["Todas", "Realizada", "Solicitada"]
          .map(
            (f) =>
              `<button class="chip ${filter === f ? "active" : ""}" data-history-filter="${f}">${f}</button>`
          )
          .join("")}
      </div>
      ${cards || '<p class="meta">No hay tareas en esta categoría.</p>'}
    </div>
  `;
}

function renderSettingsTab(user) {
  const roleOptions = ROLES.map(
    (r) => `<option value="${r}" ${user.role === r ? "selected" : ""}>${r}</option>`
  ).join("");

  return `
    <div class="card">
      <h3 style="font-size:0.95rem; margin-bottom:12px;">Configuración del perfil</h3>
      <form id="profile-settings-form">
        <div class="form-group">
          <label for="cfg-name">Nombre completo</label>
          <input id="cfg-name" class="input" value="${user.fullName}" required />
        </div>
        <div class="form-group">
          <label for="cfg-role">Rol principal</label>
          <select id="cfg-role" class="select">${roleOptions}</select>
        </div>
        <div class="form-group">
          <label for="cfg-dept">Área o Departamento</label>
          <input id="cfg-dept" class="input" value="${user.department || ""}" placeholder="Ej. Atención presencial, Soporte TI, Campus Sur" />
        </div>
        <div class="form-group">
          <label for="cfg-photo-mode">Política de foto de perfil</label>
          <select id="cfg-photo-mode" class="select">
            <option value="Libre" ${user.photoMode === "Libre" ? "selected" : ""}>Libre (foto personal)</option>
            <option value="Institucional" ${user.photoMode === "Institucional" ? "selected" : ""}>Institucional (credencial oficial)</option>
          </select>
        </div>
        <div class="form-group">
          <label for="cfg-dm-privacy">Privacidad de Mensajes Directos (DM)</label>
          <select id="cfg-dm-privacy" class="select">
            <option value="Por solicitud" ${user.dmPrivacy === "Por solicitud" ? "selected" : ""}>Pedir permiso primero (Solicitudes)</option>
            <option value="Todos" ${user.dmPrivacy === "Todos" ? "selected" : ""}>Cualquiera en el campus</option>
          </select>
        </div>
        <div class="form-group">
          <label for="cfg-payment">Método de pago / retiro</label>
          <input id="cfg-payment" class="input" value="${user.paymentMethod}" required />
        </div>
        <button type="submit" class="btn btn-primary" style="margin-bottom:10px;">Guardar cambios</button>
      </form>
      <button id="logout-btn" class="btn btn-danger">Cerrar sesión</button>
    </div>
  `;
}

export function ProfileWalletScreen(state) {
  const user = state.user;
  if (!user) return "";

  const initials = (user.fullName || "CT")
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

  const avatarHtml = user.avatarDataUrl
    ? `<img src="${user.avatarDataUrl}" alt="Foto de perfil" class="avatar-img" />`
    : `<div class="avatar-img">${initials}</div>`;

  let tabContent = "";
  if (state.profileTab === "wallet") tabContent = renderWalletTab(user);
  else if (state.profileTab === "history") tabContent = renderHistoryTab(user, state.historyFilter);
  else tabContent = renderSettingsTab(user);

  return `
    <main class="content">
      <section class="card profile-hero">
        <div class="profile-top">
          <div class="avatar-wrap">
            ${avatarHtml}
            <label for="avatar-input" class="avatar-edit-btn" title="Cambiar foto">✎</label>
            <input id="avatar-input" type="file" accept="image/*" hidden />
          </div>
          <div>
            <h2 style="font-size:1.1rem; font-weight:700;">${user.fullName}</h2>
            <p class="meta">${user.email}</p>
            <span class="role-badge">${user.role}${user.department ? ` · ${user.department}` : ""}</span>
          </div>
        </div>
        <div class="stats-grid">
          <div>
            <div class="stat-value">★ ${user.rating}</div>
            <div class="stat-label">${user.reviewsCount} reseñas</div>
          </div>
          <div>
            <div class="stat-value">${user.tasksDone}</div>
            <div class="stat-label">Realizadas</div>
          </div>
          <div>
            <div class="stat-value">${user.tasksRequested}</div>
            <div class="stat-label">Solicitadas</div>
          </div>
        </div>
      </section>

      <div class="tabs-bar">
        <button class="tab-btn ${state.profileTab === "wallet" ? "active" : ""}" data-tab="wallet">Billetera</button>
        <button class="tab-btn ${state.profileTab === "history" ? "active" : ""}" data-tab="history">Historial</button>
        <button class="tab-btn ${state.profileTab === "settings" ? "active" : ""}" data-tab="settings">Configuración</button>
      </div>

      ${tabContent}
    </main>
  `;
}

ProfileWalletScreen.bind = (vm) => {
  document.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => vm.setProfileTab(btn.dataset.tab));
  });

  document.querySelectorAll("[data-history-filter]").forEach((btn) => {
    btn.addEventListener("click", () => vm.setHistoryFilter(btn.dataset.historyFilter));
  });

  document.getElementById("avatar-input")?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const size = 180;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        vm.updateProfile({ avatarDataUrl: canvas.toDataURL("image/jpeg", 0.82) });
        showToast("Foto de perfil actualizada");
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  document.getElementById("withdraw-btn")?.addEventListener("click", () => {
    try {
      vm.withdrawFunds();
      showToast("Retiro procesado correctamente");
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById("profile-settings-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    vm.updateProfile({
      fullName: document.getElementById("cfg-name").value.trim(),
      role: document.getElementById("cfg-role").value,
      department: document.getElementById("cfg-dept").value.trim(),
      photoMode: document.getElementById("cfg-photo-mode").value,
      dmPrivacy: document.getElementById("cfg-dm-privacy").value,
      paymentMethod: document.getElementById("cfg-payment").value.trim(),
    });
    showToast("Perfil actualizado");
  });

  document.getElementById("logout-btn")?.addEventListener("click", () => vm.logout());
};
