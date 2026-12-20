import { create } from 'zustand';
import client from '../api/client';
let generation = 0;
const initial = { items: [], cursor: null, count: 0, error: false, busy: false };
const inbox = create((set, get) => ({
  ...initial,
  reset() {
    generation++;
    set(initial);
  },
  async load(more = false) {
    if (more && (get().busy || !get().cursor)) return;
    const key = ++generation;
    set({ busy: true });
    try {
      const [{ data }, total] = await Promise.all([
        client.get('/notifications', { params: { cursor: more ? get().cursor : null } }),
        client.get('/notifications/unread-count'),
      ]);
      if (key !== generation) return;
      set({
        items: more ? [...get().items, ...data.data] : data.data,
        cursor: data.next_cursor,
        count: total.data.count,
        error: false,
        busy: false,
      });
      return data.data;
    } catch {
      if (key === generation) set({ error: true, busy: false });
    }
  },
  async read(id) {
    const key = generation;
    try {
      const { data } = await client.post(id ? '/notifications/' + id + '/read' : '/notifications/read-all');
      if (key !== generation) return;
      set({
        count: data.count,
        items: get().items.map((n) => (!id || n.id === id ? { ...n, read_at: true } : n)),
      });
    } catch {
      set({ error: true });
    }
  },
}));
export default inbox;
