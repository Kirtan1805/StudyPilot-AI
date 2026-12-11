// Temporary endpoint to prove the gateway → service identity chain works.
// In Step 2.2 it is joined by real student profile endpoints.
const whoAmI = (req, res) => {
  res.status(200).json({
    status: "success",
    service: "student-academic-service",
    user: req.user
  });
};

module.exports = { whoAmI };