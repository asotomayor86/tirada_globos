import { neon } from '@neondatabase/serverless';
import { asignar } from './numeros';

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS tiradores (
     id SERIAL PRIMARY KEY,
     categoria TEXT NOT NULL CHECK (categoria IN ('carabina','pistola')),
     nombre TEXT NOT NULL
   )`,
  `ALTER TABLE tiradores ADD COLUMN IF NOT EXISTS infantil BOOLEAN NOT NULL DEFAULT FALSE`,
  `ALTER TABLE tiradores ADD COLUMN IF NOT EXISTS numero INTEGER`,
  `CREATE UNIQUE INDEX IF NOT EXISTS tiradores_unicos ON tiradores (categoria, lower(nombre))`,
  `CREATE TABLE IF NOT EXISTS series (
     tirador_id INTEGER NOT NULL REFERENCES tiradores(id) ON DELETE CASCADE,
     serie INTEGER NOT NULL,
     globos INTEGER NOT NULL CHECK (globos >= 0),
     PRIMARY KEY (tirador_id, serie)
   )`,
  `CREATE TABLE IF NOT EXISTS config (clave TEXT PRIMARY KEY, valor INTEGER NOT NULL)`,
];

async function connect() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  let run;
  let transaction;
  if (url) {
    const sql = neon(url);
    run = (text, params = []) => sql.query(text, params);
    transaction = (list) => sql.transaction(list.map(([text, params = []]) => sql.query(text, params)));
  } else {
    if (process.env.VERCEL) throw new Error('Falta la variable DATABASE_URL');
    // Solo en local: Postgres embebido, para probar sin Neon.
    const { PGlite } = await import('@electric-sql/pglite');
    const db = new PGlite('./.datos-local');
    run = async (text, params = []) => (await db.query(text, params)).rows;
    transaction = (list) =>
      db.transaction(async (tx) => {
        for (const [text, params = []] of list) await tx.query(text, params);
      });
  }
  for (const statement of SCHEMA) await run(statement);
  await asignar(run);
  return { run, transaction };
}

function conexion() {
  globalThis.dbPromise ??= connect().catch((error) => {
    globalThis.dbPromise = undefined;
    throw error;
  });
  return globalThis.dbPromise;
}

export async function query(text, params) {
  return (await conexion()).run(text, params);
}

// Ejecuta una lista de [sentencia, parámetros] como una sola operación.
export async function transaction(list) {
  return (await conexion()).transaction(list);
}
