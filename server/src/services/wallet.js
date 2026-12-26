import mongoose from 'mongoose';
import { WALLET_RULES } from '../config/wallet.js';
import Transaction from '../models/Transaction.js';
import Wallet from '../models/Wallet.js';
import { HttpError } from '../utils/httpError.js';

const DUPLICATE_KEY = 11000;

// A wallet is made when it gets its first money. Until then the balance is 0.
export async function readBalance(user) {
  return (await Wallet.findOne({ user }))?.balance ?? 0;
}

async function makeWallet(user) {
  try {
    await Wallet.updateOne({ user }, { $setOnInsert: { balance: 0 } }, { upsert: true });
  } catch (error) {
    // Another request made it at the same moment.
    if (error.code !== DUPLICATE_KEY) throw error;
  }
}

// Adds demo money. The balance and its line in the history are saved together or not at all: that
// is what a database transaction does. Sending the same requestId again changes nothing.
export async function addDemoMoney(user, { amount, requestId }) {
  const { maxBalance } = WALLET_RULES;
  await makeWallet(user);
  try {
    await mongoose.connection.transaction(async (session) => {
      if (await Transaction.exists({ user, requestId }).session(session)) return;
      // The limit is part of the search, so many requests at once cannot pass it together.
      const { modifiedCount } = await Wallet.updateOne(
        { user, balance: { $lte: maxBalance - amount } },
        { $inc: { balance: amount } },
        { session },
      );
      if (modifiedCount === 0) {
        throw new HttpError(409, `A wallet can hold up to Rs ${maxBalance.toLocaleString('en-US')}`);
      }
      await Transaction.create([{ user, type: 'deposit', title: 'Demo money added', amount, requestId }], { session });
    });
  } catch (error) {
    if (error.code !== DUPLICATE_KEY) throw error;
  }
  return readBalance(user);
}
