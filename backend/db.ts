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
  
  let processedSql = sql;
  if (vars) {
    for (const [key, value] of Object.entries(vars)) {
      const placeholder = `${key}`;
      const jsonValue = JSON.stringify(value);
      processedSql = processedSql.replace(new RegExp(`\\${placeholder}`, 'g'), jsonValue);
    }
  }
  
  const response = await fetch(`${cfg.endpoint}/sql`, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain',
      'Accept': 'application/json',
      'NS': cfg.namespace,
      'DB': cfg.database,
      'Authorization': `Bearer ${cfg.token}`,
    },
    body: processedSql,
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
      DEFINE TABLE IF NOT EXISTS users SCHEMAFULL;
      DEFINE FIELD IF NOT EXISTS name ON TABLE users TYPE string;
      DEFINE FIELD IF NOT EXISTS email ON TABLE users TYPE string;
      DEFINE FIELD IF NOT EXISTS password ON TABLE users TYPE string;
      DEFINE FIELD IF NOT EXISTS stats ON TABLE users TYPE object;
      DEFINE INDEX IF NOT EXISTS email_idx ON TABLE users COLUMNS email UNIQUE;
      
      DEFINE TABLE IF NOT EXISTS bookings SCHEMAFULL;
      DEFINE FIELD IF NOT EXISTS userId ON TABLE bookings TYPE string;
      DEFINE FIELD IF NOT EXISTS venueId ON TABLE bookings TYPE string;
      DEFINE FIELD IF NOT EXISTS date ON TABLE bookings TYPE string;
      DEFINE FIELD IF NOT EXISTS timeSlot ON TABLE bookings TYPE string;
      DEFINE FIELD IF NOT EXISTS status ON TABLE bookings TYPE string;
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
