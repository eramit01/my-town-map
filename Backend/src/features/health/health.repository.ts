import { checkDatabaseConnection, type DatabaseHealth } from '../../config/database.js';

export const healthRepository = {
  async pingDatabase(): Promise<DatabaseHealth> {
    return checkDatabaseConnection();
  },
};
