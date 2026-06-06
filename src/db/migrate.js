require('dotenv').config();

const fs = require('fs/promises');
const path = require('path');
const bcrypt = require('bcrypt');
const { query, pool } = require('./pool');

const SALT_ROUNDS = 10;
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

async function runMigrations() {
  const schemaSql = await fs.readFile(SCHEMA_PATH, 'utf8');
  await query(schemaSql);
}

async function seedDefaultData() {
  const users = await query('SELECT id FROM users LIMIT 1');
  if (users.rowCount > 0) {
    return;
  }

  const hashedPassword = await bcrypt.hash('Chef123!', SALT_ROUNDS);

  const userResult = await query(
    `INSERT INTO users (username, email, password, display_name, avatar, verified)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    ['chef', 'chef@recetasapp.com', hashedPassword, 'Chef Ejecutivo', null, true]
  );

  const userId = userResult.rows[0].id;

  const groupNames = ['Desayunos', 'Almuerzos Italianos', 'Cenas Rápidas'];
  const groupIds = [];

  for (const name of groupNames) {
    const groupResult = await query(
      `INSERT INTO groups (user_id, name)
       VALUES ($1, $2)
       RETURNING id`,
      [userId, name]
    );
    groupIds.push(groupResult.rows[0].id);
  }

  const recipesSeed = [
    {
      title: 'Arepas de Queso',
      description: 'Deliciosas arepas venezolanas rellenas de queso fundido.',
      time: '20 min',
      ingredients: ['Harina de maíz', 'Agua', 'Sal', 'Queso rallado'],
      steps: [
        'Mezclar harina, agua y sal',
        'Amasar bien',
        'Hacer formas circulares',
        'Asar en budare',
        'Rellenar con queso'
      ],
      groupIndexes: [0]
    },
    {
      title: 'Pasta al Pesto',
      description: 'Pasta fresca con salsa pesto casera de albahaca.',
      time: '30 min',
      ingredients: ['Pasta', 'Albahaca', 'Aceite de oliva', 'Ajo', 'Nueces', 'Queso Parmesano'],
      steps: [
        'Hervir la pasta',
        'Licuar albahaca, aceite, ajo y nueces',
        'Mezclar la salsa con la pasta',
        'Añadir queso'
      ],
      groupIndexes: [0, 1]
    },
    {
      title: 'Huevos Revueltos',
      description: 'Desayuno rápido y lleno de proteínas.',
      time: '10 min',
      ingredients: ['2 Huevos', 'Sal', 'Mantequilla'],
      steps: [
        'Batir los huevos con sal',
        'Derretir mantequilla en la sartén',
        'Cocinar removiendo constantemente'
      ],
      groupIndexes: [0]
    }
  ];

  const recipeIds = [];

  for (const recipe of recipesSeed) {
    const recipeResult = await query(
      `INSERT INTO recipes (user_id, title, description, time, ingredients, steps, image)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7)
       RETURNING id`,
      [
        userId,
        recipe.title,
        recipe.description,
        recipe.time,
        JSON.stringify(recipe.ingredients),
        JSON.stringify(recipe.steps),
        null
      ]
    );

    const recipeId = recipeResult.rows[0].id;
    recipeIds.push(recipeId);

    for (const groupIndex of recipe.groupIndexes) {
      await query(
        `INSERT INTO group_recipes (group_id, recipe_id)
         VALUES ($1, $2)
         ON CONFLICT DO NOTHING`,
        [groupIds[groupIndex], recipeId]
      );
    }
  }

  console.log('[db] Seed data created for user "chef"');
}

async function initDatabase() {
  await runMigrations();
  await seedDefaultData();
}

async function closeDatabase() {
  await pool.end();
}

if (require.main === module) {
  initDatabase()
    .then(() => {
      console.log('[db] Migrations completed');
      return closeDatabase();
    })
    .catch(async (error) => {
      console.error('[db] Migration failed:', error);
      await closeDatabase();
      process.exit(1);
    });
}

module.exports = {
  initDatabase,
  closeDatabase,
  runMigrations,
  seedDefaultData
};
