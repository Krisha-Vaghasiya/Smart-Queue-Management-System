const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

const validate = (rules) => (req, res, next) => {
  const errors = [];

  Object.entries(rules).forEach(([field, rule]) => {
    const value = req.body?.[field];
    const empty = value === undefined || value === null || value === '';

    if (empty) {
      errors.push(`${field} is required`);
      return;
    }
    if (rule === 'objectId' && !OBJECT_ID.test(String(value))) {
      errors.push(`${field} must be a valid id`);
    }
    if (rule === 'number' && Number.isNaN(Number(value))) {
      errors.push(`${field} must be a number`);
    }
    if (rule === 'date' && Number.isNaN(new Date(value).getTime())) {
      errors.push(`${field} must be a valid date`);
    }
  });

  if (errors.length) return res.status(400).json({ message: errors[0], errors });
  return next();
};

module.exports = { validate, OBJECT_ID };