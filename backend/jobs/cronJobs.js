const cron = require('node-cron');
const { syncCategories } = require('../models/Category');
const { syncCountries } = require('../models/Country');
const { syncBrands } = require('../models/Brand');
const { syncBrandRedeemInstructions } = require('../models/Brand');
const { syncProducts } = require('../models/Product');
const { syncTransactionsFromReports } = require('../models/Order');

const startCronJobs = () => {
  // Schedule category sync daily at midnight
  cron.schedule('0 0 * * *', async () => {
    console.log('Cron job triggered: Syncing categories at midnight');
    try {
      await syncCategories();
    } catch (error) {
      console.error('Cron job error - Category sync failed:', error.message);
    }
  });

  // Schedule country sync daily at midnight
  cron.schedule('0 0 * * *', async () => {
    console.log('Cron job triggered: Syncing countries at midnight');
    try {
      await syncCountries();
    } catch (error) {
      console.error('Cron job error - Country sync failed:', error.message);
    }
  });

  // Schedule brand sync daily at midnight
  cron.schedule('0 0 * * *', async () => {
    console.log('Cron job triggered: Syncing brands at midnight');
    try {
      await syncBrands();
      await syncBrandRedeemInstructions();
    } catch (error) {
      console.error('Cron job error - Brand sync failed:', error.message);
    }
  });

  // Schedule product sync daily at midnight
  cron.schedule('0 0 * * *', async () => {
    console.log('Cron job triggered: Syncing products at midnight');
    try {
      await syncProducts();
    } catch (error) {
      console.error('Cron job error - Product sync failed:', error.message);
    }
  });

  // Schedule transaction sync daily at midnight
  cron.schedule('0 0 * * *', async () => {
    console.log('Cron job triggered: Syncing transactions from reports at midnight');
    try {
      await syncTransactionsFromReports();
    } catch (error) {
      console.error('Cron job error - Transaction sync failed:', error.message);
    }
  });

  console.log('Cron jobs scheduled: Categories, Countries, Brands, Products, and Transactions sync daily at midnight');
};

module.exports = { startCronJobs };

