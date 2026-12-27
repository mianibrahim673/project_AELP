import mongoose from 'mongoose';

// The demo money of one account, shared by all its roles. Only services/wallet.js,
// services/purchase.js and services/refund.js change it.
const walletSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    balance: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

export default mongoose.model('Wallet', walletSchema);
