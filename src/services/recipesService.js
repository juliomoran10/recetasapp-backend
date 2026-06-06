const {
  getAllRecipes,
  findRecipesByUserId,
  findRecipeById,
  createRecipe,
  updateRecipe,
  deleteRecipe
} = require('../db/recipes');
const { findGroupById } = require('../db/groups');
const { validateRecipe, normalizeList } = require('../utils/validation');
const { syncRecipeGroups } = require('./groupRecipeSync');

function toPublicRecipe(recipe, currentUserId) {
  if (!recipe) {
    return null;
  }

  return {
    ...recipe,
    isOwner: recipe.userId === currentUserId
  };
}

async function listRecipes({ userId, groupId, search, mine }) {
  let recipes = mine ? await findRecipesByUserId(userId) : await getAllRecipes();

  if (groupId) {
    recipes = recipes.filter((recipe) => recipe.groupIds?.includes(groupId));
  }

  if (search) {
    const term = String(search).trim().toLowerCase();
    recipes = recipes.filter(
      (recipe) =>
        recipe.title.toLowerCase().includes(term) ||
        String(recipe.description || '').toLowerCase().includes(term)
    );
  }

  return recipes
    .map((recipe) => toPublicRecipe(recipe, userId))
    .sort((a, b) => a.title.localeCompare(b.title));
}

async function getRecipe({ userId, recipeId }) {
  const recipe = await findRecipeById(recipeId);
  if (!recipe) {
    return null;
  }

  return toPublicRecipe(recipe, userId);
}

async function createUserRecipe({ userId, payload }) {
  const validation = validateRecipe(payload);
  if (!validation.ok) {
    return { ok: false, status: 400, error: validation.error };
  }

  const groupIds = await resolveGroupIds(userId, payload.groupIds || payload.associatedGroupIds || []);

  const recipe = await createRecipe({
    userId,
    title: String(payload.title).trim(),
    description: String(payload.description || '').trim(),
    time: String(payload.time || '').trim(),
    ingredients: normalizeList(payload.ingredients),
    steps: normalizeList(payload.steps),
    image: payload.image || payload.recipeImage || null,
    groupIds
  });

  await syncRecipeGroups({ userId, recipeId: recipe.id, groupIds });

  return { ok: true, recipe: toPublicRecipe(recipe, userId) };
}

async function updateUserRecipe({ userId, recipeId, payload }) {
  const existing = await findRecipeById(recipeId);
  if (!existing || existing.userId !== userId) {
    return { ok: false, status: 404, error: 'recipe_not_found' };
  }

  const validation = validateRecipe({
    title: payload.title ?? existing.title,
    ingredients: payload.ingredients ?? existing.ingredients,
    steps: payload.steps ?? existing.steps
  });

  if (!validation.ok) {
    return { ok: false, status: 400, error: validation.error };
  }

  const updates = {
    title: String(payload.title ?? existing.title).trim(),
    description: String(payload.description ?? existing.description ?? '').trim(),
    time: String(payload.time ?? existing.time ?? '').trim(),
    ingredients: payload.ingredients !== undefined ? normalizeList(payload.ingredients) : existing.ingredients,
    steps: payload.steps !== undefined ? normalizeList(payload.steps) : existing.steps
  };

  if (payload.image !== undefined || payload.recipeImage !== undefined) {
    updates.image = payload.image || payload.recipeImage || null;
  }

  if (payload.groupIds !== undefined || payload.associatedGroupIds !== undefined) {
    updates.groupIds = await resolveGroupIds(
      userId,
      payload.groupIds || payload.associatedGroupIds || []
    );
  }

  const recipe = await updateRecipe(recipeId, updates);

  if (updates.groupIds) {
    await syncRecipeGroups({ userId, recipeId, groupIds: updates.groupIds });
  }

  return { ok: true, recipe: toPublicRecipe(recipe, userId) };
}

async function deleteUserRecipe({ userId, recipeId }) {
  const existing = await findRecipeById(recipeId);
  if (!existing || existing.userId !== userId) {
    return { ok: false, status: 404, error: 'recipe_not_found' };
  }

  await syncRecipeGroups({ userId, recipeId, groupIds: [] });
  await deleteRecipe(recipeId);

  return { ok: true };
}

async function resolveGroupIds(userId, groupIds) {
  const uniqueIds = [...new Set(groupIds.map(String))];
  const resolved = [];

  for (const groupId of uniqueIds) {
    const group = await findGroupById(groupId);
    if (group) {
      resolved.push(groupId);
    }
  }

  return resolved;
}

module.exports = {
  listRecipes,
  getRecipe,
  createUserRecipe,
  updateUserRecipe,
  deleteUserRecipe
};
