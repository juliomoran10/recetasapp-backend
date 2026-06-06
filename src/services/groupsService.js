const {
  getAllGroups,
  findGroupById,
  createGroup,
  updateGroup,
  deleteGroup
} = require('../db/groups');
const { findRecipesByUserId, deleteRecipe } = require('../db/recipes');
const { validateGroupName } = require('../utils/validation');
const { syncGroupRecipes } = require('./groupRecipeSync');

function toPublicGroup(group, currentUserId) {
  return {
    id: group.id,
    userId: group.userId,
    name: group.name,
    recipeCount: group.recipeIds?.length || 0,
    recipeIds: group.recipeIds || [],
    isOwner: group.userId === currentUserId
  };
}

async function listGroups(userId) {
  const groups = await getAllGroups();
  return groups.map((group) => toPublicGroup(group, userId));
}

async function getGroup({ userId, groupId }) {
  const group = await findGroupById(groupId);
  if (!group) {
    return null;
  }

  return toPublicGroup(group, userId);
}

async function createUserGroup({ userId, payload }) {
  const validation = validateGroupName(payload.name);
  if (!validation.ok) {
    return { ok: false, status: 400, error: validation.error };
  }

  const group = await createGroup({
    userId,
    name: String(payload.name).trim(),
    recipeIds: []
  });

  const recipeIds = payload.recipeIds || [];
  if (recipeIds.length) {
    await syncGroupRecipes({ userId, groupId: group.id, recipeIds });
  }

  const saved = await findGroupById(group.id);
  return { ok: true, group: toPublicGroup(saved, userId) };
}

async function updateUserGroup({ userId, groupId, payload }) {
  const existing = await findGroupById(groupId);
  if (!existing || existing.userId !== userId) {
    return { ok: false, status: 404, error: 'group_not_found' };
  }

  if (payload.name !== undefined) {
    const validation = validateGroupName(payload.name);
    if (!validation.ok) {
      return { ok: false, status: 400, error: validation.error };
    }
  }

  if (payload.name !== undefined) {
    await updateGroup(groupId, { name: String(payload.name).trim() });
  }

  if (payload.recipeIds !== undefined) {
    await syncGroupRecipes({ userId, groupId, recipeIds: payload.recipeIds });
  }

  const saved = await findGroupById(groupId);
  return { ok: true, group: toPublicGroup(saved, userId) };
}

async function deleteUserGroup({ userId, groupId }) {
  const existing = await findGroupById(groupId);
  if (!existing || existing.userId !== userId) {
    return { ok: false, status: 404, error: 'group_not_found' };
  }

  const recipeIds = [...(existing.recipeIds || [])];
  await deleteGroup(groupId);

  if (recipeIds.length) {
    const userRecipes = await findRecipesByUserId(userId);
    const userRecipeIds = userRecipes.map((r) => r.id);
    const ownRecipeIds = recipeIds.filter((id) => userRecipeIds.includes(id));

    for (const recipeId of ownRecipeIds) {
      await deleteRecipe(recipeId);
    }
  }

  return { ok: true, deletedRecipeIds: recipeIds };
}

module.exports = {
  listGroups,
  getGroup,
  createUserGroup,
  updateUserGroup,
  deleteUserGroup
};
