const { query } = require('./pool');

async function setGroupRecipes(groupId, recipeIds = []) {
  await query('DELETE FROM group_recipes WHERE group_id = $1', [groupId]);

  if (!recipeIds.length) {
    return;
  }

  await query(
    `INSERT INTO group_recipes (group_id, recipe_id)
     SELECT $1, unnest($2::uuid[])
     ON CONFLICT DO NOTHING`,
    [groupId, recipeIds]
  );
}

async function setRecipeGroups(recipeId, groupIds = []) {
  await query('DELETE FROM group_recipes WHERE recipe_id = $1', [recipeId]);

  if (!groupIds.length) {
    return;
  }

  await query(
    `INSERT INTO group_recipes (group_id, recipe_id)
     SELECT unnest($2::uuid[]), $1
     ON CONFLICT DO NOTHING`,
    [recipeId, groupIds]
  );
}

async function getRecipeIdsForGroup(groupId) {
  const result = await query(
    'SELECT recipe_id FROM group_recipes WHERE group_id = $1 ORDER BY recipe_id',
    [groupId]
  );

  return result.rows.map((row) => row.recipe_id);
}

async function getGroupIdsForRecipe(recipeId) {
  const result = await query(
    'SELECT group_id FROM group_recipes WHERE recipe_id = $1 ORDER BY group_id',
    [recipeId]
  );

  return result.rows.map((row) => row.group_id);
}

module.exports = {
  setGroupRecipes,
  setRecipeGroups,
  getRecipeIdsForGroup,
  getGroupIdsForRecipe
};
