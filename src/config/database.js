import postgres from 'postgres';
import { env } from './env.js';

/**
 * Patron Singleton para el pool de conexiones PostgreSQL (esquema authentication).
 */
class DatabaseConnection {
  static #instancia = null;
  #sql = null;

  constructor() {
    if (DatabaseConnection.#instancia) {
      return DatabaseConnection.#instancia;
    }

    if (!env.databaseUrl) {
      throw new Error('DATABASE_URL no esta configurada en las variables de entorno');
    }

    this.#sql = postgres(env.databaseUrl, {
      ssl: env.dbSsl ? 'require' : false,
      prepare: false,
      max: 10,
      idle_timeout: 20,
      connect_timeout: 15
    });

    DatabaseConnection.#instancia = this;
  }

  static obtenerInstancia() {
    if (!DatabaseConnection.#instancia) {
      DatabaseConnection.#instancia = new DatabaseConnection();
    }
    return DatabaseConnection.#instancia;
  }

  get sql() {
    return this.#sql;
  }

  async cerrar() {
    if (this.#sql) {
      await this.#sql.end({ timeout: 5 });
      this.#sql = null;
      DatabaseConnection.#instancia = null;
    }
  }
}

export const getSql = () => DatabaseConnection.obtenerInstancia().sql;
export { DatabaseConnection };
