import Surreal from 'surrealdb.js';

const db = new Surreal();

let isConnected = false;

export async function connectDB() {
  if (isConnected) return db;

  try {
    const endpoint = process.env.EXPO_PUBLIC_RORK_DB_ENDPOINT;
    const namespace = process.env.EXPO_PUBLIC_RORK_DB_NAMESPACE;
    const token = process.env.EXPO_PUBLIC_RORK_DB_TOKEN;

    if (!endpoint || !namespace || !token) {
      throw new Error('Database configuration missing');
    }

    await db.connect(endpoint, {
      namespace,
      database: 'main',
      auth: { token },
    });

    isConnected = true;
    console.log('Database connected successfully');
    return db;
  } catch (error) {
    console.error('Database connection error:', error);
    throw error;
  }
}

export { db };
