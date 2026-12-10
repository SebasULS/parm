import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Pool, PoolClient, types } from 'pg';
import { CONFIG } from './config';

// Las fechas (DATE) se devuelven como texto 'YYYY-MM-DD', sin convertir a zona horaria.
types.setTypeParser(1082, (v: string) => v);

@Injectable()
export class DbService implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger('BaseDeDatos');
  readonly pool = new Pool(CONFIG.db);

  async onModuleInit() {
    try {
      await this.pool.query('SELECT 1 FROM reservas LIMIT 1');
      this.log.log(`Conectado a PostgreSQL (${CONFIG.db.database})`);
    } catch (e) {
      this.log.error(
        `No se pudo usar la base de datos "${CONFIG.db.database}": ${(e as Error).message}. ` +
          '¿Ejecutaste "pnpm db:setup" y pusiste DB_PASSWORD en server/.env?',
      );
    }
  }

  async onModuleDestroy() {
    await this.pool.end();
  }

  async query<T = any>(sql: string, params: unknown[] = []): Promise<T[]> {
    const r = await this.pool.query(sql, params as any[]);
    return r.rows as T[];
  }

  async uno<T = any>(sql: string, params: unknown[] = []): Promise<T | undefined> {
    const filas = await this.query<T>(sql, params);
    return filas[0];
  }

  async transaccion<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
    const c = await this.pool.connect();
    try {
      await c.query('BEGIN');
      const r = await fn(c);
      await c.query('COMMIT');
      return r;
    } catch (e) {
      await c.query('ROLLBACK');
      throw e;
    } finally {
      c.release();
    }
  }
}
