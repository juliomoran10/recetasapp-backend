const express = require('express');
const { authenticate } = require('../middleware/auth');
const {
  listGroups,
  getGroup,
  createUserGroup,
  updateUserGroup,
  deleteUserGroup
} = require('../services/groupsService');

const groupsRouter = express.Router();

groupsRouter.use(authenticate);

groupsRouter.get('/', async (req, res) => {
  const groups = await listGroups(req.sessionData.user.id);
  return res.json({ ok: true, groups });
});

groupsRouter.get('/:id', async (req, res) => {
  const group = await getGroup({
    userId: req.sessionData.user.id,
    groupId: req.params.id
  });

  if (!group) {
    return res.status(404).json({ ok: false, error: 'group_not_found' });
  }

  return res.json({ ok: true, group });
});

groupsRouter.post('/', async (req, res) => {
  const result = await createUserGroup({
    userId: req.sessionData.user.id,
    payload: req.body
  });

  if (!result.ok) {
    return res.status(result.status).json({ ok: false, error: result.error });
  }

  return res.status(201).json({ ok: true, group: result.group });
});

groupsRouter.put('/:id', async (req, res) => {
  const result = await updateUserGroup({
    userId: req.sessionData.user.id,
    groupId: req.params.id,
    payload: req.body
  });

  if (!result.ok) {
    return res.status(result.status).json({ ok: false, error: result.error });
  }

  return res.json({ ok: true, group: result.group });
});

groupsRouter.delete('/:id', async (req, res) => {
  const result = await deleteUserGroup({
    userId: req.sessionData.user.id,
    groupId: req.params.id
  });

  if (!result.ok) {
    return res.status(result.status).json({ ok: false, error: result.error });
  }

  return res.json({
    ok: true,
    message: 'group_deleted',
    deletedRecipeIds: result.deletedRecipeIds
  });
});

module.exports = { groupsRouter };
