import test from "node:test";
import assert from "node:assert/strict";
import { moderationService } from "../src/domain/services/moderationService.js";
import { makeTaskUseCases } from "../src/domain/usecases/taskUseCases.js";
import { canDeletePost, canUserSeePost } from "../src/domain/models/Task.js";

test("Moderación rechaza texto vacío o solo espacios", () => {
  assert.equal(moderationService.validateText("").allowed, false);
  assert.equal(moderationService.validateText("   \n  ").allowed, false);
});

test("Moderación bloquea palabras prohibidas con y sin acentos o mayúsculas", () => {
  const offensive = [
    "Eres un idiota",
    "contenido GORE",
    "No seas estúpido",
    "Subiendo pornografía",
    "PÉNDEJO",
    "esto es mierda",
  ];
  for (const text of offensive) {
    const res = moderationService.validateText(text);
    assert.equal(res.allowed, false, `Debió bloquear: ${text}`);
  }
});

test("Moderación bloquea enlaces externos http y https", () => {
  assert.equal(moderationService.validateText("Entra a http://spam.test").allowed, false);
  assert.equal(moderationService.validateText("Visita https://phishing.example").allowed, false);
});

test("Moderación sanitiza caracteres HTML peligrosos contra XSS", () => {
  const res = moderationService.validateText(`<script>alert("xss")</script> 'hola'`);
  assert.equal(res.allowed, true);
  assert.equal(res.cleanText, "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &#39;hola&#39;");
});

test("Casos de uso aplican moderación en publicaciones, ubicación, comentarios y reportes", async () => {
  const store = [];
  const repo = {
    getAll: async () => store,
    create: async (t) => {
      store.push(t);
      return t;
    },
    update: async (id, changes) => {
      const idx = store.findIndex((t) => t.id === id);
      if (idx >= 0) store[idx] = { ...store[idx], ...changes };
      return store[idx];
    },
    delete: async (id) => {
      const idx = store.findIndex((t) => t.id === id);
      if (idx >= 0) store.splice(idx, 1);
      return true;
    },
  };
  const useCases = makeTaskUseCases(repo);

  // Rechaza insulto con acento en título
  await assert.rejects(
    () =>
      useCases.publishTask({
        type: "Tarea",
        title: "No seas estúpido",
        description: "Descripción válida",
        reward: 20,
        location: "Biblioteca",
        deadline: "Hoy 15:00",
        requesterEmail: "user@my.uvm.edu.mx",
      }),
    /moderación automática/i
  );

  // Rechaza enlace externo en ubicación
  await assert.rejects(
    () =>
      useCases.publishTask({
        type: "Aviso",
        title: "Aviso válido",
        description: "Descripción válida",
        reward: 0,
        location: "https://sitio-externo.test",
        deadline: "Hoy",
        requesterEmail: "user@my.uvm.edu.mx",
      }),
    /enlaces externos/i
  );

  // Sanitiza HTML en título, ubicación y autor
  const created = await useCases.publishTask({
    type: "Tarea",
    title: "<b>Copias</b>",
    description: "5 hojas en opalina",
    reward: 25,
    location: "<img src=x> Edificio A",
    deadline: "Hoy 16:00",
    authorName: "<script>Ana</script>",
    requesterEmail: "ana@my.uvm.edu.mx",
  });
  assert.equal(created.title, "&lt;b&gt;Copias&lt;/b&gt;");
  assert.equal(created.location, "&lt;img src=x&gt; Edificio A");
  assert.equal(created.authorName, "&lt;script&gt;Ana&lt;/script&gt;");

  // Rechaza comentario con enlace o grosería con acento
  await assert.rejects(
    () => useCases.addChatMessage(created.id, "Ana", "Mira https://evil.test"),
    /enlaces externos/i
  );
  await assert.rejects(
    () => useCases.addChatMessage(created.id, "Ana", "qué estúpido"),
    /moderación automática/i
  );

  // Reportar marca la publicación como reportada
  await useCases.reportPost(created.id);
  assert.equal(store[0].reported, true);
});

test("Permisos de visibilidad y borrado respetan roles e identidad", () => {
  const post = { requesterEmail: "doc@uvm.mx", audience: "Solo Docentes y Coordinación" };
  assert.equal(canUserSeePost(post, { email: "est@uvm.mx", role: "Estudiante" }), false);
  assert.equal(canUserSeePost(post, { email: "otro@uvm.mx", role: "Docente" }), true);
  assert.equal(canDeletePost(post, { email: "est@uvm.mx", role: "Estudiante" }), false);
  assert.equal(canDeletePost(post, { email: "admin@uvm.mx", role: "Administrador" }), true);
});
