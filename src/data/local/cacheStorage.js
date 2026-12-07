const STORAGE_KEY = "campus_task_offline_cache_v6";
const USER_KEY = "campus_task_user_v4";
const DM_KEY = "campus_task_dms_v2";
const ACCOUNTS_KEY = "campus_task_local_accounts_v1";

const SEED_TASKS = [
  {
    id: "seed-1",
    type: "Tarea",
    audience: "Solo Estudiantes",
    title: "Impresión urgente de práctica (12 hojas)",
    description: "Necesito imprimir a color en papel opalina y entregar en el Edificio B, salón 204 antes de que empiece la clase de laboratorio.",
    reward: 45,
    location: "Edificio B - Salón 204",
    deadline: "Hoy 14:30",
    authorName: "Daniela Flores",
    authorRole: "Estudiante",
    requesterEmail: "daniela.flores@my.uvm.edu.mx",
    imageDataUrl: "",
    likes: 3,
    likedByMe: false,
    reported: false,
    status: "Disponible",
    messages: [{ sender: "Daniela Flores", text: "El archivo está listo para enviarse por chat.", time: "13:10" }],
  },
  {
    id: "seed-2",
    type: "Objeto perdido",
    audience: "Toda la comunidad",
    title: "Credencial estudiantil encontrada",
    description: "Se encontró cerca de las mesas de biblioteca planta baja junto a unos audífonos blancos. Escríbeme en comentarios o por DM para entregarla.",
    reward: 0,
    location: "Biblioteca - Planta Baja",
    deadline: "Hoy 18:00",
    authorName: "David Zaragoza",
    authorRole: "Estudiante",
    requesterEmail: "david.zaragoza@my.uvm.edu.mx",
    imageDataUrl: "",
    likes: 7,
    likedByMe: false,
    reported: false,
    status: "Disponible",
    messages: [{ sender: "Ana López", text: "Creo que es de mi compañero de grupo, ya le aviso.", time: "13:45" }],
  },
  {
    id: "seed-3",
    type: "Evento",
    audience: "Toda la comunidad",
    title: "Taller práctico: Seguridad en Apps Móviles",
    description: "Charla abierta sobre pruebas SAST/DAST, Firebase y desarrollo seguro en el auditorio principal. Habrá constancia de asistencia.",
    reward: 0,
    location: "Auditorio Central",
    deadline: "Jueves 11:00",
    authorName: "Coordinación TI",
    authorRole: "Coordinador",
    requesterEmail: "coordinacion.ti@campus.edu.mx",
    imageDataUrl: "",
    likes: 18,
    likedByMe: true,
    reported: false,
    status: "Disponible",
    messages: [],
  },
];

const SEED_DMS = [
  {
    id: "dm-1",
    peerName: "David Zaragoza",
    peerRole: "Estudiante",
    peerEmail: "david.zaragoza@my.uvm.edu.mx",
    status: "accepted",
    messages: [
      { sender: "David Zaragoza", text: "¡Hola! Ya voy saliendo hacia biblioteca con las copias.", time: "13:20" },
    ],
  },
  {
    id: "dm-2",
    peerName: "Carlos Méndez",
    peerRole: "Administrativo",
    peerEmail: "carlos.mendez@campus.edu.mx",
    status: "pending",
    messages: [
      { sender: "Carlos Méndez", text: "Hola, ¿sigues disponible para apoyar en coordinación esta tarde?", time: "14:05" },
    ],
  },
];

const DEFAULT_TRANSACTIONS = [
  { id: "tx-1", title: "Entrega de copias en Edificio A", date: "Hoy, 11:20", amount: 45, type: "income" },
  { id: "tx-2", title: "Compra de café en cafetería", date: "Ayer, 16:05", amount: 35, type: "expense" },
  { id: "tx-3", title: "Asesoría rápida de SQLite", date: "28 Nov", amount: 175, type: "income" },
];

