/**
 * PostgreSQL Database Client
 * 
 * This module provides a singleton PostgreSQL pool client for database operations.
 * Follows Separation of Concerns (Rule #1) - database logic is isolated.
 * Follows Absolute Zero Hardcoded (Rule #3) - configuration from environment.
 */

import { Pool, PoolClient } from 'pg'

// Database connection pool
let pool: Pool | null = null

/**
 * Get or create the PostgreSQL connection pool.
 * Reads DATABASE_URL from environment variables.
 */
export function getPool(): Pool {
  if (!pool) {
    const databaseUrl = process.env.DATABASE_URL

    if (!databaseUrl) {
      throw new Error('DATABASE_URL environment variable is not set')
    }

    pool = new Pool({
      connectionString: databaseUrl,
      max: 20, // Maximum number of clients in the pool
      idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
      connectionTimeoutMillis: 2000, // Return an error after 2 seconds if connection could not be established
    })

    pool.on('error', (err: Error) => {
      console.error('Unexpected error on idle client', err)
    })
  }

  return pool
}

/**
 * Execute a SQL query with parameters.
 * @param text - SQL query string
 * @param params - Query parameters
 * @returns Query result
 */
export async function query<T = any>(text: string, params?: any[]): Promise<T[]> {
  const pool = getPool()
  const start = Date.now()
  
  try {
    const result = await pool.query(text, params)
    const duration = Date.now() - start
    
    console.log('Executed query', { text, duration, rows: result.rowCount })
    return result.rows as T[]
  } catch (error) {
    console.error('Query error', { text, error })
    throw error
  }
}

/**
 * Get a client from the pool for transactions.
 * @returns Pool client
 */
export async function getClient(): Promise<PoolClient> {
  const pool = getPool()
  return await pool.connect()
}

/**
 * Close the database connection pool.
 * Should be called on application shutdown.
 */
export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end()
    pool = null
  }
}

/**
 * Database health check.
 * @returns true if database connection is healthy
 */
export async function healthCheck(): Promise<boolean> {
  try {
    await query('SELECT 1')
    return true
  } catch {
    return false
  }
}
