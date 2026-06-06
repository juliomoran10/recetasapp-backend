require('dotenv').config();

const { createApp } = require('./src/app');
const { initDatabase } = require('./src/db/migrate');

const port = process.env.PORT || 3000;

async function startServer() {
  await initDatabase();

  const app = createApp();

  app.listen(port, () => {
    console.log(`RecetasApp backend running on http://localhost:${port}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error.message);
  process.exit(1);
});
