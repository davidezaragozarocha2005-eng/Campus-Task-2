import { db, firestoreApi } from "./firebaseConfig.js";

const TASKS_COL = "tasks";
const USERS_COL = "users";

export const taskApi = {
  async fetchTasks() {
    const q = firestoreApi.query(
      firestoreApi.collection(db, TASKS_COL),
      firestoreApi.orderBy("createdAt", "desc")
    );
    const snap = await firestoreApi.getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  },

  async createTask(task) {
    const ref = firestoreApi.doc(db, TASKS_COL, task.id);
    await firestoreApi.setDoc(ref, task);
    return task;
  },

  async updateTask(id, changes) {
    const ref = firestoreApi.doc(db, TASKS_COL, id);
    await firestoreApi.updateDoc(ref, changes);
    return true;
  },

  async deleteTask(id) {
    const ref = firestoreApi.doc(db, TASKS_COL, id);
    await firestoreApi.deleteDoc(ref);
    return true;
  },

  async saveUserProfile(user) {
    const ref = firestoreApi.doc(db, USERS_COL, user.email);
    await firestoreApi.setDoc(ref, user, { merge: true });
    return user;
  },

  async fetchUserProfile(email) {
    const ref = firestoreApi.doc(db, USERS_COL, email);
    const snap = await firestoreApi.getDoc(ref);
    return snap.exists() ? snap.data() : null;
  },
};
