const { query } = require('./pool');
const { mapGroup } = require('./mappers');
const { setGroupRecipes } = require('./relations');

const GROUP_SELECT = `
  SELECT
    g.*,
    COALESCE(
      ARRAY_AGG(gr.recipe_id ORDER BY gr.recipe_id) FILTER (WHERE gr.recipe_id IS NOT NULL),
      '{}'
    ) AS recipe_ids
  FROM groups g
  LEFT JOIN group_recipes gr ON gr.group_id = g.id
`;

async function getAllGroups() {
  const result = await query(
    `${GROUP_SELECT}
     GROUP BY g.id
     ORDER BY g.created_at ASC`
  );

  return result.rows.map(mapGroup);
}

async function findGroupsByUserId(userId) {
  const result = await query(
    `${GROUP_SELECT}
     WHERE g.user_id = $1
     GROUP BY g.id
     ORDER BY g.created_at ASC`,
    [userId]
  );

  return result.rows.map(mapGroup);
}

async function findGroupById(id) {
  const result = await query(
    `${GROUP_SELECT}
     WHERE g.id = $1
     GROUP BY g.id
     LIMIT 1`,
    [id]
  );

  return mapGroup(result.rows[0]);
}

async function createGroup(groupData) {
  const result = await query(
    `INSERT INTO groups (user_id, name)
     VALUES ($1, $2)
     RETURNING *`,
    [groupData.userId, groupData.name]
  );

  const group = mapGroup({
    ...result.rows[0],
    recipe_ids: []
  });

  if (groupData.recipeIds?.length) {
    await setGroupRecipes(group.id, groupData.recipeIds);
    return findGroupById(group.id);
  }

  return group;
}

async function updateGroup(id, updates) {
  const existing = await findGroupById(id);
  if (!existing) {
    return null;
  }

  if (updates.name !== undefined) {
    await query(
      `UPDATE groups
       SET name = $1, updated_at = NOW()
       WHERE id = $2`,
      [updates.name, id]
    );
  }

  if (updates.recipeIds !== undefined) {
    await setGroupRecipes(id, updates.recipeIds);
  } else if (Object.keys(updates).some((key) => key !== 'name')) {
    // no-op for compatibility with spread updates
  }

  return findGroupById(id);
}

async function deleteGroup(id) {
  const existing = await findGroupById(id);
  if (!existing) {
    return null;
  }

  await query('DELETE FROM groups WHERE id = $1', [id]);
  return existing;
}

async function deleteGroupsByUserId(userId) {
  const result = await query('DELETE FROM groups WHERE user_id = $1', [userId]);
  return result.rowCount;
}

module.exports = {
  getAllGroups,
  findGroupsByUserId,
  findGroupById,
  createGroup,
  updateGroup,
  deleteGroup,
  deleteGroupsByUserId
};