const DEFAULT_HISTORY = [
  { id: "h-1", title: "Entrega de copias en Edificio A", date: "Hoy, 11:20", role: "Realizada", status: "Completada", rating: 5, amount: 45 },
  { id: "h-2", title: "Compra de café en cafetería", date: "Ayer, 16:05", role: "Solicitada", status: "Completada", rating: 5, amount: 35 },
  { id: "h-3", title: "Asesoría rápida de SQLite", date: "28 Nov", role: "Realizada", status: "Completada", rating: 4.8, amount: 175 },
];

export const cacheStorage = {
  getTasks() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_TASKS));
      return SEED_TASKS;
    }
    return JSON.parse(raw);
  },

  saveTasks(tasks) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  },

  getDms() {
    const raw = localStorage.getItem(DM_KEY);
    if (!raw) {
      localStorage.setItem(DM_KEY, JSON.stringify(SEED_DMS));
      return SEED_DMS;
    }
    return JSON.parse(raw);
  },

  saveDms(dms) {
    localStorage.setItem(DM_KEY, JSON.stringify(dms));
  },

  getUser() {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  },

  createUserProfile({ email, firstName, lastNameP, lastNameM, role }) {
    const cleanName = [firstName, lastNameP, lastNameM].filter(Boolean).join(" ").trim();
    const fallbackName = email.split("@")[0].replace(/[._]/g, " ");
    return {
      email,
      firstName: firstName || fallbackName,
      lastNameP: lastNameP || "",
      lastNameM: lastNameM || "",
      fullName: cleanName || fallbackName,
      role: role || "Estudiante",
      department: "Campus Guadalajara Sur",
      photoMode: "Libre",
      dmPrivacy: "Por solicitud",
      avatarDataUrl: "",
      rating: 4.9,
      reviewsCount: 14,
      tasksDone: 12,
      tasksRequested: 4,
      balance: 185,
      paymentMethod: "Visa •••• 4821",
      transactions: DEFAULT_TRANSACTIONS,
      history: DEFAULT_HISTORY,
    };
  },

  saveUser(user) {
    if (!user) localStorage.removeItem(USER_KEY);
    else localStorage.setItem(USER_KEY, JSON.stringify(user));
  },

  getLocalAccounts() {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    return raw ? JSON.parse(raw) : {};
  },

  saveLocalAccounts(accounts) {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  },

  async hashPassword(password) {
    const input = `campus-task:${String(password || "")}`;
    if (globalThis.crypto?.subtle) {
      const data = new TextEncoder().encode(input);
      const digest = await globalThis.crypto.subtle.digest("SHA-256", data);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 0x01000193);
      h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b);
    }
    return `fnv_${(h1 >>> 0).toString(16).padStart(8, "0")}${(h2 >>> 0).toString(16).padStart(8, "0")}`;
  },

  async registerLocalAccount({ email, password, profile }) {
    const key = String(email || "").trim().toLowerCase();
    const accounts = this.getLocalAccounts();
    if (accounts[key]) {
      throw new Error("Este correo ya está registrado localmente. Cambia a 'Iniciar sesión'.");
    }
    accounts[key] = {
      email: key,
      passwordHash: await this.hashPassword(password),
      profile,
    };
    this.saveLocalAccounts(accounts);
    return profile;
  },

  async upsertLocalAccount({ email, password, profile }) {
    const key = String(email || "").trim().toLowerCase();
    const accounts = this.getLocalAccounts();
    accounts[key] = {
      email: key,
      passwordHash: await this.hashPassword(password),
      profile,
    };
    this.saveLocalAccounts(accounts);
    return profile;
  },

  async verifyLocalAccount(email, password) {
    const key = String(email || "").trim().toLowerCase();
    const accounts = this.getLocalAccounts();
    const entry = accounts[key];
    if (!entry) return null;
    const candidateHash = await this.hashPassword(password);
    if (candidateHash !== entry.passwordHash) {
      throw new Error("Contraseña incorrecta.");
    }
    return entry.profile;
  },
};
