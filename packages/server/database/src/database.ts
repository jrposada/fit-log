import Logger from '@jrposada/server-logger/logger';
import mongoose from 'mongoose';

/** Started and stopped by the app's entry point, like its own `Lifecycle`. */
export type Lifecycle = {
  start: () => Promise<void>;
  stop: () => Promise<void>;
};

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} environment variable is not set`);
  }
  return value;
}

export function createDatabase(): Lifecycle {
  function onConnection() {
    Logger.info('✅ Connected to MongoDB');
  }

  function onError(error: Error) {
    Logger.error('MongoDB connection error:', error);
  }

  function onDisconnected() {
    Logger.info('MongoDB disconnected');
  }

  async function start(): Promise<void> {
    const endpoint = requireEnv('DATABASE_ENDPOINT');

    mongoose.connection.on('connection', onConnection);
    mongoose.connection.on('error', onError);
    mongoose.connection.on('disconnected', onDisconnected);

    await mongoose.connect(endpoint);
  }

  async function stop(): Promise<void> {
    mongoose.connection.off('error', onError);
    mongoose.connection.off('disconnected', onDisconnected);

    await mongoose.disconnect();
    Logger.info('🔌 Disconnected from MongoDB');
  }

  return { start, stop };
}
