const { getAllGroups, updateGroup } = require('../db/groups');
const { findRecipeById, updateRecipe } = require('../db/recipes');

async function syncRecipeGroups({ userId, recipeId, groupIds }) {
  const groups = await getAllGroups();
  const targetSet = new Set(groupIds);

  for (const group of groups) {
    const hasRecipe = group.recipeIds.includes(recipeId);
    const shouldHave = targetSet.has(group.id);

    if (hasRecipe && !shouldHave) {
      await updateGroup(group.id, {
        recipeIds: group.recipeIds.filter((id) => id !== recipeId)
      });
    } else if (!hasRecipe && shouldHave) {
      await updateGroup(group.id, {
        recipeIds: [...group.recipeIds, recipeId]
      });
    }
  }

  const recipe = await findRecipeById(recipeId);
  if (recipe) {
    await updateRecipe(recipeId, { groupIds: [...targetSet] });
  }
}

async function syncGroupRecipes({ userId, groupId, recipeIds }) {
  const uniqueIds = [...new Set(recipeIds.map(String))];
  const validIds = [];

  for (const recipeId of uniqueIds) {
    const recipe = await findRecipeById(recipeId);
    if (recipe) {
      validIds.push(recipeId);
    }
  }

  const groups = await getAllGroups();
  const recipesToUpdate = new Set(validIds);

  for (const group of groups) {
    if (group.id === groupId) {
      continue;
    }

    for (const recipeId of group.recipeIds) {
      if (recipesToUpdate.has(recipeId)) {
        await updateGroup(group.id, {
          recipeIds: group.recipeIds.filter((id) => id !== recipeId)
        });

        const recipe = await findRecipeById(recipeId);
        if (recipe) {
          await updateRecipe(recipeId, {
            groupIds: recipe.groupIds.filter((id) => id !== group.id)
          });
        }
      }
    }
  }

  for (const recipeId of validIds) {
    const recipe = await findRecipeById(recipeId);
    if (!recipe) {
      continue;
    }

    const nextGroupIds = [...new Set([...recipe.groupIds.filter((id) => id !== groupId), groupId])];
    await updateRecipe(recipeId, { groupIds: nextGroupIds });
  }

  const allGroups = await getAllGroups();
  const currentGroup = allGroups.find((group) => group.id === groupId);
  if (!currentGroup) {
    return validIds;
  }

  const removedRecipeIds = currentGroup.recipeIds.filter((id) => !validIds.includes(id));
  for (const recipeId of removedRecipeIds) {
    const recipe = await findRecipeById(recipeId);
    if (recipe) {
      await updateRecipe(recipeId, {
        groupIds: recipe.groupIds.filter((id) => id !== groupId)
      });
    }
  }

  await updateGroup(groupId, { recipeIds: validIds });
  return validIds;
}

module.exports = {
  syncRecipeGroups,
  syncGroupRecipes
};
