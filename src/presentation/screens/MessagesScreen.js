import { showToast } from "../components/uiKit.js";

export function MessagesScreen(state) {
  const dms = state.dms || [];
  const pendingCount = dms.filter((d) => d.status === "pending").length;

  if (state.selectedDmId) {
    const dm = dms.find((d) => d.id === state.selectedDmId);
    if (!dm) return '<main class="content"><div class="card">Conversación no encontrada.</div></main>';

    const isIncomingPending = dm.status === "pending";
    const isOutgoingPending = dm.status === "pending_outgoing";
    const msgsHtml = (dm.messages || [])
      .map(
        (m) => `
        <div class="chat-msg ${m.sender === state.user?.fullName ? "mine" : ""}">
          <strong>${m.sender}:</strong> ${m.text} <span class="meta">(${m.time})</span>
        </div>
      `
      )
      .join("");

    return `
      <main class="content">
        <div>
          <button id="dm-back" class="btn btn-secondary btn-sm">← Volver a mensajes</button>
        </div>
        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <div>
              <h2 style="font-size:1.05rem;">${dm.peerName}</h2>
              <p class="meta">${dm.peerRole} · ${dm.peerEmail}</p>
            </div>
            <span class="audience-pill">${dm.status === "accepted" ? "Activo" : "Solicitud"}</span>
          </div>

          ${
            isIncomingPending
              ? `
            <div class="request-banner">
              <strong>Solicitud de mensaje:</strong> ${dm.peerName} quiere enviarte un mensaje directo. ¿Deseas aceptar?
              <div style="display:flex; gap:8px; margin-top:8px;">
                <button id="accept-dm" class="btn btn-primary btn-sm">Aceptar</button>
                <button id="reject-dm" class="btn btn-danger btn-sm">Rechazar</button>
              </div>
            </div>
          `
              : ""
          }

          ${
            isOutgoingPending
              ? `<div class="request-banner">Enviaste una solicitud de DM. Podrás chatear libremente cuando ${dm.peerName} la acepte (o envía tu primer mensaje de presentación).</div>`
              : ""
          }

          <div class="chat-box">${msgsHtml || '<p class="meta">Envía un mensaje para iniciar la solicitud.</p>'}</div>

          ${
            !isIncomingPending
              ? `
            <form id="dm-form" style="display:flex; gap:8px;">
              <input id="dm-input" class="input" placeholder="Mensaje directo (solo texto)..." />
              <button type="submit" class="btn btn-primary btn-sm">Enviar</button>
            </form>
          `
              : ""
          }
        </div>
      </main>
    `;
  }

  const list = dms.filter((d) =>
    state.dmTab === "pending" ? d.status === "pending" : d.status !== "pending"
  );

  const rowsHtml = list
    .map((dm) => {
      const lastMsg = dm.messages?.[dm.messages.length - 1];
      const initials = dm.peerName
        .split(" ")
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() || "")
        .join("");

      return `
        <div class="dm-row" data-open-dm="${dm.id}">
          <div class="post-author-row">
            <div class="post-avatar">${initials}</div>
            <div>
              <div class="post-author-name">${dm.peerName} <span class="meta">· ${dm.peerRole}</span></div>
              <div class="meta line-clamp-2">${lastMsg ? lastMsg.text : "Solicitud pendiente..."}</div>
            </div>
          </div>
          <span class="audience-pill">${dm.status === "pending" ? "Permiso" : dm.status === "pending_outgoing" ? "Enviada" : "Abrir"}</span>
        </div>
      `;
    })
    .join("");

  return `
    <main class="content">
      <div class="tabs-bar two-cols">
        <button class="tab-btn ${state.dmTab === "accepted" ? "active" : ""}" data-dm-tab="accepted">
          Principal
        </button>
        <button class="tab-btn ${state.dmTab === "pending" ? "active" : ""}" data-dm-tab="pending">
          Solicitudes (${pendingCount})
        </button>
      </div>

      <div class="card">
        <p class="meta" style="margin-bottom:8px;">
          Privacidad actual: <strong>${state.user?.dmPrivacy || "Por solicitud"}</strong> (puedes cambiarlo en Perfil).
        </p>
        ${rowsHtml || '<p class="meta">No hay conversaciones en esta bandeja.</p>'}
      </div>
    </main>
  `;
}

MessagesScreen.bind = (vm, state) => {
  document.querySelectorAll("[data-dm-tab]").forEach((btn) => {
    btn.addEventListener("click", () => vm.setDmTab(btn.dataset.dmTab));
  });
  document.querySelectorAll("[data-open-dm]").forEach((row) => {
    row.addEventListener("click", () => vm.openDm(row.dataset.openDm));
  });
  document.getElementById("dm-back")?.addEventListener("click", () => vm.closeDm());
  document.getElementById("accept-dm")?.addEventListener("click", () => {
    vm.acceptDmRequest(state.selectedDmId);
    showToast("Solicitud aceptada");
  });
  document.getElementById("reject-dm")?.addEventListener("click", () => {
    vm.rejectDmRequest(state.selectedDmId);
    showToast("Solicitud rechazada");
  });
  document.getElementById("dm-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("dm-input");
    try {
      vm.sendDmMessage(state.selectedDmId, input.value);
      input.value = "";
    } catch (err) {
      showToast(err.message);
    }
  });
};
