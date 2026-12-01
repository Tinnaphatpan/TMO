/**
 * Create an ADMIN user.
 *
 * Usage: npm run create:admin -- <username> <password> [displayName]
 */
import 'dotenv/config';
import * as bcrypt from 'bcrypt';
import * as sql from 'mssql';
import { MssqlUsersRepository } from '../src/modules/identity/users/users.repository.mssql';

async function main(): Promise<void> {
  const [username, password, displayName = 'ผู้ดูแลระบบ'] = process.argv.slice(2);
  if (!username || !password) {
    console.error('Usage: npm run create:admin -- <username> <password> [displayName]');
    process.exit(1);
  }

  const pool = await new sql.ConnectionPool({
    server: process.env.DB_SERVER || 'localhost',
    port: Number(process.env.DB_PORT || 1433),
    database: process.env.DB_NAME || 'TmoGradingQueue',
    user: process.env.DB_USER || 'tmo_app',
    password: process.env.DB_PASSWORD || '',
    options: {
      encrypt: process.env.DB_ENCRYPT !== 'false',
      trustServerCertificate: process.env.DB_TRUST_SERVER_CERTIFICATE !== 'false',
    },
  }).connect();

  try {
    const repo = new MssqlUsersRepository(pool);
    if (await repo.findByUsername(username)) {
      console.error(`Username "${username}" already exists.`);
      process.exit(1);
    }
    const user = await repo.create({
      username,
      displayName,
      passwordHash: await bcrypt.hash(password, 10),
      role: 'ADMIN',
      schoolId: null,
    });
    console.log(`Created ADMIN user: ${user.username} (id ${user.id})`);
  } finally {
    await pool.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
