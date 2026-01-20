const { getDB } = require('../config/database');
const { makeRequest } = require('../services/reloadlyService');

const COLLECTION_NAME = 'countries';

const getCollection = () => {
  const db = getDB();
  return db.collection(COLLECTION_NAME);
};

const getCountries = async (filters = {}) => {
  try {
    const collection = getCollection();
    const query = { ...filters };
    const countries = await collection.find(query).sort({ name: 1 }).toArray();
    return countries;
  } catch (error) {
    console.error('Error fetching countries:', error);
    throw new Error('Failed to fetch countries');
  }
};

const getCountryByIsoName = async (isoName) => {
  try {
    const collection = getCollection();
    const country = await collection.findOne({ isoName });
    return country;
  } catch (error) {
    console.error('Error fetching country:', error);
    throw new Error('Failed to fetch country');
  }
};

const createCountry = async (countryData) => {
  try {
    const collection = getCollection();
    const result = await collection.insertOne({
      ...countryData,
      createdAt: new Date(),
      updatedAt: new Date()
    });
    return result;
  } catch (error) {
    console.error('Error creating country:', error);
    throw new Error('Failed to create country');
  }
};

const updateCountry = async (isoName, countryData) => {
  try {
    const collection = getCollection();
    const result = await collection.updateOne(
      { isoName },
      { $set: { ...countryData, updatedAt: new Date() } }
    );
    if (result.matchedCount === 0) {
      throw new Error('Country not found');
    }
    return result;
  } catch (error) {
    console.error('Error updating country:', error);
    throw new Error('Failed to update country');
  }
};

const syncCountries = async () => {
  try {
    console.log('Starting country sync from Reloadly API...');
    const collection = getCollection();
    
    // Fetch countries from Reloadly API
    const response = await makeRequest('countries');
    
    if (!response || !Array.isArray(response)) {
      throw new Error('Invalid response from Reloadly API');
    }

    // Prepare bulk operations
    const bulkOps = [];
    const now = new Date();

    for (const country of response) {
      const isoName = country.isoName || '';
      const name = country.name || '';
      
      if (!isoName || !name) {
        console.warn('Skipping country with missing isoName or name:', country);
        continue;
      }

      const countryData = {
        isoName: isoName,
        name: name,
        currencyCode: country.currencyCode || '',
        currencyName: country.currencyName || '',
        flagUrl: country.flagUrl || '',
        updatedAt: now
      };

      bulkOps.push({
        updateOne: {
          filter: { isoName: isoName },
          update: {
            $set: countryData,
            $setOnInsert: {
              createdAt: now
            }
          },
          upsert: true
        }
      });
    }

    if (bulkOps.length === 0) {
      console.log('No countries to sync');
      return {
        success: true,
        total: 0,
        created: 0,
        updated: 0
      };
    }

    // Execute bulk write
    const result = await collection.bulkWrite(bulkOps, { ordered: false });

    const syncedCount = bulkOps.length;
    const createdCount = result.upsertedCount || 0;
    const updatedCount = result.modifiedCount || 0;

    console.log(`Country sync completed: ${syncedCount} total, ${createdCount} created, ${updatedCount} updated`);
    
    return {
      success: true,
      total: syncedCount,
      created: createdCount,
      updated: updatedCount
    };
  } catch (error) {
    console.error('Error syncing countries:', error);
    throw new Error(`Failed to sync countries: ${error.message}`);
  }
};

module.exports = {
  getCountries,
  getCountryByIsoName,
  createCountry,
  updateCountry,
  syncCountries
};

