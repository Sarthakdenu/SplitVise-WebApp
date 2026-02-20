const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Group name is required'],
      trim: true,
      maxlength: [60, 'Group name cannot exceed 60 characters'],
    },
    description: {
      type: String,
      maxlength: [200, 'Description cannot exceed 200 characters'],
    },
    avatar: { type: String, default: '' },
    category: {
      type: String,
      enum: ['trip', 'home', 'couple', 'friends', 'office', 'other'],
      default: 'other',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    members: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        role: { type: String, enum: ['admin', 'member'], default: 'member' },
        joinedAt: { type: Date, default: Date.now },
      },
    ],
    expenses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Expense' }],
    totalExpense: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    simplifyDebts: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Index for faster queries
groupSchema.index({ 'members.user': 1 });
groupSchema.index({ createdBy: 1 });

// Virtual: member count
groupSchema.virtual('memberCount').get(function () {
  return this.members.length;
});

groupSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Group', groupSchema);
