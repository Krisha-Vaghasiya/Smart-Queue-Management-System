const allow = (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: 'Not authorised' });
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: `Role '${req.user.role}' cannot perform this action` });
  }
  return next();
};

module.exports = { allow };