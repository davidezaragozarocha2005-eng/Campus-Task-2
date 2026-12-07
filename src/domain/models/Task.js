export const POST_TYPES = ["Tarea", "Evento", "Objeto perdido", "Aviso"];

export const AUDIENCES = [
  "Toda la comunidad",
  "Solo Estudiantes",
  "Solo Docentes y Coordinación",
  "Solo Personal / TI",
];

export const ROLES = [
  "Estudiante",
  "Docente",
  "Coordinador",
  "Administrativo",
  "Soporte TI",
  "Mantenimiento / Operativo",
  "Administrador",
];

export const ADMIN_ROLES = ["Administrador", "Coordinador", "Soporte TI"];

export function canDeletePost(post, user) {
  if (!user) return false;
  if (post.requesterEmail === user.email) return true;
  return ADMIN_ROLES.includes(user.role);
}

export function canUserSeePost(post, user) {
  const audience = post.audience || "Toda la comunidad";
  if (audience === "Toda la comunidad") return true;
  if (user && post.requesterEmail === user.email) return true;
  const role = user?.role || "Estudiante";
  if (role === "Administrador") return true;
  if (audience === "Solo Estudiantes") return role === "Estudiante";
  if (audience === "Solo Docentes y Coordinación") {
    return role === "Docente" || role === "Coordinador";
  }
  if (audience === "Solo Personal / TI") {
    return ["Administrativo", "Soporte TI", "Mantenimiento / Operativo"].includes(role);
  }
  return true;
}

function generateTaskId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `task-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createTask({
  id = generateTaskId(),
  type = "Tarea",
  audience = "Toda la comunidad",
  title,
  description,
  reward = 0,
  location,
  deadline,
  authorName = "Usuario",
  authorRole = "Estudiante",
  requesterEmail,
  imageDataUrl = "",
  likes = 0,
  likedByMe = false,
  reported = false,
  status = "Disponible",
  messages = [],
  createdAt = new Date().toISOString(),
}) {
  return {
    id,
    type,
    audience,
    title,
    description,
    reward: Number(reward || 0),
    location,
    deadline,
    authorName,
    authorRole,
    requesterEmail,
    imageDataUrl,
    likes,
    likedByMe,
    reported,
    status,
    messages,
    createdAt,
  };
}
