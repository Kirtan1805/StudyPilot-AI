const { getProfile, createProfile, updateProfile } = require("../services/profile.service");
const { createHttpError } = require("../utils/httpError");

// Express 5 catches errors thrown in async handlers and sends them to the
// error handler automatically, so no try/catch is needed here.

const getMyProfile = async (req, res) => {
  const profile = await getProfile(req.user.id);

  if (!profile) {
    throw createHttpError(404, "PROFILE_NOT_FOUND", "You have not created a profile yet");
  }

  res.status(200).json({ status: "success", profile });
};

const createMyProfile = async (req, res) => {
  const profile = await createProfile(req.user.id, req.body);

  res.status(201).json({
    status: "success",
    message: "Profile created",
    profile
  });
};

const updateMyProfile = async (req, res) => {
  const profile = await updateProfile(req.user.id, req.body);

  if (!profile) {
    throw createHttpError(404, "PROFILE_NOT_FOUND", "Create your profile first");
  }

  res.status(200).json({
    status: "success",
    message: "Profile updated",
    profile
  });
};

module.exports = { getMyProfile, createMyProfile, updateMyProfile };