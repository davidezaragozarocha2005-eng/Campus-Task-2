import { TaskRepository } from "../../domain/repository/TaskRepository.js";
import { cacheStorage } from "../local/cacheStorage.js";
import { taskApi } from "../remote/taskApi.js";

/**
 * Estrategia Network-Bound-Resource / Offline-First con Cloud Firestore:
 * Responde rápido desde caché local y sincroniza operaciones CRUD con Firebase.
 */
export class TaskRepositoryImpl extends TaskRepository {
  async getAll() {
    const localTasks = cacheStorage.getTasks();
    if (navigator.onLine) {
      try {
        const remoteTasks = await taskApi.fetchTasks();
        if (remoteTasks.length > 0) {
          cacheStorage.saveTasks(remoteTasks);
          return remoteTasks;
        }
      } catch (err) {
        console.warn("Firestore offline/fallback:", err.message);
      }
    }
    return localTasks;
  }

  async create(task) {
    const tasks = cacheStorage.getTasks();
    const next = [task, ...tasks];
    cacheStorage.saveTasks(next);
    if (navigator.onLine) {
      try {
        await taskApi.createTask(task);
      } catch (err) {
        console.warn("Error guardando tarea en Firestore:", err.message);
      }
    }
    return task;
  }

  async update(id, changes) {
    const tasks = cacheStorage.getTasks();
    const next = tasks.map((t) => (t.id === id ? { ...t, ...changes } : t));
    cacheStorage.saveTasks(next);
    if (navigator.onLine) {
      try {
        await taskApi.updateTask(id, changes);
      } catch (err) {
        console.warn("Error actualizando tarea en Firestore:", err.message);
      }
    }
    return next.find((t) => t.id === id);
  }

  async delete(id) {
    const tasks = cacheStorage.getTasks();
    const next = tasks.filter((t) => t.id !== id);
    cacheStorage.saveTasks(next);
    if (navigator.onLine) {
      try {
        await taskApi.deleteTask(id);
      } catch (err) {
        console.warn("Error eliminando tarea en Firestore:", err.message);
      }
    }
    return true;
  }
}
