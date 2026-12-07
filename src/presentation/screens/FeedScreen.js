import { canUserSeePost } from "../../domain/models/Task.js";
import { showToast } from "../components/uiKit.js";

const FILTERS = ["Todas", "Tarea", "Evento", "Objeto perdido", "Aviso"];

export function FeedScreen(state) {
  const visibleTasks = state.tasks
    .filter((t) => !t.reported)
    .filter((t) => canUserSeePost(t, state.user))
    .filter((t) => state.feedFilter === "Todas" || (t.type || "Tarea") === state.feedFilter);

  const cards = visibleTasks
    .map((task) => {
      const type = task.type || "Tarea";
      const typeClass = type.toLowerCase().replace(/\s+/g, "-");
      const author = task.authorName || "Comunidad";
      const initials = author
        .split(" ")
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() || "")
        .join("");

      const priceHtml =
        task.reward > 0
          ? `<span class="price-tag">$${task.reward} MXN</span>`
          : `<span class="price-tag free">Comunidad</span>`;

      const commentCount = (task.messages || []).length;

      return `
        <article class="post-card">
          <div class="post-header post-clickable" data-open-task="${task.id}">
            <div class="post-author-row">
              <div class="post-avatar">${initials}</div>
              <div>
                <div class="post-author-name">${author} <span class="meta">· ${task.authorRole || "Miembro"}</span></div>
                <div class="post-submeta">${task.location} · ${task.deadline}</div>
              </div>
            </div>
            ${priceHtml}
          </div>

          ${
            task.imageDataUrl
              ? `<img src="${task.imageDataUrl}" alt="Publicación" class="post-media post-clickable" data-open-task="${task.id}" />`
              : ""
          }

          <div class="post-body">
            <div>
              <div class="post-actions-bar">
                <div class="social-btns">
                  <button class="icon-action ${task.likedByMe ? "liked" : ""}" data-like-task="${task.id}" title="Me gusta">
                    <svg viewBox="0 0 24 24" fill="${task.likedByMe ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2"><path d="M12 21s-7-4.35-9.33-8.36C.77 9.4 2.5 5 6.5 5c2.2 0 3.7 1.2 4.5 2.4C11.8 6.2 13.3 5 15.5 5c4 0 5.73 4.4 3.83 7.64C19 16.65 12 21 12 21z"/></svg>
                    <span>${task.likes || 0}</span>
                  </button>
                  <button class="icon-action" data-open-task="${task.id}" title="${type === "Tarea" ? "Abrir chat" : "Comentarios"}">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/></svg>
                    <span>${commentCount}</span>
                  </button>
                  <button class="icon-action" data-report-task="${task.id}" title="Reportar contenido">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 22V4h13l-2 4 2 4H4"/></svg>
                  </button>
                </div>
                <span class="audience-pill">${task.audience || "Toda la comunidad"}</span>
              </div>

              <div class="post-clickable" data-open-task="${task.id}">
                <div style="display:flex; gap:6px; align-items:center; margin-bottom:5px;">
                  <span class="type-badge ${typeClass}">${type}</span>
                  <strong style="font-size:0.94rem;">${task.title}</strong>
                </div>

                <p class="line-clamp-2" style="font-size:0.86rem; color:#334155; margin-bottom:10px;">
                  <strong>${author}</strong> ${task.description}
                </p>
              </div>
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span class="status-pill ${task.status.toLowerCase().replace(/\s+/g, "-")}">${task.status}</span>
              <button class="btn btn-primary btn-sm" data-open-task="${task.id}">
                Ver completo →
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");

  return `
    <main class="content">
      <div class="filter-scroll">
        ${FILTERS.map(
          (f) =>
            `<button class="chip ${state.feedFilter === f ? "active" : ""}" data-feed-filter="${f}">${f}</button>`
        ).join("")}
      </div>
      <div class="feed-grid">
        ${cards || '<div class="card" style="grid-column: 1 / -1;"><p class="meta">No hay publicaciones visibles para tu rol en esta categoría.</p></div>'}
      </div>
    </main>
  `;
}

FeedScreen.bind = (vm) => {
  document.querySelectorAll("[data-feed-filter]").forEach((btn) => {
    btn.addEventListener("click", () => vm.setFeedFilter(btn.dataset.feedFilter));
  });
  document.querySelectorAll("[data-open-task]").forEach((el) => {
    el.addEventListener("click", () => vm.navigate("detail", el.dataset.openTask));
  });
  document.querySelectorAll("[data-like-task]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      vm.toggleLike(btn.dataset.likeTask);
    });
  });
  document.querySelectorAll("[data-report-task]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      vm.reportPost(btn.dataset.reportTask);
      showToast("Publicación reportada y ocultada para revisión");
    });
  });
};
