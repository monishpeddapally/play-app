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
    endpoint: endpoint.endsWith('/') ? endpoint.slice(0, -1) : endpoint,
    namespace,
    database: 'main',
    token,
  };

  console.log('Database configured successfully');
  return config;
}

export async function query<T = any>(
  sql: string, 
  vars?: Record<string, any>, 
  options?: { skipDb?: boolean; skipNs?: boolean }
): Promise<SurrealResponse<T>[]> {
  const cfg = await connectDB();
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'Authorization': `Bearer ${cfg.token}`,
  };

  if (!options?.skipNs && cfg.namespace) {
    headers['NS'] = cfg.namespace;
  }

  if (!options?.skipDb) {
    headers['DB'] = cfg.database;
  }

  // Construct URL carefully. 
  // If endpoint already contains /sql, use it as is.
  // Otherwise append /sql
  let url = cfg.endpoint;
  if (!url.endsWith('/sql') && !url.includes('/sql?')) {
    // If we suspect the endpoint is already a full URL to the query endpoint, we might not want to append /sql
    // But standard SurrealDB HTTP is /sql.
    // We'll assume we need to append it unless it's clearly already there.
    url = `${url}/sql`;
  }
  
  // Log request (sanitize token)
  console.log(`DB Query to: ${url} (NS: ${headers['NS'] || 'none'}, DB: ${headers['DB'] || 'none'})`);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000); // 15s timeout

  try {
    let response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({ query: sql, vars: vars || {} }),
      signal: controller.signal,
    });

    // RETRY LOGIC: If 404 and we appended /sql, try without /sql
    if (response.status === 404 && url.endsWith('/sql')) {
        console.log('Got 404 with /sql, retrying without /sql...');
        const retryUrl = url.slice(0, -4); // Remove /sql
        const retryController = new AbortController();
        const retryTimeoutId = setTimeout(() => retryController.abort(), 15000);
        
        try {
            const retryResponse = await fetch(retryUrl, {
                method: 'POST',
                headers,
                body: JSON.stringify({ query: sql, vars: vars || {} }),
                signal: retryController.signal,
            });
            clearTimeout(retryTimeoutId);
            if (retryResponse.ok || retryResponse.status !== 404) {
                // If it worked or at least didn't 404 (maybe 403 or 500), use this response
                response = retryResponse;
                url = retryUrl; // Update url for logging/debugging context
            }
        } catch (retryError) {
             clearTimeout(retryTimeoutId);
             console.log('Retry failed:', retryError);
             // Ignore retry error and proceed to process original response (which was 404)
        }
    }

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Database query error response:', errorText);
      try {
        // Try to parse as JSON to get a cleaner error message if possible
        const errorJson = JSON.parse(errorText);
        if (errorJson.message) {
           throw new Error(errorJson.message);
        }
      } catch {
        // failed to parse json, just use text
      }
      throw new Error(`Database error: ${errorText}`);
    }

    const data = await response.json();
    return data;
  } catch (error: any) {
    clearTimeout(timeoutId);
    console.error('Database query exception:', error);
    if (error.name === 'AbortError') {
      throw new Error('Database request timed out');
    }
    throw error;
  }
}

export async function initializeDB() {
  try {
    console.log('Initializing Database...');
    
    // 1. First test connectivity
    try {
      // Just check version or something simple, without DB/NS first if possible
      // But typically we need at least NS.
      // We'll try to use the configured namespace but skip DB to see if we can reach the server
      await query(`INFO FOR NS;`, {}, { skipDb: true });
      console.log('Connection to Namespace successful');
    } catch {
      console.log('Could not connect to Namespace (might need to create it or auth error)');
    }

    // 2. Try to define the database 'main'
    // If we are allowed to, this will ensure the DB exists.
    try {
      await query(`DEFINE DATABASE main;`, {}, { skipDb: true });
      console.log('Database "main" defined (or already exists)');
    } catch {
      console.log('Could not define database (might already exist or permission denied)');
    }
    
    // 3. Now define tables within the database
    // We send DB: main in headers for this query (default behavior of query())
    await query(`
      DEFINE TABLE IF NOT EXISTS users SCHEMAFULL;
      DEFINE FIELD IF NOT EXISTS name ON TABLE users TYPE string;
      DEFINE FIELD IF NOT EXISTS email ON TABLE users TYPE string;
      DEFINE FIELD IF NOT EXISTS password ON TABLE users TYPE string;
      DEFINE FIELD IF NOT EXISTS stats ON TABLE users TYPE object;
      DEFINE FIELD IF NOT EXISTS createdAt ON TABLE users TYPE string;
      DEFINE INDEX IF NOT EXISTS email_idx ON TABLE users COLUMNS email UNIQUE;
      
      DEFINE TABLE IF NOT EXISTS bookings SCHEMAFULL;
      DEFINE FIELD IF NOT EXISTS userId ON TABLE bookings TYPE string;
      DEFINE FIELD IF NOT EXISTS venueId ON TABLE bookings TYPE string;
      DEFINE FIELD IF NOT EXISTS date ON TABLE bookings TYPE string;
      DEFINE FIELD IF NOT EXISTS timeSlot ON TABLE bookings TYPE string;
      DEFINE FIELD IF NOT EXISTS status ON TABLE bookings TYPE string;
    `);
    console.log('Database tables initialized successfully');
  } catch (error) {
    console.error('Failed to initialize database (tables):', error);
    // We log but don't rethrow, to allow the app to try running even if init fails
    // (Maybe tables already exist and we just lack permissions to define them)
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
