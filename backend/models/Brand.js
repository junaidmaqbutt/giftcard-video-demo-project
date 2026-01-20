const { getDB } = require('../config/database');
const { makeRequest } = require('../services/reloadlyService');

const COLLECTION_NAME = 'brands';

const getCollection = () => {
  const db = getDB();
  return db.collection(COLLECTION_NAME);
};

const getBrands = async (filters = {}) => {
  try {
    const collection = getCollection();
    const query = { ...filters };
    const brands = await collection.find(query).sort({ name: 1 }).toArray();
    return brands;
  } catch (error) {
    console.error('Error fetching brands:', error);
    throw new Error('Failed to fetch brands');
  }
};

const getBrandByExternalId = async (externalId) => {
  try {
    const collection = getCollection();
    const brand = await collection.findOne({ externalId });
    return brand;
  } catch (error) {
    console.error('Error fetching brand:', error);
    throw new Error('Failed to fetch brand');
  }
};

const getActiveBrands = async (filters = {}) => {
  try {
    const collection = getCollection();
    const query = { status: 'ACTIVE', ...filters };
    const brands = await collection.find(query).sort({ name: 1 }).toArray();
    return brands;
  } catch (error) {
    console.error('Error fetching active brands:', error);
    throw new Error('Failed to fetch active brands');
  }
};

const createBrand = async (brandData) => {
  try {
    const collection = getCollection();
    const result = await collection.insertOne({
      ...brandData,
      createdAt: new Date(),
      updatedAt: new Date()
    });
    return result;
  } catch (error) {
    console.error('Error creating brand:', error);
    throw new Error('Failed to create brand');
  }
};

const updateBrand = async (externalId, brandData) => {
  try {
    const collection = getCollection();
    const result = await collection.updateOne(
      { externalId },
      { $set: { ...brandData, updatedAt: new Date() } }
    );
    if (result.matchedCount === 0) {
      throw new Error('Brand not found');
    }
    return result;
  } catch (error) {
    console.error('Error updating brand:', error);
    throw new Error('Failed to update brand');
  }
};

const syncBrands = async () => {
  try {
    console.log('Starting brand sync from Reloadly API...');
    const collection = getCollection();
    
    // Fetch brands from Reloadly API
    const response = await makeRequest('brands');
    
    if (!response || !Array.isArray(response)) {
      throw new Error('Invalid response from Reloadly API');
    }

    // Prepare bulk operations
    const bulkOps = [];
    const now = new Date();

    for (const brand of response) {
      const externalId = brand.id ? brand.id.toString() : null;
      const name = brand.name || '';
      
      if (!externalId || !name) {
        console.warn('Skipping brand with missing id or name:', brand);
        continue;
      }

      const brandData = {
        externalId: externalId,
        name: name,
        status: brand.status || 'INACTIVE',
        logoUrl: brand.logoUrl || '',
        popular: brand.popular !== undefined ? brand.popular : false,
        updatedAt: now
      };

      bulkOps.push({
        updateOne: {
          filter: { externalId: externalId },
          update: {
            $set: brandData,
            $setOnInsert: {
              createdAt: now
            }
          },
          upsert: true
        }
      });
    }

    if (bulkOps.length === 0) {
      console.log('No brands to sync');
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

    console.log(`Brand sync completed: ${syncedCount} total, ${createdCount} created, ${updatedCount} updated`);
    
    return {
      success: true,
      total: syncedCount,
      created: createdCount,
      updated: updatedCount
    };
  } catch (error) {
    console.error('Error syncing brands:', error);
    throw new Error(`Failed to sync brands: ${error.message}`);
  }
};

const syncBrandRedeemInstructions = async () => {
  try {
    console.log('Starting brand redeem instructions sync from Reloadly API...');
    const collection = getCollection();
    
    // Fetch brands from Reloadly API
    const response = await makeRequest('redeem-instructions');
    
    if (!response || !Array.isArray(response)) {
      throw new Error('Invalid response from Reloadly API');
    }

    // Prepare bulk operations
    const bulkOps = [];
    const now = new Date();

    for (const brand of response) {
      const externalId = brand.brandId ? brand.brandId.toString() : null;
      
      if (!externalId) {
        console.warn('Skipping brand with missing id or name:', brand);
        continue;
      }

      const brandData = {
        externalId: externalId,
        concise: brand.concise,
        verbose: brand.verbose,
        updatedAt: now
      };

      bulkOps.push({
        updateOne: {
          filter: { externalId: externalId },
          update: {
            $set: brandData,
          },
          upsert: false
        }
      });
    }

    if (bulkOps.length === 0) {
      console.log('No redeem instructions to sync');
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
    const updatedCount = result.modifiedCount || 0;

    console.log(`Brand redeem instructions sync completed: ${syncedCount} total, ${updatedCount} updated`);
    
    return {
      success: true,
      total: syncedCount,
      updated: updatedCount
    };
  } catch (error) {
    console.error('Error syncing redeem instructions:', error);
    throw new Error(`Failed to sync redeem instructions: ${error.message}`);
  }
};

module.exports = {
  getBrands,
  getBrandByExternalId,
  getActiveBrands,
  createBrand,
  updateBrand,
  syncBrands,
  syncBrandRedeemInstructions
};

