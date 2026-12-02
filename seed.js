// Adds the sample test data to your database so the app isn't empty.
// Run with: npm run seed
// Warning: this deletes any subscriptions already in the database first.
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const connectDB = require('./lib/db');
const Subscription = require('./models/Subscription');

const sample = [
  { name: 'Netflix', category: 'Streaming', price: 16.49, billingCycle: 'monthly', nextBillingDate: '2026-12-02', statementDescriptor: 'NETFLIX.COM 866-579', cancelUrl: 'https://www.netflix.com/account', logo: 'netflix', notes: 'Shared with family' },
  { name: 'Xbox Game Pass', category: 'Entertainment', price: 16.99, billingCycle: 'monthly', nextBillingDate: '2026-12-08', statementDescriptor: 'MICROSOFT*XBOX', cancelUrl: 'https://account.microsoft.com/services', logo: 'xbox', notes: 'Thinking of cancelling' },
  { name: 'Spotify', category: 'Music', price: 11.99, billingCycle: 'monthly', nextBillingDate: '2026-12-14', statementDescriptor: 'SPOTIFY P2F8A1', cancelUrl: 'https://www.spotify.com/account/overview/', logo: 'spotify', notes: 'Student plan' },
  { name: 'YouTube Premium', category: 'Streaming', price: 13.99, billingCycle: 'monthly', nextBillingDate: '2026-12-20', statementDescriptor: 'GOOGLE *YouTube', cancelUrl: 'https://www.youtube.com/paid_memberships', logo: 'youtube', notes: 'Free trial ended' },
  { name: 'Adobe Creative Cloud', category: 'Software', price: 239.88, billingCycle: 'yearly', nextBillingDate: '2027-03-03', statementDescriptor: 'ADOBE *CREATIVE CLD', cancelUrl: 'https://account.adobe.com/plans', logo: 'adobe', notes: 'Needed for school' },
];

(async () => {
  try {
    await connectDB();
    await Subscription.deleteMany({});
    const created = await Subscription.insertMany(sample);
    console.log(`Added ${created.length} sample subscriptions.`);
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
