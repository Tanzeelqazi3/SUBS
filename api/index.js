// SUBS API: Express server with CRUD endpoints for subscriptions.
//
//   GET    /api/subscriptions       Read all subscriptions
//   GET    /api/subscriptions/:id   Read one subscription
//   POST   /api/subscriptions       Create a subscription
//   PUT    /api/subscriptions/:id   Update a subscription
//   DELETE /api/subscriptions/:id   Delete a subscription
//   GET    /api/services            Library of popular services (name, category, cancel link, logo)
//   GET    /api/health              Check that the server and database are working

require('dotenv').config({ quiet: true });
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const connectDB = require('../lib/db');
const Subscription = require('../models/Subscription');
const services = require('../data/services');

const app = express();
app.use(express.json());

// Serve the frontend (index.html, style.css, app.js, logos) when running locally.
// On Vercel, the /public folder is served automatically.
app.use(express.static(path.join(__dirname, '..', 'public')));

// Only these fields can be saved from the form, so nothing unexpected gets into the database.
const FIELDS = ['name', 'price', 'billingCycle', 'nextBillingDate', 'category', 'statementDescriptor', 'cancelUrl', 'logo', 'notes'];
const pick = (body) => Object.fromEntries(FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));

// Make sure the database is connected before any /api request that needs it.
app.use('/api', async (req, res, next) => {
  if (req.path === '/services') return next(); // the service library doesn't need the database
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error('Database connection failed:', err.message);
    res.status(503).json({ error: 'Could not connect to the database. Check your MONGODB_URI.' });
  }
});

// Turns Mongoose errors into clear messages for the frontend.
function handleError(res, err) {
  if (err instanceof mongoose.Error.ValidationError) {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: messages.join('. ') });
  }
  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ error: `Invalid value for ${err.path}` });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
}

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'not connected' });
});

app.get('/api/services', (req, res) => {
  res.json(services);
});

// READ all, sorted so the next charge is first
app.get('/api/subscriptions', async (req, res) => {
  try {
    const subs = await Subscription.find().sort({ nextBillingDate: 1 });
    res.json(subs);
  } catch (err) {
    handleError(res, err);
  }
});

// READ one
app.get('/api/subscriptions/:id', async (req, res) => {
  try {
    const sub = await Subscription.findById(req.params.id);
    if (!sub) return res.status(404).json({ error: 'Subscription not found' });
    res.json(sub);
  } catch (err) {
    handleError(res, err);
  }
});

// CREATE
app.post('/api/subscriptions', async (req, res) => {
  try {
    const sub = await Subscription.create(pick(req.body));
    res.status(201).json(sub);
  } catch (err) {
    handleError(res, err);
  }
});

// UPDATE
app.put('/api/subscriptions/:id', async (req, res) => {
  try {
    const sub = await Subscription.findByIdAndUpdate(req.params.id, pick(req.body), {
      returnDocument: 'after', // return the updated version
      runValidators: true, // check the schema rules on updates too
    });
    if (!sub) return res.status(404).json({ error: 'Subscription not found' });
    res.json(sub);
  } catch (err) {
    handleError(res, err);
  }
});

// DELETE
app.delete('/api/subscriptions/:id', async (req, res) => {
  try {
    const sub = await Subscription.findByIdAndDelete(req.params.id);
    if (!sub) return res.status(404).json({ error: 'Subscription not found' });
    res.json({ message: 'Subscription deleted', id: sub._id });
  } catch (err) {
    handleError(res, err);
  }
});

app.use('/api', (req, res) => res.status(404).json({ error: 'Endpoint not found' }));

// Start the server when running on your computer (npm run dev).
// On Vercel, the app is exported instead of started.
if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`SUBS is running at http://localhost:${PORT}`));
}

module.exports = app;
