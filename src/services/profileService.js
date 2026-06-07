const { findUserById, findUserByUsername, updateUser, deleteUser } = require('../db/persistence');
const { findRecipesByUserId } = require('../db/recipes');
const { findGroupsByUserId } = require('../db/groups');
const { validateProfileName } = require('../utils/validation');

function stripPassword(user) {
  if (!user) {
    return null;
  }

  const { password, ...publicUser } = user;
  return publicUser;
}

function toProfile(user, stats) {
  const publicUser = stripPassword(user);

  return {
    id: publicUser.id,
    username: publicUser.username,
    email: publicUser.email,
    name: publicUser.displayName || publicUser.username,
    displayName: publicUser.displayName || publicUser.username,
    avatar: publicUser.avatar || null,
    stats
  };
}

async function getProfile(userId) {
  const user = await findUserById(userId);
  if (!user) {
    return null;
  }

  const recipes = await findRecipesByUserId(userId);
  const groups = await findGroupsByUserId(userId);

  return toProfile(user, {
    recipeCount: recipes.length,
    groupCount: groups.length
  });
}

async function updateProfile({ userId, payload }) {
  const user = await findUserById(userId);
  if (!user) {
    return { ok: false, status: 404, error: 'user_not_found' };
  }

  const updates = {};

  if (payload.username !== undefined) {
    const nextUsername = String(payload.username).trim();
    if (!nextUsername) {
      return { ok: false, status: 400, error: 'missing_fields' };
    }

    if (nextUsername !== user.username) {
      const existing = await findUserByUsername(nextUsername);
      if (existing) {
        return { ok: false, status: 409, error: 'username_exists' };
      }
    }

    updates.username = nextUsername;
  }

  if (payload.displayName !== undefined || payload.name !== undefined) {
    const nextName = payload.displayName ?? payload.name;
    const validation = validateProfileName(nextName);
    if (!validation.ok) {
      return { ok: false, status: 400, error: validation.error };
    }
    updates.displayName = String(nextName).trim();
  }

  if (payload.avatar !== undefined) {
    updates.avatar = payload.avatar || null;
  }

  const updated = await updateUser(userId, updates);
  const recipes = await findRecipesByUserId(userId);
  const groups = await findGroupsByUserId(userId);

  return {
    ok: true,
    profile: toProfile(updated, {
      recipeCount: recipes.length,
      groupCount: groups.length
    })
  };
}

async function deleteAccount(userId) {
  const user = await findUserById(userId);
  if (!user) {
    return { ok: false, status: 404, error: 'user_not_found' };
  }

  await deleteUser(userId);

  return { ok: true, message: 'account_deleted' };
}

module.exports = {
  getProfile,
  updateProfile,
  deleteAccount
};
