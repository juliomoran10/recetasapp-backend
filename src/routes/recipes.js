const express = require('express');
const { authenticate } = require('../middleware/auth');
const {
  listRecipes,
  getRecipe,
  createUserRecipe,
  updateUserRecipe,
  deleteUserRecipe
} = require('../services/recipesService');

const recipesRouter = express.Router();

recipesRouter.use(authenticate);

recipesRouter.get('/', async (req, res) => {
  const recipes = await listRecipes({
    userId: req.sessionData.user.id,
    groupId: req.query.groupId,
    search: req.query.search,
    mine: req.query.mine === 'true'
  });

  return res.json({ ok: true, recipes });
});

recipesRouter.get('/:id', async (req, res) => {
  const recipe = await getRecipe({
    userId: req.sessionData.user.id,
    recipeId: req.params.id
  });

  if (!recipe) {
    return res.status(404).json({ ok: false, error: 'recipe_not_found' });
  }

  return res.json({ ok: true, recipe });
});

recipesRouter.post('/', async (req, res) => {
  const result = await createUserRecipe({
    userId: req.sessionData.user.id,
    payload: req.body
  });

  if (!result.ok) {
    return res.status(result.status).json({ ok: false, error: result.error });
  }

  return res.status(201).json({ ok: true, recipe: result.recipe });
});

recipesRouter.put('/:id', async (req, res) => {
  const result = await updateUserRecipe({
    userId: req.sessionData.user.id,
    recipeId: req.params.id,
    payload: req.body
  });

  if (!result.ok) {
    return res.status(result.status).json({ ok: false, error: result.error });
  }

  return res.json({ ok: true, recipe: result.recipe });
});

recipesRouter.delete('/:id', async (req, res) => {
  const result = await deleteUserRecipe({
    userId: req.sessionData.user.id,
    recipeId: req.params.id
  });

  if (!result.ok) {
    return res.status(result.status).json({ ok: false, error: result.error });
  }

  return res.json({ ok: true, message: 'recipe_deleted' });
});

module.exports = { recipesRouter };
