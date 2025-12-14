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
  
  let finalSql = sql;
  if (vars && Object.keys(vars).length > 0) {
    Object.entries(vars).forEach(([key, value]) => {
      const replacement = typeof value === 'string' ? `"${value}"` : JSON.stringify(value);
      finalSql = finalSql.replace(new RegExp(`\\${key}`, 'g'), replacement);
    });
  }
  
  console.log('Executing SQL:', finalSql.substring(0, 200));
  
  const response = await fetch(`${cfg.endpoint}/sql`, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain',
      'Accept': 'application/json',
      'NS': cfg.namespace,
      'DB': cfg.database,
      'Authorization': `Bearer ${cfg.token}`,
    },
    body: finalSql,
  });

  if (!response.ok) {
    const error = await response.text();
    console.error('Database query error:', error);
    throw new Error(`Database error: ${error}`);
  }

  const data = await response.json();
  console.log('Query result:', JSON.stringify(data).substring(0, 200));
  return data;
}

export async function initializeDB() {
  try {
    console.log('Starting database initialization...');
    
    const cfg = await connectDB();
    
    // First, define the database itself at the namespace level
    const defineDbResponse = await fetch(`${cfg.endpoint}/sql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain',
        'Accept': 'application/json',
        'NS': cfg.namespace,
        'Authorization': `Bearer ${cfg.token}`,
      },
      body: `DEFINE DATABASE IF NOT EXISTS ${cfg.database};`,
    });
    
    if (!defineDbResponse.ok) {
      const error = await defineDbResponse.text();
      console.error('Failed to define database:', error);
      throw new Error(`Failed to define database: ${error}`);
    }
    
    const defineDbResult = await defineDbResponse.json();
    console.log('Database defined:', JSON.stringify(defineDbResult));
    
    // Now create tables within the database
    const initQuery = `
      DEFINE TABLE IF NOT EXISTS users SCHEMALESS;
      DEFINE TABLE IF NOT EXISTS bookings SCHEMALESS;
      DEFINE INDEX IF NOT EXISTS email_idx ON TABLE users COLUMNS email UNIQUE;
    `;
    
    const result = await query(initQuery);
    console.log('Database initialization result:', JSON.stringify(result));
    console.log('Database tables initialized successfully');
    return true;
  } catch (error) {
    console.error('Failed to initialize database:', error);
    throw error;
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
