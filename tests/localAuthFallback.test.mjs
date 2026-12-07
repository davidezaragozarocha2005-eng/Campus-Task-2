import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

const memStorage = new Map();
globalThis.localStorage = {
  getItem: (k) => (memStorage.has(k) ? memStorage.get(k) : null),
  setItem: (k, v) => memStorage.set(k, String(v)),
  removeItem: (k) => memStorage.delete(k),
  clear: () => memStorage.clear(),
};
Object.defineProperty(globalThis, "navigator", {
  value: { onLine: true },
  configurable: true,
});
globalThis.window = {
  location: { hash: "", pathname: "/" },
  history: { replaceState: () => {} },
  addEventListener: () => {},
};

// Permite controlar cómo responde Firebase Auth en cada prueba
globalThis.__fbBehavior = "permission-denied";

const firebaseStubSource = `
export const initializeApp = () => ({});
export const getAuth = () => ({});
function makeErr(code) {
  const e = new Error("Firebase: Error (" + code + ").");
  e.code = code;
  return e;
}
export const createUserWithEmailAndPassword = async () => {
  if (globalThis.__fbBehavior === "permission-denied") throw makeErr("auth/permission-denied-on-the-service");
  return {};
};
export const signInWithEmailAndPassword = async () => {
  if (globalThis.__fbBehavior === "permission-denied") throw makeErr("auth/permission-denied-on-the-service");
  if (globalThis.__fbBehavior === "wrong-password") throw makeErr("auth/wrong-password");
  return {};
};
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
    return { shortCircuit: true, url: "firebase-fallback-stub://mock" };
  }
  return nextResolve(specifier, context);
}
export async function load(url, context, nextLoad) {
  if (url === "firebase-fallback-stub://mock") {
    return { shortCircuit: true, format: "module", source: ${JSON.stringify(firebaseStubSource)} };
  }
  return nextLoad(url, context);
}
`;

register(`data:text/javascript;base64,${Buffer.from(loaderSource).toString("base64")}`);

const { AppViewModel } = await import("../src/presentation/viewmodels/AppViewModel.js");
const { twoFactorService } = await import("../src/domain/services/twoFactorService.js");
const { cacheStorage } = await import("../src/data/local/cacheStorage.js");

test("Respaldo local registra, valida contraseña, envía 2FA y permite acceso ante auth/permission-denied-on-the-service", async () => {
  localStorage.clear();
  twoFactorService.clear();
  globalThis.__fbBehavior = "permission-denied";

  let sentCode = null;
  globalThis.fetch = async (_url, opts) => {
    sentCode = JSON.parse(opts.body).template_params.code;
    return { ok: true, text: async () => "OK" };
  };

  AppViewModel.state.user = null;
  AppViewModel.state.pending2FA = null;
  AppViewModel.state.authMode = "register";

  // 1. Registro cae a respaldo local cuando Firebase devuelve permission-denied-on-the-service
  await AppViewModel.login({
    email: "A850260764@my.uvm.edu.mx",
    password: "secret123",
    firstName: "David",
    lastNameP: "Zaragoza",
    lastNameM: "Test",
    role: "Estudiante",
  });
  assert.ok(AppViewModel.state.pending2FA?.user);
  assert.match(sentCode, /^\d{6}$/);

  await AppViewModel.verify2FA(sentCode);
  assert.equal(AppViewModel.isAuthenticated(), true);
  assert.equal(AppViewModel.state.route, "feed");

  await AppViewModel.logout();

  // 2. Login con contraseña incorrecta debe rechazarse incluso en respaldo local
  AppViewModel.state.authMode = "login";
  await assert.rejects(
    () =>
      AppViewModel.login({
        email: "A850260764@my.uvm.edu.mx",
        password: "otra_password",
        role: "Estudiante",
      }),
    /Contraseña incorrecta/
  );

  // 3. Login con contraseña correcta pasa a 2FA y luego al feed
  await AppViewModel.login({
    email: "A850260764@my.uvm.edu.mx",
    password: "secret123",
    role: "Estudiante",
  });
  assert.ok(AppViewModel.state.pending2FA?.user);
  await AppViewModel.verify2FA(sentCode);
  assert.equal(AppViewModel.isAuthenticated(), true);
});

test("Respaldo local rechaza cuentas inexistentes y NO oculta errores reales como auth/wrong-password", async () => {
  localStorage.clear();
  twoFactorService.clear();
  AppViewModel.state.user = null;
  AppViewModel.state.pending2FA = null;
  AppViewModel.state.authMode = "login";

  globalThis.__fbBehavior = "permission-denied";
  await assert.rejects(
    () =>
      AppViewModel.login({
        email: "noexiste@my.uvm.edu.mx",
        password: "password123",
        role: "Estudiante",
      }),
    /no existe en modo local/i
  );

  globalThis.__fbBehavior = "wrong-password";
  await assert.rejects(
    () =>
      AppViewModel.login({
        email: "alguien@my.uvm.edu.mx",
        password: "password123",
        role: "Estudiante",
      }),
    /auth\/wrong-password/
  );
});

test("hashPassword funciona también sin crypto.subtle (entorno HTTP local)", async () => {
  const realCrypto = globalThis.crypto;
  Object.defineProperty(globalThis, "crypto", {
    value: undefined,
    configurable: true,
  });
  try {
    const h1 = await cacheStorage.hashPassword("clave123");
    const h2 = await cacheStorage.hashPassword("clave123");
    const h3 = await cacheStorage.hashPassword("otra456");
    assert.match(h1, /^fnv_/);
    assert.equal(h1, h2);
    assert.notEqual(h1, h3);
  } finally {
    Object.defineProperty(globalThis, "crypto", {
      value: realCrypto,
      configurable: true,
    });
  }
});
