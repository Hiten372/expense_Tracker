import bcrypt from 'bcrypt';
import { timed } from '../performance.js';

const workFactor = 12;
const publicUser = ({ id, email }) => ({ id, email });

function credentials(body) {
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !password || Buffer.byteLength(password) > 72) return null;
  return { email, password };
}

export function authController(store, session) {
  // Precomputed cost-12 hash for a discarded random password. Always compare on a miss.
  const dummyHash = '$2b$12$80KLK02xzCM38B4cUrKWL.yFN1tJLos.WdrDJy1aXuB/dK24ML/QO';
  return {
    async register(req, res) {
      const input = credentials(req.body);
      if (!input || input.password.length < 8) {
        return res.status(400).json({ error: 'Enter a valid email and a password of at least 8 characters and at most 72 UTF-8 bytes.' });
      }
      const passwordHash = await timed('bcrypt.hash', () => bcrypt.hash(input.password, workFactor));
      let user;
      try {
        user = await store.createUser(input.email, passwordHash);
      } catch (error) {
        if (error.code === 11000) return res.status(409).json({ error: 'An account with that email already exists.' });
        throw error;
      }
      session.issue(res, user.id);
      res.status(201).json({ user: publicUser(user) });
    },
    async login(req, res) {
      const input = credentials(req.body);
      if (!input) return res.status(401).json({ error: 'Email or password is incorrect.' });
      const user = await store.findUserByEmail(input.email);
      const hash = user?.passwordHash || dummyHash;
      const matches = await timed('bcrypt.compare', () => bcrypt.compare(input.password, hash));
      if (!user || !matches) return res.status(401).json({ error: 'Email or password is incorrect.' });
      session.issue(res, user.id);
      res.json({ user: publicUser(user) });
    },
    async current(req, res) {
      const user = await store.findUser(req.userId);
      if (!user) {
        session.clear(res);
        return res.status(401).json({ error: 'Sign in to continue.' });
      }
      res.json({ user: publicUser(user) });
    },
    logout(_req, res) {
      session.clear(res);
      res.status(204).end();
    },
  };
}
