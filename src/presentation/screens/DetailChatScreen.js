import { canDeletePost } from "../../domain/models/Task.js";
import { showToast } from "../components/uiKit.js";

export function DetailChatScreen(state) {
  const task = state.tasks.find((t) => t.id === state.selectedTaskId);
  if (!task) return '<main class="content"><div class="card">Publicación no encontrada.</div></main>';

  const type = task.type || "Tarea";
  const isTask = type === "Tarea";
  const isMine = task.requesterEmail === state.user?.email;
  const allowDelete = canDeletePost(task, state.user);
  const typeClass = type.toLowerCase().replace(/\s+/g, "-");
  const actionLabel = isTask
    ? "Aceptar tarea"
    : type === "Evento"
    ? "Confirmar asistencia"
    : "Contactar / Reclamar";

  const messagesHtml = (task.messages || [])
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
        <button id="back-feed" class="btn btn-secondary btn-sm">← Volver al feed</button>
      </div>
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
          <span class="type-badge ${typeClass}">${type}</span>
          <span class="audience-pill">${task.audience || "Toda la comunidad"}</span>
        </div>
        <div class="card-header" style="margin-bottom:6px;">
          <div class="card-title" style="font-size:1.15rem;">${task.title}</div>
          ${
            task.reward > 0
              ? `<span class="price-tag">$${task.reward} MXN</span>`
              : `<span class="price-tag free">Comunidad</span>`
          }
        </div>
        <div class="meta" style="margin-bottom:10px; line-height:1.5;">
          <div><strong>Publicado por:</strong> ${task.authorName || "Comunidad"} (${task.authorRole || "Miembro"})</div>
          <div><strong>Ubicación:</strong> ${task.location}</div>
          <div><strong>Fecha / Límite:</strong> ${task.deadline}</div>
          <div><strong>Estado:</strong> ${task.status}</div>
        </div>
        ${task.imageDataUrl ? `<img src="${task.imageDataUrl}" alt="Adjunto" class="post-media" style="border-radius:10px; margin-bottom:12px;" />` : ""}
        <p style="font-size:0.94rem; line-height:1.55; margin-bottom:14px; color:#1e293b;">${task.description}</p>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          ${task.status === "Disponible" ? `<button id="accept-btn" class="btn btn-primary btn-sm">${actionLabel}</button>` : ""}
          ${task.status === "En proceso" ? '<button id="complete-btn" class="btn btn-primary btn-sm">Marcar completada</button>' : ""}
          ${!isMine ? '<button id="dm-author-btn" class="btn btn-secondary btn-sm">Enviar DM al autor</button>' : ""}
          ${allowDelete ? '<button id="delete-btn" class="btn btn-danger btn-sm">Eliminar</button>' : ""}
        </div>
      </div>

      <div class="card">
        <h3 style="font-size:0.95rem;">
          ${isTask ? "Chat de coordinación" : "Comentarios (solo texto · moderados)"}
        </h3>
        <div class="chat-box">${messagesHtml || `<p class="meta">${isTask ? "Sin mensajes aún." : "Sé el primero en comentar."}</p>`}</div>
        <form id="chat-form" style="display:flex; gap:8px;">
          <input id="chat-input" class="input" placeholder="${isTask ? "Escribe un mensaje..." : "Escribe un comentario (solo texto)..."}" />
          <button type="submit" class="btn btn-primary btn-sm">Enviar</button>
        </form>
      </div>
    </main>
  `;
}

DetailChatScreen.bind = (vm, state) => {
  const id = state.selectedTaskId;
  const task = state.tasks.find((t) => t.id === id);

  document.getElementById("back-feed")?.addEventListener("click", () => vm.navigate("feed"));
  document.getElementById("accept-btn")?.addEventListener("click", () => {
    vm.acceptTask(id);
    showToast("Estado actualizado");
  });
  document.getElementById("complete-btn")?.addEventListener("click", () => {
    vm.completeTask(id);
    showToast("Marcada como completada");
  });
  document.getElementById("dm-author-btn")?.addEventListener("click", () => {
    if (!task) return;
    vm.openOrRequestDm({
      peerName: task.authorName || "Usuario",
      peerRole: task.authorRole || "Miembro",
      peerEmail: task.requesterEmail || "usuario@campus.edu.mx",
    });
  });
  document.getElementById("delete-btn")?.addEventListener("click", async () => {
    try {
      await vm.deleteTask(id);
      showToast("Publicación eliminada");
    } catch (err) {
      showToast(err.message);
    }
  });
  document.getElementById("chat-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = document.getElementById("chat-input");
    try {
      await vm.sendMessage(id, input.value);
      input.value = "";
    } catch (err) {
      showToast(err.message);
    }
  });
};
