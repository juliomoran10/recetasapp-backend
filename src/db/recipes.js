const { query } = require('./pool');
const { mapRecipe } = require('./mappers');
const { setRecipeGroups } = require('./relations');

const RECIPE_SELECT = `
  SELECT
    r.*,
    COALESCE(
      ARRAY_AGG(gr.group_id ORDER BY gr.group_id) FILTER (WHERE gr.group_id IS NOT NULL),
      '{}'
    ) AS group_ids
  FROM recipes r
  LEFT JOIN group_recipes gr ON gr.recipe_id = r.id
`;

async function getAllRecipes() {
  const result = await query(
    `${RECIPE_SELECT}
     GROUP BY r.id
     ORDER BY r.created_at ASC`
  );

  return result.rows.map(mapRecipe);
}

async function findRecipesByUserId(userId) {
  const result = await query(
    `${RECIPE_SELECT}
     WHERE r.user_id = $1
     GROUP BY r.id
     ORDER BY r.created_at ASC`,
    [userId]
  );

  return result.rows.map(mapRecipe);
}

async function findRecipeById(id) {
  const result = await query(
    `${RECIPE_SELECT}
     WHERE r.id = $1
     GROUP BY r.id
     LIMIT 1`,
    [id]
  );

  return mapRecipe(result.rows[0]);
}

async function createRecipe(recipeData) {
  const result = await query(
    `INSERT INTO recipes (user_id, title, description, time, ingredients, steps, image)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7)
     RETURNING *`,
    [
      recipeData.userId,
      recipeData.title,
      recipeData.description || '',
      recipeData.time || '',
      JSON.stringify(recipeData.ingredients || []),
      JSON.stringify(recipeData.steps || []),
      recipeData.image || null
    ]
  );

  const recipe = mapRecipe({
    ...result.rows[0],
    group_ids: []
  });

  if (recipeData.groupIds?.length) {
    await setRecipeGroups(recipe.id, recipeData.groupIds);
    return findRecipeById(recipe.id);
  }

  return recipe;
}

async function updateRecipe(id, updates) {
  const existing = await findRecipeById(id);
  if (!existing) {
    return null;
  }

  const fields = [];
  const values = [];
  let index = 1;

  const mapping = {
    title: 'title',
    description: 'description',
    time: 'time',
    image: 'image'
  };

  for (const [key, column] of Object.entries(mapping)) {
    if (updates[key] !== undefined) {
      fields.push(`${column} = $${index}`);
      values.push(updates[key]);
      index += 1;
    }
  }

  if (updates.ingredients !== undefined) {
    fields.push(`ingredients = $${index}::jsonb`);
    values.push(JSON.stringify(updates.ingredients));
    index += 1;
  }

  if (updates.steps !== undefined) {
    fields.push(`steps = $${index}::jsonb`);
    values.push(JSON.stringify(updates.steps));
    index += 1;
  }

  if (fields.length) {
    fields.push('updated_at = NOW()');
    values.push(id);

    await query(
      `UPDATE recipes SET ${fields.join(', ')} WHERE id = $${index}`,
      values
    );
  }

  if (updates.groupIds !== undefined) {
    await setRecipeGroups(id, updates.groupIds);
  }

  return findRecipeById(id);
}

async function deleteRecipe(id) {
  const result = await query('DELETE FROM recipes WHERE id = $1', [id]);
  return result.rowCount > 0;
}

async function deleteRecipesByUserId(userId) {
  const result = await query('DELETE FROM recipes WHERE user_id = $1', [userId]);
  return result.rowCount;
}

async function deleteRecipesByIds(ids = []) {
  if (!ids.length) {
    return 0;
  }

  const result = await query('DELETE FROM recipes WHERE id = ANY($1::uuid[])', [ids]);
  return result.rowCount;
}

async function removeGroupFromRecipes(groupId) {
  await query('DELETE FROM group_recipes WHERE group_id = $1', [groupId]);
}

module.exports = {
  getAllRecipes,
  findRecipesByUserId,
  findRecipeById,
  createRecipe,
  updateRecipe,
  deleteRecipe,
  deleteRecipesByUserId,
  deleteRecipesByIds,
  removeGroupFromRecipes
};
