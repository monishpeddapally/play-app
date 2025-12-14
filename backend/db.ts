interface DBConfig {
  endpoint: string;
  namespace: string;
  database: string;
  token: string;
}

interface SurrealResponse<T = any> {
  time: string;
  status: string;
  result: T;
}

let config: DBConfig | null = null;

export async function connectDB() {
  if (config) return config;

  const endpoint = process.env.EXPO_PUBLIC_RORK_DB_ENDPOINT;
  const namespace = process.env.EXPO_PUBLIC_RORK_DB_NAMESPACE;
  const token = process.env.EXPO_PUBLIC_RORK_DB_TOKEN;

  if (!endpoint || !namespace || !token) {
    throw new Error('Database configuration missing');
  }

  config = {
    endpoint,
    namespace,
    database: 'main',
    token,
  };

  console.log('Database configured successfully');
  return config;
}

export async function query<T = any>(sql: string, vars?: Record<string, any>): Promise<SurrealResponse<T>[]> {
  const cfg = await connectDB();
  
  const response = await fetch(`${cfg.endpoint}/sql`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'NS': cfg.namespace,
      'DB': cfg.database,
      'Authorization': `Bearer ${cfg.token}`,
    },
    body: JSON.stringify({ query: sql, vars: vars || {} }),
  });

  if (!response.ok) {
    const error = await response.text();
    console.error('Database query error:', error);
    throw new Error(`Database error: ${error}`);
  }

  const data = await response.json();
  return data;
}

export async function initializeDB() {
  try {
    await query(`
      DEFINE TABLE users SCHEMAFULL;
      DEFINE FIELD name ON TABLE users TYPE string;
      DEFINE FIELD email ON TABLE users TYPE string;
      DEFINE FIELD password ON TABLE users TYPE string;
      DEFINE FIELD stats ON TABLE users TYPE object;
      DEFINE FIELD createdAt ON TABLE users TYPE string;
      DEFINE INDEX email_idx ON TABLE users COLUMNS email UNIQUE;
      
      DEFINE TABLE bookings SCHEMAFULL;
      DEFINE FIELD userId ON TABLE bookings TYPE string;
      DEFINE FIELD venueId ON TABLE bookings TYPE string;
      DEFINE FIELD date ON TABLE bookings TYPE string;
      DEFINE FIELD timeSlot ON TABLE bookings TYPE string;
      DEFINE FIELD status ON TABLE bookings TYPE string;
    `);
    console.log('Database tables initialized');
  } catch (error) {
    console.error('Failed to initialize database:', error);
  }
}

export async function create<T = any>(table: string, data: Record<string, any>): Promise<T> {
  const keys = Object.keys(data);
  const values = keys.map(key => {
    const value = data[key];
    if (typeof value === 'string') {
      return `${key} = "${value.replace(/"/g, '\\"')}"`;
    } else if (typeof value === 'object') {
      return `${key} = ${JSON.stringify(value)}`;
    } else {
      return `${key} = ${value}`;
    }
  }).join(', ');
  
  const sql = `CREATE ${table} SET ${values};`;
  
  console.log('Executing SQL:', sql);
  
  const results = await query<T[]>(sql);
  
  const firstResult = results[0];
  if (!firstResult?.result || !Array.isArray(firstResult.result) || firstResult.result.length === 0) {
    throw new Error('Failed to create record');
  }
  
  return firstResult.result[0];
}

export async function findByEmail(email: string): Promise<any> {
  const sql = `SELECT * FROM users WHERE email = "${email.replace(/"/g, '\\"')}";`;
  const results = await query(sql);
  
  const firstResult = results[0];
  if (!firstResult?.result || !Array.isArray(firstResult.result) || firstResult.result.length === 0) {
    return null;
  }
  
  return firstResult.result[0];
}

export async function updateUser(userId: string, data: Record<string, any>): Promise<any> {
  const keys = Object.keys(data);
  const values = keys.map(key => {
    const value = data[key];
    if (typeof value === 'string') {
      return `${key} = "${value.replace(/"/g, '\\"')}"`;
    } else if (typeof value === 'object') {
      return `${key} = ${JSON.stringify(value)}`;
    } else {
      return `${key} = ${value}`;
    }
  }).join(', ');
  
  const sql = `UPDATE ${userId} SET ${values};`;
  console.log('Updating user:', sql);
  
  const results = await query(sql);
  const firstResult = results[0];
  
  if (!firstResult?.result || !Array.isArray(firstResult.result) || firstResult.result.length === 0) {
    throw new Error('Failed to update user');
  }
  
  return firstResult.result[0];
}

export async function getUser(userId: string): Promise<any> {
  const sql = `SELECT * FROM ${userId};`;
  const results = await query(sql);
  
  const firstResult = results[0];
  if (!firstResult?.result || !Array.isArray(firstResult.result) || firstResult.result.length === 0) {
    return null;
  }
  
  return firstResult.result[0];
}
