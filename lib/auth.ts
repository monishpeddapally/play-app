import { create, findByEmail } from '@/backend/db';
import { v4 as uuidv4 } from 'uuid';
import * as Crypto from 'expo-crypto';

async function hashPassword(password: string): Promise<string> {
  const hash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    password
  );
  return hash;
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
