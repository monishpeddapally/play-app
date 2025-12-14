import { create, findByEmail } from '@/backend/db';
import { v4 as uuidv4 } from 'uuid';

async function hashPassword(password: string): Promise<string> {
  const cryptoImpl = typeof window !== 'undefined' ? window.crypto : (globalThis as any).crypto;
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await cryptoImpl.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return hashHex;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  stats: {
    games: number;
    hours: number;
    level: string;
  };
}

export async function registerUser(name: string, email: string, password: string): Promise<AuthUser> {
  console.log('Registering user:', email);
  
  const existingUser = await findByEmail(email);
  if (existingUser) {
    throw new Error('User already exists');
  }
  
  const hashedPassword = await hashPassword(password);
  
  const userData = {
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
  
  const user = await create('users', {
    id: uuidv4(),
    ...userData,
  });
  console.log('User created:', user);
  
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    stats: user.stats,
  };
}

export async function loginUser(email: string, password: string): Promise<AuthUser> {
  console.log('Logging in user:', email);
  
  const user = await findByEmail(email);
  if (!user) {
    throw new Error('Invalid email or password');
  }
  
  const hashedPassword = await hashPassword(password);
  if (user.password !== hashedPassword) {
    throw new Error('Invalid email or password');
  }
  
  console.log('Login successful');
  
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    stats: user.stats,
  };
}
