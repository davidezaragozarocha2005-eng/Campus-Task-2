import { canDeletePost, createTask } from "../models/Task.js";
import { moderationService } from "../services/moderationService.js";

export function makeTaskUseCases(repository) {
  return {
    listTasks: () => repository.getAll(),

    publishTask: async (payload) => {
      const titleCheck = moderationService.validateText(payload.title);
      if (!titleCheck.allowed) throw new Error(titleCheck.reason);

      const descCheck = moderationService.validateText(payload.description);
      if (!descCheck.allowed) throw new Error(descCheck.reason);

      if (!payload.location) {
        throw new Error("Indica una ubicación o punto de encuentro.");
      }
      const locationCheck = moderationService.validateText(payload.location);
      if (!locationCheck.allowed) throw new Error(locationCheck.reason);

      let cleanDeadline = "";
      if (payload.deadline) {
        const deadlineCheck = moderationService.validateText(payload.deadline);
        if (!deadlineCheck.allowed) throw new Error(deadlineCheck.reason);
        cleanDeadline = deadlineCheck.cleanText;
      }

      if (payload.imageDataUrl) {
        const imgCheck = await moderationService.moderateImageWithCloudAI(payload.imageDataUrl);
        if (!imgCheck.safe) throw new Error("La imagen fue rechazada por las políticas de seguridad.");
      }

      const reward = Number(payload.reward || 0);
      if (payload.type === "Tarea" && reward < 10) {
        throw new Error("Las tareas requieren una recompensa mínima de $10 MXN.");
      }
      if (reward > 0 && reward < 10) {
        throw new Error("Si ofreces recompensa, el monto mínimo es de $10 MXN.");
      }

      return repository.create(
        createTask({
          ...payload,
          title: titleCheck.cleanText,
          description: descCheck.cleanText,
          location: locationCheck.cleanText,
          deadline: cleanDeadline,
          authorName: moderationService.sanitizePlainText(payload.authorName || "Usuario"),
          authorRole: moderationService.sanitizePlainText(payload.authorRole || "Estudiante"),
          reward,
        })
      );
    },

    acceptTask: (id) => repository.update(id, { status: "En proceso" }),

    completeTask: (id) => repository.update(id, { status: "Completada" }),

    toggleLike: async (id) => {
      const tasks = await repository.getAll();
      const target = tasks.find((t) => t.id === id);
      if (!target) return;
      const likedByMe = !target.likedByMe;
      const likes = Math.max(0, (target.likes || 0) + (likedByMe ? 1 : -1));
      return repository.update(id, { likedByMe, likes });
    },

    reportPost: (id) => repository.update(id, { reported: true }),

    addChatMessage: async (id, sender, rawText) => {
      const check = moderationService.validateText(rawText);
      if (!check.allowed) throw new Error(check.reason);

      const tasks = await repository.getAll();
      const target = tasks.find((t) => t.id === id);
      if (!target) throw new Error("Publicación no encontrada.");
      const updated = [
        ...(target.messages || []),
        {
          sender: moderationService.sanitizePlainText(sender),
          text: check.cleanText,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ];
      return repository.update(id, { messages: updated });
    },

    removeTask: async (id, user) => {
      const tasks = await repository.getAll();
      const target = tasks.find((t) => t.id === id);
      if (!target) throw new Error("Publicación no encontrada.");
      if (!canDeletePost(target, user)) {
        throw new Error("Solo el autor o un Administrador puede eliminar esta publicación.");
      }
      return repository.delete(id);
    },
  };
}
