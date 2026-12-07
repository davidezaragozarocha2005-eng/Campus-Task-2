import { AppViewModel, isSessionVerified } from "./viewmodels/AppViewModel.js";
import { routes } from "./navigation/router.js";
import { TopBar, SidebarNav, BottomNav } from "./components/uiKit.js";

const appEl = document.getElementById("app");

function render(state) {
  const effectiveRoute = isSessionVerified(state.user) ? state.route : "login";
  const Screen = routes[effectiveRoute] || routes.login;
  const showNav = effectiveRoute !== "login";
  const pendingDmCount = (state.dms || []).filter((d) => d.status === "pending").length;

  appEl.innerHTML = `
    ${TopBar({ title: "Campus Task", online: state.online })}
    ${
      showNav
        ? `<div class="workspace-layout">
            ${SidebarNav(effectiveRoute, pendingDmCount)}
            ${Screen(state)}
           </div>
           ${BottomNav(effectiveRoute, pendingDmCount)}`
        : Screen(state)
    }
  `;

  if (Screen.bind) Screen.bind(AppViewModel, state);

  document.querySelectorAll("[data-nav]").forEach((btn) => {
    btn.addEventListener("click", () => AppViewModel.navigate(btn.dataset.nav));
  });
}

function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    const register = () => {
      navigator.serviceWorker.register("./sw.js").catch((err) => console.error("SW error:", err));
    };
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register);
  }
}

AppViewModel.subscribe(render);
AppViewModel.init();
registerServiceWorker();
