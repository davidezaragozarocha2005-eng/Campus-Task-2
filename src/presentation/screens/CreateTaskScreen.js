import { AUDIENCES, POST_TYPES } from "../../domain/models/Task.js";
import { showToast } from "../components/uiKit.js";

let pendingImageDataUrl = "";

export function CreateTaskScreen(state) {
  const type = state.draftPostType || "Tarea";
  const isTask = type === "Tarea";

  return `
    <main class="content">
      <div class="card">
        <h2 style="font-size:1.08rem; margin-bottom:10px;">Nueva publicación</h2>
        <div class="filter-scroll" style="margin-bottom:14px;">
          ${POST_TYPES.map(
            (t) =>
              `<button type="button" class="chip ${type === t ? "active" : ""}" data-post-type="${t}">${t}</button>`
          ).join("")}
        </div>
        <form id="create-task-form">
          <div class="form-group">
            <label for="audience">¿Quién puede ver esta publicación?</label>
            <select id="audience" class="select">
              ${AUDIENCES.map((a) => `<option value="${a}">${a}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label for="title">Título</label>
            <input id="title" class="input" required placeholder="${
              isTask
                ? "Ej. Impresiones urgentes"
                : type === "Evento"
                ? "Ej. Taller de Ciberseguridad"
                : type === "Objeto perdido"
                ? "Ej. Credencial o termo encontrado"
                : "Ej. Cambio de horario en ventanilla"
            }" />
          </div>
          <div class="form-group">
            <label for="description">Descripción completa (moderada automáticamente)</label>
            <textarea id="description" class="textarea" rows="3" required placeholder="Detalles completos..."></textarea>
          </div>
          <div class="form-group">
            <label for="reward">
              ${isTask ? "Recompensa (MXN — mínimo $10)" : "Recompensa opcional (MXN — $0 si no aplica)"}
            </label>
            <input id="reward" class="input" type="number" ${
              isTask ? 'min="10" required placeholder="40"' : 'min="0" placeholder="0 (Opcional)"'
            } />
          </div>
          <div class="form-row-2">
            <div class="form-group">
              <label for="location">Ubicación</label>
              <input id="location" class="input" required placeholder="Ej. Biblioteca, Edificio A" />
            </div>
            <div class="form-group">
              <label for="deadline">${type === "Evento" ? "Fecha y hora" : "Hora límite"}</label>
              <input id="deadline" class="input" required placeholder="Ej. Hoy 16:00" />
            </div>
          </div>
          <div class="form-group">
            <label for="post-image">Foto opcional (sujeta a moderación)</label>
            <input id="post-image" class="input" type="file" accept="image/*" />
          </div>
          <button type="submit" class="btn btn-primary">Publicar ${type.toLowerCase()}</button>
        </form>
      </div>
    </main>
  `;
}

CreateTaskScreen.bind = (vm, state) => {
  pendingImageDataUrl = "";

  document.querySelectorAll("[data-post-type]").forEach((btn) => {
    btn.addEventListener("click", () => vm.setDraftPostType(btn.dataset.postType));
  });

  document.getElementById("post-image")?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const maxW = 720;
        const scale = Math.min(1, maxW / img.width);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        pendingImageDataUrl = canvas.toDataURL("image/jpeg", 0.8);
        showToast("Imagen lista para moderación y envío");
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  document.getElementById("create-task-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      await vm.createTask({
        type: state.draftPostType || "Tarea",
        audience: document.getElementById("audience").value,
        title: document.getElementById("title").value.trim(),
        description: document.getElementById("description").value.trim(),
        reward: document.getElementById("reward").value || 0,
        location: document.getElementById("location").value.trim(),
        deadline: document.getElementById("deadline").value.trim(),
        imageDataUrl: pendingImageDataUrl,
      });
      showToast("Publicación creada");
    } catch (err) {
      showToast(err.message);
    }
  });
};
