// Mock backend persisted in localStorage. Mirrors the shape the real REST API
// will return, so swapping to real HTTP calls later only touches services/api.js.
import { STATUS } from '../utils/constants.js';
import { compressImage } from '../utils/image.js';

const KEYS = {
  complaints: 'gc_complaints',
  groups: 'gc_groups',
  members: 'gc_members',
  shgUsers: 'gc_shg_users',
};

const delay = (ms = 250) => new Promise((r) => setTimeout(r, ms));
const read = (k) => JSON.parse(localStorage.getItem(k) || '[]');
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const fail = (message, status = 400) => Object.assign(new Error(message), { status });

function newComplaintId() {
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `GC-${stamp}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}

function authCheck(token, kind) {
  if (!token) throw fail('Please login first.', 401);
  const [type, userId] = token.split(':');
  if (kind && type !== kind) throw fail('Not authorized.', 403);
  return userId;
}

const authFor = (userKey, tokenType) => ({
  async signup({ fullName, userId, password }) {
    await delay();
    const users = read(userKey);
    if (users.some((u) => u.userId.toLowerCase() === userId.toLowerCase()))
      throw fail('This User ID is already taken.', 409);
    users.push({ fullName, userId, password });
    write(userKey, users);
    return { message: 'Account created' };
  },
  async login({ userId, password }) {
    await delay();
    const u = read(userKey).find((x) => x.userId.toLowerCase() === userId.toLowerCase() && x.password === password);
    if (!u) throw fail('Invalid User ID or Password.', 401);
    return { token: `${tokenType}:${u.userId}`, user: { userId: u.userId, fullName: u.fullName } };
  },
  async me(token) {
    await delay(50);
    const userId = authCheck(token, tokenType);
    const u = read(userKey).find((x) => x.userId === userId);
    if (!u) throw fail('Session expired.', 401);
    return { user: { userId: u.userId, fullName: u.fullName } };
  },
});

export const mockApi = {
  memberAuth: authFor(KEYS.members, 'member'),
  shgAuth: authFor(KEYS.shgUsers, 'shg'),

  complaints: {
    async list() {
      await delay();
      return { complaints: read(KEYS.complaints).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)) };
    },
    async create(payload) {
      await delay();
      const complaint = {
        id: newComplaintId(),
        ...payload,
        photo: payload.photo ? await compressImage(payload.photo) : '',
        status: STATUS.PENDING,
        statusMessage: 'Complaint is waiting for review by Gram Panchayat Members.',
        submittedAt: new Date().toISOString(),
      };
      write(KEYS.complaints, [...read(KEYS.complaints), complaint]);
      return { complaint };
    },
    async accept(id, token) {
      await delay();
      authCheck(token, 'member');
      return update(id, (c) => ({
        ...c,
        status: STATUS.ACCEPTED,
        acceptedAt: new Date().toISOString(),
        statusMessage: 'Complaint Accepted by Gram Panchayat Members',
      }));
    },
    async solve(id, { solvedPhoto, resolution }, token) {
      await delay();
      authCheck(token, 'member');
      solvedPhoto = solvedPhoto ? await compressImage(solvedPhoto) : null;
      return update(id, (c) => ({
        ...c,
        status: STATUS.SOLVED,
        solvedAt: new Date().toISOString(),
        solvedPhoto,
        resolution,
        statusMessage: 'Complaint solved by Gram Panchayat Members',
      }));
    },
    async remove(id, token) {
      await delay();
      authCheck(token, 'member');
      write(KEYS.complaints, read(KEYS.complaints).filter((c) => c.id !== id));
      return { message: 'Deleted' };
    },
    async feedback(id, { rating, comment }) {
      await delay();
      return update(id, (c) => {
        if (c.status !== STATUS.SOLVED) throw fail('Feedback is allowed only after the complaint is solved.');
        if (c.feedback) throw fail('Feedback has already been submitted.');
        return { ...c, feedback: { rating, comment, submittedAt: new Date().toISOString() } };
      });
    },
  },

  groups: {
    async list(token) {
      await delay();
      authCheck(token);
      return { groups: read(KEYS.groups).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) };
    },
    async create(payload, token) {
      await delay();
      authCheck(token);
      const group = { id: `SHG-${Date.now().toString(36).toUpperCase()}`, ...payload, createdAt: new Date().toISOString() };
      write(KEYS.groups, [...read(KEYS.groups), group]);
      return { group };
    },
    async remove(id, token) {
      await delay();
      authCheck(token);
      write(KEYS.groups, read(KEYS.groups).filter((g) => g.id !== id));
      return { message: 'Deleted' };
    },
  },
};

function update(id, fn) {
  const all = read(KEYS.complaints);
  const i = all.findIndex((c) => c.id === id);
  if (i < 0) throw fail('Complaint not found.', 404);
  all[i] = fn(all[i]);
  write(KEYS.complaints, all);
  return { complaint: all[i] };
}
