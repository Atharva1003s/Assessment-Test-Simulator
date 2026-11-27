const env = require('./config/env');
const { dbManager } = require('./db/database');
const { seedDatabase } = require('./db/seed');
const { createApp } = require('./app');

async function startServer() {
  await dbManager.init();
  seedDatabase(dbManager);

  const app = createApp(dbManager);
  app.listen(env.port, () => {
    console.log(`TalentAssess AI Backend running on http://localhost:${env.port}`);
    console.log(`Demo Assessment URL: ${env.frontendUrl}/assessment/demo-bob-daminion-ai-ml`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start TalentAssess AI server:', err);
  process.exit(1);
});
