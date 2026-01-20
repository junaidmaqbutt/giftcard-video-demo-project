const { getDB } = require('../config/database');
const { makeRequest } = require('../services/reloadlyService');

const COLLECTION_NAME = 'categories';

const getCollection = () => {
  const db = getDB();
  return db.collection(COLLECTION_NAME);
};

const getCategories = async (filters = {}) => {
  try {
    const collection = getCollection();
    const query = { isActive: true, ...filters };
    const categories = await collection.find(query).sort({ name: 1 }).toArray();
    return categories;
  } catch (error) {
    console.error('Error fetching categories:', error);
    throw new Error('Failed to fetch categories');
  }
};

const getCategoryByExternalId = async (externalId) => {
  try {
    const collection = getCollection();
    const category = await collection.findOne({ externalId, isActive: true });
    return category;
  } catch (error) {
    console.error('Error fetching category:', error);
    throw new Error('Failed to fetch category');
  }
};

const createCategory = async (categoryData) => {
  try {
    const collection = getCollection();
    const result = await collection.insertOne({
      ...categoryData,
      isActive: categoryData.isActive !== undefined ? categoryData.isActive : true,
      createdAt: new Date(),
      updatedAt: new Date()
    });
    return result;
  } catch (error) {
    console.error('Error creating category:', error);
    throw new Error('Failed to create category');
  }
};

const updateCategory = async (externalId, categoryData) => {
  try {
    const collection = getCollection();
    const result = await collection.updateOne({ externalId }, { $set: { ...categoryData, updatedAt: new Date() } });
    if (result.matchedCount === 0) {
      throw new Error('Category not found');
    }
    return result;
  } catch (error) {
    console.error('Error updating category:', error);
    throw new Error('Failed to update category');
  }
};

const syncCategories = async () => {
  try {
    console.log('Starting category sync from Reloadly API...');
    const collection = getCollection();
    
    // Fetch categories from Reloadly API
    const response = await makeRequest('product-categories');
    
    if (!response || !Array.isArray(response)) {
      throw new Error('Invalid response from Reloadly API');
    }

    // Prepare bulk operations
    const bulkOps = [];
    const now = new Date();

    for (const category of response) {
      const externalId = category.id ? category.id.toString() : null;
      const name = category.name || '';
      
      if (!externalId || !name) {
        console.warn('Skipping category with missing externalId or name:', category);
        continue;
      }

      const categoryData = {
        externalId: externalId,
        name: name,
        isActive: category.isActive !== undefined ? category.isActive : true,
        updatedAt: now
      };

      bulkOps.push({
        updateOne: {
          filter: { externalId: externalId },
          update: {
            $set: categoryData,
            $setOnInsert: {
              createdAt: now
            }
          },
          upsert: true
        }
      });
    }

    if (bulkOps.length === 0) {
      console.log('No categories to sync');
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

    console.log(`Category sync completed: ${syncedCount} total, ${createdCount} created, ${updatedCount} updated`);
    
    return {
      success: true,
      total: syncedCount,
      created: createdCount,
      updated: updatedCount
    };
  } catch (error) {
    console.error('Error syncing categories:', error);
    throw new Error(`Failed to sync categories: ${error.message}`);
  }
};

module.exports = {
  getCategories,
  getCategoryByExternalId,
  createCategory,
  updateCategory,
  syncCategories
};
