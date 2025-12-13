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
    body: JSON.stringify({ query: sql, vars }),
  });

  if (!response.ok) {
    const error = await response.text();
    console.error('Database query error:', error);
    throw new Error(`Database error: ${error}`);
  }

  const data = await response.json();
  return data;
}

export async function create<T = any>(table: string, data: Record<string, any>): Promise<T> {
  const cfg = await connectDB();
  
  const response = await fetch(`${cfg.endpoint}/key/${table}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'NS': cfg.namespace,
      'DB': cfg.database,
      'Authorization': `Bearer ${cfg.token}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.text();
    console.error('Database create error:', error);
    throw new Error(`Database error: ${error}`);
  }

  const result = await response.json();
  return result[0];
}
