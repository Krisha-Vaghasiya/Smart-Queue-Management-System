
const Token = require('../models/Token');

const tokenPrefix = (departmentName) => {
  const letters = String(departmentName || 'QTR').replace(/[^A-Za-z]/g, '');
  return (letters.slice(0, 3) || 'QTR').toUpperCase();
};

const generateTokenId = async (departmentName) => {
  const prefix = tokenPrefix(departmentName);

  // Find all existing token IDs with this department prefix.
  const existingTokens = await Token.find({
    tokenId: new RegExp(`^${prefix}-\\d+$`),
  }).select('tokenId');

  // Find the highest existing token number.
  let maxNumber = 0;

  for (const token of existingTokens) {
    const number = Number(token.tokenId.split('-').pop());

    if (Number.isInteger(number) && number > maxNumber) {
      maxNumber = number;
    }
  }

  // Generate the next unused token ID.
  let seq = maxNumber + 1;
  let candidate = `${prefix}-${String(seq).padStart(3, '0')}`;

  // Double-check that the candidate is not already used.
  while (await Token.exists({ tokenId: candidate })) {
    seq += 1;
    candidate = `${prefix}-${String(seq).padStart(3, '0')}`;
  }

  return candidate;
};

module.exports = {
  generateTokenId,
  tokenPrefix,
};
