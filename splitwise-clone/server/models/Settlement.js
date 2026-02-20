const mongoose = require('mongoose');

const settlementSchema = new mongoose.Schema(
  {
    fromUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    toUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: [0.01, 'Settlement amount must be positive'],
    },
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
    },
    currency: { type: String, default: 'USD' },
    paymentMethod: {
      type: String,
      enum: ['cash', 'bank_transfer', 'upi', 'paypal', 'venmo', 'other'],
      default: 'other',
    },
    notes: String,
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'disputed'],
      default: 'confirmed',
    },
  },
  { timestamps: true }
);

settlementSchema.index({ fromUser: 1, toUser: 1 });
settlementSchema.index({ groupId: 1 });

module.exports = mongoose.model('Settlement', settlementSchema);
