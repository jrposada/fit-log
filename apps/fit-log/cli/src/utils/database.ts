import { createDatabase } from '@jrposada/server-database/database';

const database = createDatabase();

export function connectToDatabase(): Promise<void> {
  return database.start();
}

export function disconnectFromDatabase(): Promise<void> {
  return database.stop();
}
