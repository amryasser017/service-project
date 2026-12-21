import { DynamicModule, Global, Inject, Injectable, Logger, Module, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Collection, Db, Document, MongoClient } from 'mongodb';
import { env } from './env.js';

export interface DatabaseOptions {
  /** Default database name when MONGODB_DB_NAME is not set. */
  defaultDbName: string;
  /** Create indexes and seed reference data once the connection is ready. */
  setup?: (db: Db) => Promise<void>;
}

const DB_OPTIONS = Symbol('DB_OPTIONS');

/**
 * Each service opens its OWN connection to its OWN database (database-per-service).
 * No other service may read this database: data is only shared through the service contract.
 */
@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger('Database');
  private client?: MongoClient;
  private db?: Db;

  constructor(@Inject(DB_OPTIONS) private readonly options: DatabaseOptions) {}

  async onModuleInit() {
    const uri = env('MONGODB_URI', 'mongodb://127.0.0.1:27017');
    const dbName = env('MONGODB_DB_NAME', this.options.defaultDbName);
    if (uri.includes('<db_password>')) throw new Error('Replace <db_password> in MONGODB_URI with a real password');
    this.client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
    await this.client.connect();
    this.db = this.client.db(dbName);
    await this.db.command({ ping: 1 });
    if (this.options.setup) await this.options.setup(this.db);
    this.logger.log(`Connected to MongoDB database "${dbName}"`);
  }

  /** The service's own database (e.g. for GridFS buckets). */
  get database(): Db {
    if (!this.db) throw new Error('MongoDB connection is not ready');
    return this.db;
  }

  collection<T extends Document = Document>(name: string): Collection<T> {
    if (!this.db) throw new Error('MongoDB connection is not ready');
    return this.db.collection<T>(name);
  }

  async onModuleDestroy() { await this.client?.close(); }
}

@Global()
@Module({})
export class DatabaseModule {
  static forRoot(options: DatabaseOptions): DynamicModule {
    return {
      module: DatabaseModule,
      providers: [{ provide: DB_OPTIONS, useValue: options }, DatabaseService],
      exports: [DatabaseService],
    };
  }
}

/** Projection that hides MongoDB's internal _id from every public response. */
export const PUBLIC = { projection: { _id: 0 } } as const;
