function mapUser(row) {
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    username: row.username,
    email: row.email,
    password: row.password,
    displayName: row.display_name,
    avatar: row.avatar,
    verified: row.verified,
    createdAt: row.created_at?.toISOString?.() || row.created_at,
    updatedAt: row.updated_at?.toISOString?.() || row.updated_at || undefined,
    deletedAt: row.deleted_at?.toISOString?.() || row.deleted_at || undefined
  };
}

function mapGroup(row) {
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    recipeIds: row.recipe_ids || [],
    createdAt: row.created_at?.toISOString?.() || row.created_at,
    updatedAt: row.updated_at?.toISOString?.() || row.updated_at || undefined
  };
}

function mapRecipe(row) {
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    description: row.description || '',
    time: row.time || '',
    ingredients: row.ingredients || [],
    steps: row.steps || [],
    image: row.image,
    groupIds: row.group_ids || [],
    createdAt: row.created_at?.toISOString?.() || row.created_at,
    updatedAt: row.updated_at?.toISOString?.() || row.updated_at || undefined
  };
}

module.exports = {
  mapUser,
  mapGroup,
  mapRecipe
};
