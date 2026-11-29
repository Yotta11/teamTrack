import { config } from './config.js';
import { migrate } from './db/migrate.js';
import { pool } from './db/pool.js';
import { createApp } from './app.js';
import { startScheduler } from './services/scheduler.js';
import { queryOne } from './db/pool.js';
import { hashPassword, isStrongPassword } from './utils/password.js';

/** Premier lancement sur un hébergeur : données de démonstration et/ou compte administrateur. */
async function bootstrap() {
  if (config.seedDemo) {
    const { seed } = await import('./db/seed.js');
    await seed({ log: true }); // ne fait rien si la base contient déjà des comptes
  }
  const a = config.bootstrapAdmin;
  if (a.email && a.password) {
    if (!isStrongPassword(a.password)) {
      console.warn('ADMIN_PASSWORD ignoré : 8 caractères minimum, majuscule, minuscule, chiffre et caractère spécial.');
      return;
    }
    const created = await queryOne(
      `INSERT INTO users (first_name, last_name, email, password_hash, role, job_title)
       VALUES ($1, $2, $3, $4, 'admin', 'Administrateur') ON CONFLICT (email) DO NOTHING RETURNING id`,
      [a.firstName, a.lastName, a.email, await hashPassword(a.password)],
    );
    if (created) console.log(`✔ Administrateur créé : ${a.email}`);
  }
}

async function main() {
  await migrate();
  await bootstrap();
  const app = createApp();
  const server = app.listen(config.port, () => {
    console.log(`TeamTrack API à l'écoute sur http://localhost:${config.port} (${config.env})`);
  });
  const timer = config.schedulerEnabled ? startScheduler() : null;

  const shutdown = () => {
    console.log('Arrêt en cours…');
    if (timer) clearInterval(timer);
    server.close(() => pool.end().then(() => process.exit(0)));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

main().catch((err) => {
  console.error('Échec du démarrage :', err);
  process.exit(1);
});
