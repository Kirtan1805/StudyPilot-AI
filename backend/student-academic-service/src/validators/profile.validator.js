const { z } = require("zod");

// Optional text: trimmed, not empty, limited length. null clears the value.
const optionalText = (maxLength) =>
  z.string().trim().min(1, "Must not be empty").max(maxLength).nullable().optional();

// Optional whole number in a range. null clears the value.
const optionalNumber = (min, max) =>
  z.number().int("Must be a whole number").min(min).max(max).nullable().optional();

const profileFields = {
  full_name: z.string({ error: "Full name is required" }).trim().min(2, "Must be at least 2 characters").max(100),
  college: optionalText(150),
  course: optionalText(100),
  current_year: optionalNumber(1, 6),
  current_semester: optionalNumber(1, 12),
  target_role: optionalText(100)
};

// POST /profile: full_name is required; unknown fields are rejected.
const createProfileSchema = z.strictObject(profileFields);

// PATCH /profile: every field is optional, but at least one must be sent.
const updateProfileSchema = z
  .strictObject(profileFields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update"
  });

module.exports = { createProfileSchema, updateProfileSchema };