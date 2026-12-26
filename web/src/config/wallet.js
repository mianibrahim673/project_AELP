// What each type of transaction is called. The server has the same types.
export const TRANSACTION_LABELS = {
  deposit: 'Deposit',
  course: 'Course payment',
};

// The same for the history of an instructor.
export const RECORD_LABELS = {
  sale: 'Course sale',
  withdrawal: 'Withdrawal',
};

// Where a withdrawal goes. The server has the same values.
export const WITHDRAWAL_LABELS = {
  bank: 'Bank account',
  mobile: 'Mobile wallet',
};
