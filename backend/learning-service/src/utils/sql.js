// Builds the SET part of an UPDATE from the fields the client sent.
// Column names come ONLY from allowedFields (never from user input), and
// values always go through $ placeholders, so this is safe from SQL injection.
//
// buildSetClause(["name", "credits"], { credits: 4 }, 3)
//   → { setClause: "credits = $3", values: [4] }
function buildSetClause(allowedFields, data, firstPlaceholder) {
  const fields = allowedFields.filter((field) => field in data);

  return {
    setClause: fields
      .map((field, index) => `${field} = $${firstPlaceholder + index}`)
      .join(", "),
    values: fields.map((field) => data[field])
  };
}

module.exports = { buildSetClause };