const express = require('express');
const cors = require('cors');
const { healthRouter } = require('./routes/health');
const { authRouter } = require('./routes/auth');
const { recipesRouter } = require('./routes/recipes');
const { groupsRouter } = require('./routes/groups');
const { profileRouter } = require('./routes/profile');

function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/', (req, res) => {
    res.json({
      name: 'RecetasApp API',
      status: 'ok'
    });
  });

  app.use('/health', healthRouter);
  app.use('/auth', authRouter);
  app.use('/recipes', recipesRouter);
  app.use('/groups', groupsRouter);
  app.use('/profile', profileRouter);

  return app;
}

module.exports = { createApp };
