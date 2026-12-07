const NAV_ITEMS = [
  {
    id: "feed",
    label: "Inicio",
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>`,
  },
  {
    id: "create",
    label: "Publicar",
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>`,
  },
  {
    id: "messages",
    label: "Mensajes",
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/></svg>`,
  },
  {
    id: "profile",
    label: "Perfil",
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>`,
  },
];

export function TopBar({ title, online }) {
  return `
    <header class="topbar">
      <div class="brand-row">
        <img src="icons/icon-192.png" alt="Campus Task" class="brand-logo" />
        <h1>${title}</h1>
      </div>
      <span class="network-badge ${online ? "" : "offline"}">
        ${online ? "● En línea" : "● Offline"}
      </span>
    </header>
  `;
}

export function SidebarNav(activeRoute, pendingDmCount = 0) {
  return `
    <aside class="sidebar-nav">
      ${NAV_ITEMS.map((item) => {
        const badge = item.id === "messages" ? pendingDmCount : 0;
        return `
          <button class="sidebar-btn ${activeRoute === item.id ? "active" : ""}" data-nav="${item.id}">
            <span class="sidebar-btn-left">
              ${item.icon}
              <span>${item.label}</span>
            </span>
            ${badge > 0 ? `<span class="sidebar-badge">${badge}</span>` : ""}
          </button>
        `;
      }).join("")}
    </aside>
  `;
}

export function BottomNav(activeRoute, pendingDmCount = 0) {
  return `
    <nav class="bottom-nav">
      ${NAV_ITEMS.map((item) => {
        const badge = item.id === "messages" ? pendingDmCount : 0;
        return `
          <button class="nav-btn ${activeRoute === item.id ? "active" : ""}" data-nav="${item.id}">
            ${item.icon}
            ${badge > 0 ? `<span class="nav-badge">${badge}</span>` : ""}
            <span>${item.label}</span>
          </button>
        `;
      }).join("")}
    </nav>
  `;
}

export function showToast(message) {
  const existing = document.querySelector(".toast");
  if (existing) existing.remove();
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}
