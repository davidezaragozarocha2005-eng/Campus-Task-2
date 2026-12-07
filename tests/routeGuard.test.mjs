import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

// Mocks mínimos de navegador antes de importar AppViewModel
const memStorage = new Map();
globalThis.localStorage = {
  getItem: (k) => (memStorage.has(k) ? memStorage.get(k) : null),
  setItem: (k, v) => memStorage.set(k, String(v)),
  removeItem: (k) => memStorage.delete(k),
  clear: () => memStorage.clear(),
};
Object.defineProperty(globalThis, "navigator", {
  value: { onLine: false },
  configurable: true,
});
globalThis.window = {
  location: { hash: "", pathname: "/" },
  history: {
    replaceState: (_s, _t, url) => {
      if (typeof url === "string" && url.startsWith("#")) {
        globalThis.window.location.hash = url;
      }
    },
  },
  addEventListener: () => {},
};

// Hook ESM para reemplazar el import CDN de Firebase por stubs locales en pruebas
const firebaseStubSource = `
export const initializeApp = () => ({});
export const getAuth = () => ({});
export const createUserWithEmailAndPassword = async () => ({});
export const signInWithEmailAndPassword = async () => ({});
export const signOut = async () => {};
export const getFirestore = () => ({});
export const collection = () => ({});
export const doc = () => ({});
export const getDocs = async () => ({ docs: [] });
export const getDoc = async () => ({ exists: () => false, data: () => null });
export const setDoc = async () => {};
export const updateDoc = async () => {};
export const deleteDoc = async () => {};
export const query = () => ({});
export const orderBy = () => ({});
`;

const loaderSource = `
export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("https://www.gstatic.com/firebasejs/")) {
    return { shortCircuit: true, url: "firebase-stub://mock" };
  }
  return nextResolve(specifier, context);
}
export async function load(url, context, nextLoad) {
  if (url === "firebase-stub://mock") {
    return { shortCircuit: true, format: "module", source: ${JSON.stringify(firebaseStubSource)} };
  }
  return nextLoad(url, context);
}
`;

register(`data:text/javascript;base64,${Buffer.from(loaderSource).toString("base64")}`);

const { AppViewModel, isSessionVerified } = await import("../src/presentation/viewmodels/AppViewModel.js");
const { twoFactorService } = await import("../src/domain/services/twoFactorService.js");

test("Bloquea acceso directo a rutas protegidas sin sesión verificada", () => {
  AppViewModel.state.user = null;
  AppViewModel.state.pending2FA = null;
  AppViewModel.state.route = "login";

  for (const protectedRoute of ["feed", "create", "detail", "messages", "profile"]) {
    const allowed = AppViewModel.navigate(protectedRoute);
    assert.equal(allowed, false);
    assert.equal(AppViewModel.state.route, "login");
  }
});

test("Bloquea evasión del paso 2 durante estado intermedio pending2FA y permite entrada solo tras 2FA", async () => {
  twoFactorService.clear();
  let capturedCode = null;
  globalThis.fetch = async (_url, opts) => {
    capturedCode = JSON.parse(opts.body).template_params.code;
    return { ok: true, text: async () => "OK" };
  };

  localStorage.clear();
  AppViewModel.state.user = null;
  AppViewModel.state.pending2FA = null;
  AppViewModel.state.authMode = "register";

  await AppViewModel.login({
    email: "alumno@my.uvm.edu.mx",
    password: "password123",
    firstName: "Alumno",
    lastNameP: "Prueba",
    lastNameM: "Demo",
    role: "Estudiante",
  });

  // Estado intermedio activo: no puede saltar al feed ni abrir DMs
  assert.ok(AppViewModel.state.pending2FA?.user);
  assert.equal(AppViewModel.isAuthenticated(), false);
  assert.equal(AppViewModel.navigate("feed"), false);
  assert.equal(AppViewModel.navigate("profile"), false);
  assert.equal(AppViewModel.openDm("dm-1"), false);
  assert.equal(AppViewModel.state.route, "login");

  // Completa 2FA correctamente
  await AppViewModel.verify2FA(capturedCode);
  assert.equal(AppViewModel.isAuthenticated(), true);
  assert.equal(AppViewModel.state.route, "feed");
  assert.equal(AppViewModel.navigate("profile"), true);
  assert.equal(AppViewModel.state.route, "profile");

  // Cerrar sesión vuelve a bloquear rutas
  await AppViewModel.logout();
  assert.equal(AppViewModel.isAuthenticated(), false);
  assert.equal(AppViewModel.navigate("feed"), false);
  assert.equal(AppViewModel.state.route, "login");
});

test("isSessionVerified rechaza usuarios manipulados sin twoFactorVerified o sin token 2fa_", () => {
  assert.equal(isSessionVerified(null), false);
  assert.equal(isSessionVerified({ email: "a@b.mx" }), false);
  assert.equal(isSessionVerified({ email: "a@b.mx", twoFactorVerified: true }), false);
  assert.equal(
    isSessionVerified({ email: "a@b.mx", twoFactorVerified: false, sessionToken: "2fa_123" }),
    false
  );
  assert.equal(
    isSessionVerified({ email: "a@b.mx", twoFactorVerified: true, sessionToken: "fake_123" }),
    false
  );
  assert.equal(
    isSessionVerified({ email: "a@b.mx", twoFactorVerified: true, sessionToken: "2fa_abc" }),
    true
  );
});
