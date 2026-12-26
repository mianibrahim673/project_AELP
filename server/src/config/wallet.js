// All money on this website is demo money in whole rupees. No bank or card is behind it.
export const WALLET_RULES = {
  minDeposit: 100,
  maxDeposit: 10_000,
  // The most expensive course costs this much, so every course can be bought.
  maxBalance: 100_000,
};

// What moves money in a wallet. deposit: demo money that the user added. course: a course that
// the user bought.
export const TRANSACTION_TYPES = ['deposit', 'course'];
