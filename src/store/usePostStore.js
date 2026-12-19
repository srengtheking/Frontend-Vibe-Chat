import auth from './useAuthStore';
import { create } from 'zustand';
import { postService } from '../services/api';

let feedVersion = 0;
const usePostStore = create((set, get) => ({
  posts: [],
  trendingPosts: [],
  profilePosts: [],
  currentPost: null,
  currentPage: 1,
  lastPage: 1,
  hasMore: true,
  searchQuery: '',
  loading: false,
  error: null,

  setSearchQuery: (query) => set({ searchQuery: query }),

  fetchPosts: async (page = 1, search = '', append = false) => {
    const version = ++feedVersion;
    set({ loading: true, error: null });
    try {
      const res = await postService.getAll(page, search);
      if (version !== feedVersion) return;
      const { data, meta } = res.data;

      set((state) => ({
        posts: append ? [...new Map([...state.posts, ...data].map((p) => [p.id, p])).values()] : data,
        currentPage: meta.next_cursor,
        lastPage: meta.last_page,
        hasMore: !!meta.next_cursor,
        loading: false,
      }));
    } catch {
      if (version === feedVersion) set({ error: 'Failed to load feed posts.', loading: false });
    }
  },

  fetchPostById: async (id) => {
    set({ loading: true, error: null, currentPost: null });
    try {
      const res = await postService.getById(id);
      const post = res.data.data;
      set({ currentPost: post, loading: false });
      return post;
    } catch {
      set({ error: 'Failed to load post details.', loading: false });
      return null;
    }
  },

  fetchTrending: async () => {
    try {
      const res = await postService.getTrending(5);
      set({ trendingPosts: res.data.data });
    } catch (err) {
      console.error('Failed to load trending posts', err);
    }
  },

  createPost: async (content, mediaFile = null, anonymous) => {
    set({ error: null });
    try {
      const res = await postService.create(content, mediaFile, anonymous);
      const newPost = res.data.data;
      set((state) => ({
        posts: [newPost, ...state.posts.filter((p) => p.id !== newPost.id)],
        pending: state.pending?.filter((i) => i !== newPost.id),
      }));
      return true;
    } catch (err) {
      const errors = err.response?.data?.errors;
      const errMsg =
        errors?.content?.[0] || errors?.media?.[0] || err.response?.data?.message || 'Failed to submit post.';
      set({ error: errMsg });
      return false;
    }
  },

  updatePost: async (id, content) => {
    set({ error: null });
    try {
      const res = await postService.update(id, content);
      get().syncPost(res.data.data);
      return true;
    } catch (err) {
      const errMsg =
        err.response?.data?.errors?.content?.[0] || err.response?.data?.message || 'Failed to edit post.';
      set({ error: errMsg });
      return false;
    }
  },

  deletePost: async (id) => {
    try {
      await postService.delete(id);
      auth.setState((s) => ({ viewedGuestPosts: s.viewedGuestPosts.filter((p) => p.id !== id) }));
      set((state) => ({
        profilePosts: state.profilePosts.filter((p) => p.id !== id),
        trendingPosts: state.trendingPosts.filter((p) => p.id !== id),
        posts: state.posts.filter((post) => post.id !== id),
        currentPost: state.currentPost && state.currentPost.id === id ? null : state.currentPost,
      }));
      return true;
    } catch (err) {
      console.error('Failed to delete post', err);
      return false;
    }
  },

  syncPost: (post) => {
    const merge = (p) => (p?.id === post.id ? post : p);
    auth.setState((s) => ({ viewedGuestPosts: s.viewedGuestPosts.map(merge) }));
    set((state) => ({
      posts: state.posts.map(merge),
      profilePosts: state.profilePosts.map(merge),
      trendingPosts: state.trendingPosts.map(merge),
      currentPost: merge(state.currentPost),
    }));
  },
}));
export default usePostStore;
