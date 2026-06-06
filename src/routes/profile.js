const express = require('express');
const { authenticate } = require('../middleware/auth');
const { getProfile, updateProfile, deleteAccount } = require('../services/profileService');

const profileRouter = express.Router();

profileRouter.use(authenticate);

profileRouter.get('/', async (req, res) => {
  const profile = await getProfile(req.sessionData.user.id);

  if (!profile) {
    return res.status(404).json({ ok: false, error: 'user_not_found' });
  }

  return res.json({ ok: true, profile });
});

profileRouter.patch('/', async (req, res) => {
  const result = await updateProfile({
    userId: req.sessionData.user.id,
    payload: req.body
  });

  if (!result.ok) {
    return res.status(result.status).json({ ok: false, error: result.error });
  }

  return res.json({ ok: true, profile: result.profile });
});

profileRouter.delete('/', async (req, res) => {
  const token = req.sessionData?.token;
  const result = await deleteAccount(req.sessionData.user.id);

  if (!result.ok) {
    return res.status(result.status).json({ ok: false, error: result.error });
  }

  if (token) {
    const { revokeToken } = require('../db/sessions');
    await revokeToken(token);
  }

  return res.json({ ok: true, message: result.message });
});

module.exports = { profileRouter };
