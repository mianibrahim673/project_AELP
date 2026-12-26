// Withdrawals are simulated: no money leaves the website, so no bank is ever contacted.
// The website gets these from the server, so they are only here.
export const WITHDRAWAL_RULES = {
  // In whole rupees.
  minAmount: 1000,
  // How long a withdrawal stays pending before it counts as completed.
  minutes: 2,
};

// Where the money would go. The website has the same values in config/wallet.js.
export const WITHDRAWAL_METHODS = ['bank', 'mobile'];
