// What each type of transaction is called. The server has the same types.
export const TRANSACTION_LABELS = {
  deposit: 'Deposit',
  course: 'Course payment',
  refund: 'Refund',
};

// The same for the history of an instructor.
export const RECORD_LABELS = {
  sale: 'Course sale',
  refund: 'Refund',
  withdrawal: 'Withdrawal',
};

// Why a student wants the money back. The server has the same values.
export const REFUND_REASONS = {
  expected: 'The course is not what I expected',
  videos: 'The videos do not work',
  mistake: 'I bought it by mistake',
  other: 'Another reason',
};

// Where a withdrawal goes. The server has the same values.
export const WITHDRAWAL_LABELS = {
  bank: 'Bank account',
  mobile: 'Mobile wallet',
};
