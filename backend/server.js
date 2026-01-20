const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { connectDB } = require('./config/database');
const apiRoutes = require('./routes/api');
const { syncCategories } = require('./models/Category');
const { syncCountries } = require('./models/Country');
const { syncBrands, syncBrandRedeemInstructions } = require('./models/Brand');
const { syncProducts } = require('./models/Product');
const { syncTransactionsFromReports } = require('./models/Order');

const app = express();
const PORT = process.env.PORT || 3000;

// Connect to MongoDB
connectDB()
  .then(async () => {
    // Start cron jobs if enabled
    if (process.env.ENABLE_CRON_JOBS === 'true') {
      const { startCronJobs } = require('./jobs/cronJobs');
      startCronJobs();
    }

    // Sync data on startup if enabled
    if (process.env.SYNC_ON_STARTUP === 'true') {
      console.log('Syncing data on startup...');
      
      // Sync categories
      try {
        await syncCategories();
      } catch (error) {
        console.error('Startup category sync failed:', error.message);
      }

      // Sync countries
      try {
        await syncCountries();
      } catch (error) {
        console.error('Startup country sync failed:', error.message);
      }

      // Sync brands
      try {
        await syncBrands();
      } catch (error) {
        console.error('Startup brand sync failed:', error.message);
      }

      // Sync redeem instructions
      try {
        await syncBrandRedeemInstructions();
      } catch (error) {
        console.error('Startup redeem instructions sync failed:', error.message);
      }

      // Sync products
      try {
        await syncProducts();
      } catch (error) {
        console.error('Startup product sync failed:', error.message);
      }

      // Sync transactions from reports
      try {
        await syncTransactionsFromReports();
      } catch (error) {
        console.error('Startup transaction sync failed:', error.message);
      }
    }
  })
  .catch(err => {
    console.error('Failed to connect to MongoDB:', err);
    process.exit(1);
  });

app.use(cors());

// Middleware to capture raw body for webhook signature verification
// This must be before express.json() to capture the raw body
app.use('/api/webhook', express.raw({ type: 'application/json' }), (req, res, next) => {
  req.rawBody = req.body;
  next();
});

// JSON parser for all other routes
app.use(express.json());
app.use('/api', apiRoutes);

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Something went wrong!'
  });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
