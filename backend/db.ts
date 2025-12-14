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

type SurrealHttpMode = "sql" | "query" | "rpc";

let config: DBConfig | null = null;
let preferredMode: SurrealHttpMode | null = null;

function normalizeEndpoint(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  return trimmed.replace(/\/(sql|query|rpc)$/i, "");
}

function buildCandidates(base: string): { mode: SurrealHttpMode; url: string }[] {
  return [
    { mode: "sql", url: `${base}/sql` },
    { mode: "query", url: `${base}/query` },
    { mode: "rpc", url: `${base}/rpc` },
  ];
}

export async function connectDB() {
  if (config) return config;

  const endpoint = process.env.EXPO_PUBLIC_RORK_DB_ENDPOINT;
  const namespace = process.env.EXPO_PUBLIC_RORK_DB_NAMESPACE;
  const token = process.env.EXPO_PUBLIC_RORK_DB_TOKEN;

  if (!endpoint || !namespace || !token) {
    throw new Error("Database configuration missing");
  }

  config = {
    endpoint: normalizeEndpoint(endpoint),
    namespace,
    database: "main",
    token,
  };

  console.log("Database configured successfully", {
    endpoint: config.endpoint,
    namespace: config.namespace,
    database: config.database,
  });

  return config;
}

async function surrealFetch(
  mode: SurrealHttpMode,
  url: string,
  cfg: DBConfig,
  finalSql: string,
  vars?: Record<string, any>,
): Promise<{ ok: boolean; status: number; text: string; json: unknown | null }> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    NS: cfg.namespace,
    DB: cfg.database,
    Authorization: `Bearer ${cfg.token}`,
  };

  let body: string = "";

  if (mode === "rpc") {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify({
      id: "rork",
      method: "query",
      params: [finalSql, vars ?? {}],
    });
  } else {
    headers["Content-Type"] = "text/plain";
    body = finalSql;
  }

  console.log("DB request", { mode, url, sqlPreview: finalSql.substring(0, 120) });

  const response = await fetch(url, {
    method: "POST",
    headers,
    body,
  });

  const text = await response.text();

  let json: unknown | null = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  return {
    ok: response.ok,
    status: response.status,
    text,
    json,
  };
}

export async function query<T = any>(
  sql: string,
  vars?: Record<string, any>,
): Promise<SurrealResponse<T>[]> {
  const cfg = await connectDB();

  let finalSql = sql;
  if (vars && Object.keys(vars).length > 0) {
    Object.entries(vars).forEach(([key, value]) => {
      const replacement = typeof value === "string" ? `"${value}"` : JSON.stringify(value);
      finalSql = finalSql.replace(new RegExp(`\\${key}`, "g"), replacement);
    });
  }

  const base = cfg.endpoint;
  const candidates = buildCandidates(base);

  const startIndex = preferredMode
    ? Math.max(
        0,
        candidates.findIndex((c) => c.mode === preferredMode),
      )
    : 0;

  const ordered = [...candidates.slice(startIndex), ...candidates.slice(0, startIndex)];

  let lastErrorText = "";
  for (const candidate of ordered) {
    const res = await surrealFetch(candidate.mode, candidate.url, cfg, finalSql, vars);

    if (res.ok) {
      preferredMode = candidate.mode;

      const data = (res.json ?? null) as SurrealResponse<T>[] | null;
      if (!data || !Array.isArray(data)) {
        console.error("Database response parse error", {
          mode: candidate.mode,
          url: candidate.url,
          status: res.status,
          textPreview: res.text.substring(0, 250),
        });
        throw new Error("Database error: Unexpected response format");
      }

      console.log("Query result", {
        mode: candidate.mode,
        status: res.status,
        preview: JSON.stringify(data).substring(0, 200),
      });

      return data;
    }

    lastErrorText = res.text;
    console.warn("DB request failed", {
      mode: candidate.mode,
      url: candidate.url,
      status: res.status,
      errorPreview: res.text.substring(0, 250),
    });

    if (res.status !== 404) {
      break;
    }
  }

  console.error("Database query error:", lastErrorText);
  throw new Error(`Database error: ${lastErrorText}`);
}

export async function initializeDB() {
  try {
    console.log("Starting database initialization...");

    await connectDB();

    await query("RETURN 1;");

    const initQuery = `
      DEFINE TABLE users SCHEMALESS;
      DEFINE TABLE bookings SCHEMALESS;
      DEFINE INDEX email_idx ON TABLE users COLUMNS email UNIQUE;
    `;

    try {
      const result = await query(initQuery);
      console.log("Database initialization result:", JSON.stringify(result).substring(0, 500));
    } catch (e) {
      console.warn("Database schema define skipped (non-fatal)", e);
    }

    console.log("Database initialized successfully");
    return true;
  } catch (error) {
    console.error("Failed to initialize database:", error);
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
