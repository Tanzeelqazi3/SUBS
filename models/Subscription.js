// Schema (data model) for one subscription saved in MongoDB.
const mongoose = require('mongoose');

const CATEGORIES = ['Streaming', 'Music', 'Entertainment', 'Software', 'Other'];
const CYCLES = ['weekly', 'monthly', 'yearly'];

const subscriptionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Enter the service name'],
      trim: true,
      maxlength: [60, 'Name must be 60 characters or less'],
    },
    price: {
      type: Number,
      required: [true, 'Enter a price'],
      min: [0, 'Price cannot be negative'],
    },
    billingCycle: {
      type: String,
      enum: { values: CYCLES, message: 'Billing cycle must be weekly, monthly or yearly' },
      required: true,
      default: 'monthly',
    },
    nextBillingDate: {
      type: Date,
      required: [true, 'Enter the next billing date'],
    },
    category: {
      type: String,
      enum: { values: CATEGORIES, message: 'Pick a valid category' },
      default: 'Other',
    },
    // How the charge shows up on a bank statement, e.g. "NETFLIX.COM 866-579"
    statementDescriptor: {
      type: String,
      trim: true,
      maxlength: [40, 'Statement text must be 40 characters or less'],
      default: '',
    },
    cancelUrl: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: (v) => v === '' || /^https?:\/\/\S+$/i.test(v),
        message: 'Cancel link must start with http:// or https://',
      },
    },
    // File name of the logo in /public/logos (without extension)
    logo: { type: String, trim: true, default: '' },
    notes: {
      type: String,
      trim: true,
      maxlength: [200, 'Notes must be 200 characters or less'],
      default: '',
    },
  },
  { timestamps: true } // adds createdAt and updatedAt automatically
);

module.exports =
  mongoose.models.Subscription || mongoose.model('Subscription', subscriptionSchema);
module.exports.CATEGORIES = CATEGORIES;
module.exports.CYCLES = CYCLES;
