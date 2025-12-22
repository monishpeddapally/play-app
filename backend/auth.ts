import { create, findByEmail } from './db';

async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return hashHex;
}

function generateId(): string {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return Array.from(array).map(b => b.toString(16).padStart(2, '0')).join('');
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role?: string;
  stats: {
    games: number;
    hours: number;
    level: string;
  };
}

export async function registerUser(name: string, email: string, password: string): Promise<AuthUser> {
  console.log('[Backend Auth] Registering user:', email);
  
  const existingUser = await findByEmail(email);
  if (existingUser) {
    throw new Error('User already exists');
  }
  
  const hashedPassword = await hashPassword(password);
  const userId = generateId();
  
  const userData = {
    id: userId,
    name,
    email,
    password: hashedPassword,
    stats: {
      games: 0,
      hours: 0,
      level: 'Beginner',
    },
    created_at: new Date().toISOString(),
  };
  
  const user = await create('users', userData);
  console.log('[Backend Auth] User created:', user.id);
  
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    stats: user.stats,
  };
}

export async function loginUser(email: string, password: string): Promise<AuthUser> {
  console.log('[Backend Auth] Logging in user:', email);
  
  const user = await findByEmail(email);
  if (!user) {
    throw new Error('Invalid email or password');
  }
  
  const hashedPassword = await hashPassword(password);
  if (user.password !== hashedPassword) {
    throw new Error('Invalid email or password');
  }
  
  console.log('[Backend Auth] Login successful');
  
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    stats: user.stats,
  };
}
