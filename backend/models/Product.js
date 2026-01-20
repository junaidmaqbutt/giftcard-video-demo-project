const { getDB } = require('../config/database');
const { makeRequest } = require('../services/reloadlyService');

const COLLECTION_NAME = 'products';

const getCollection = () => {
  const db = getDB();
  return db.collection(COLLECTION_NAME);
};

const getProducts = async (filters = {}, pagination = {}) => {
  try {
    const collection = getCollection();
    const query = { ...filters };
    
    // Extract pagination parameters
    const page = pagination.page || 1;
    const limit = pagination.limit || 20;
    const skip = (page - 1) * limit;
    
    // Get total count for pagination metadata
    const totalCount = await collection.countDocuments(query);
    
    // Fetch products with pagination
    const products = await collection
      .find(query)
      .sort({ name: 1 })
      .skip(skip)
      .limit(limit)
      .toArray();
    
    return {
      products,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit),
        hasMore: skip + products.length < totalCount
      }
    };
  } catch (error) {
    console.error('Error fetching products:', error);
    throw new Error('Failed to fetch products');
  }
};

const getProductByExternalId = async (externalId) => {
  try {
    const collection = getCollection();
    const product = await collection.findOne({ externalId: externalId.toString() });
    return product;
  } catch (error) {
    console.error('Error fetching product:', error);
    throw new Error('Failed to fetch product');
  }
};

const getProductsByCountryISO = async (countryISO) => {
  try {
    const collection = getCollection();
    const query = { countryIso: countryISO };
    const products = await collection.find(query).sort({ name: 1 }).toArray();
    return products;
  } catch (error) {
    console.error('Error fetching products by country ISO:', error);
    throw new Error('Failed to fetch products by country ISO');
  }
};

const getActiveProducts = async (filters = {}, pagination = {}) => {
  try {
    const collection = getCollection();
    const query = { status: 'ACTIVE', ...filters };
    
    // Extract pagination parameters
    const page = pagination.page || 1;
    const limit = pagination.limit || 20;
    const skip = (page - 1) * limit;
    
    // Get total count for pagination metadata
    const totalCount = await collection.countDocuments(query);
    
    // Fetch products with pagination
    const products = await collection
      .find(query)
      .sort({ name: 1 })
      .skip(skip)
      .limit(limit)
      .toArray();
    
    return {
      products,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit),
        hasMore: skip + products.length < totalCount
      }
    };
  } catch (error) {
    console.error('Error fetching active products:', error);
    throw new Error('Failed to fetch active products');
  }
};

const getProductsByBrand = async (brandId, filters = {}) => {
  try {
    const collection = getCollection();
    const query = { brandId: brandId.toString(), ...filters };
    const products = await collection.find(query).sort({ name: 1 }).toArray();
    return products;
  } catch (error) {
    console.error('Error fetching products by brand:', error);
    throw new Error('Failed to fetch products by brand');
  }
};

const getProductsByCategory = async (categoryId, filters = {}) => {
  try {
    const collection = getCollection();
    const query = { categoryId: categoryId.toString(), ...filters };
    const products = await collection.find(query).sort({ name: 1 }).toArray();
    return products;
  } catch (error) {
    console.error('Error fetching products by category:', error);
    throw new Error('Failed to fetch products by category');
  }
};

const createProduct = async (productData) => {
  try {
    const collection = getCollection();
    const result = await collection.insertOne({
      ...productData,
      createdAt: new Date(),
      updatedAt: new Date()
    });
    return result;
  } catch (error) {
    console.error('Error creating product:', error);
    throw new Error('Failed to create product');
  }
};

const updateProduct = async (externalId, productData) => {
  try {
    const collection = getCollection();
    const result = await collection.updateOne(
      { externalId },
      { $set: { ...productData, updatedAt: new Date() } }
    );
    if (result.matchedCount === 0) {
      throw new Error('Product not found');
    }
    return result;
  } catch (error) {
    console.error('Error updating product:', error);
    throw new Error('Failed to update product');
  }
};

const syncProducts = async () => {
  try {
    console.log('Starting product sync from Reloadly API...');
    const collection = getCollection();
    
    let page = 0;
    let totalPages = 1;
    let totalSynced = 0;
    let totalCreated = 0;
    let totalUpdated = 0;
    const pageSize = 200; // Fetch 200 products per page
    const now = new Date();

    // Loop through all pages
    while (page <= totalPages) {
      console.log(`Fetching products page ${page + 1} of ${totalPages}...`);
      
      // Fetch products from Reloadly API with pagination
      const response = await makeRequest(`products?size=${pageSize}&page=${page}`);
      
      if (!response || !response.content || !Array.isArray(response.content)) {
        throw new Error('Invalid response from Reloadly API');
      }

      // Update total pages from response
      totalPages = response.totalPages || 1;

      // Prepare bulk operations for this page
      const bulkOps = [];
      for (const product of response.content) {
        const externalId = product.productId ? product.productId.toString() : null;
        const name = product.productName || '';
        
        if (!externalId || !name) {
          console.log('Skipping product with missing productId or productName:', product);
          continue;
        }

        const productData = {
          externalId: externalId,
          name: name,
          global: product.global !== undefined ? product.global : false,
          status: product.status || 'INACTIVE',
          supportsPreOrder: product.supportsPreOrder !== undefined ? product.supportsPreOrder : false,
          senderFee: product.senderFee || 0,
          senderFeePercentage: product.senderFeePercentage || 0,
          discountPercentage: product.discountPercentage || 0,
          denominationType: product.denominationType || '',
          recipientCurrencyCode: product.recipientCurrencyCode || '',
          minRecipientDenomination: product.minRecipientDenomination || 0,
          maxRecipientDenomination: product.maxRecipientDenomination || 0,
          senderCurrencyCode: product.senderCurrencyCode || '',
          minSenderDenomination: product.minSenderDenomination || 0,
          maxSenderDenomination: product.maxSenderDenomination || 0,
          fixedRecipientDenominations: product.fixedRecipientDenominations || [],
          fixedSenderDenominations: product.fixedSenderDenominations || null,
          fixedRecipientToSenderDenominationsMap: product.fixedRecipientToSenderDenominationsMap || null,
          logoUrls: product.logoUrls || [],
          brandId: product.brand?.brandId ? product.brand.brandId.toString() : null,
          brandName: product.brand?.brandName || '',
          brandLogoUrl: product.brand?.logoUrl || '',
          categoryId: product.category?.id ? product.category.id.toString() : null,
          categoryName: product.category?.name || '',
          countryIso: product.country?.isoName || '',
          countryName: product.country?.name || '',
          countryFlagUrl: product.country?.flagUrl || '',
          redeemInstructionConcise: product.redeemInstruction?.concise || '',
          redeemInstructionVerbose: product.redeemInstruction?.verbose || '',
          userIdRequired: product.additionalRequirements?.userIdRequired !== undefined 
            ? product.additionalRequirements.userIdRequired 
            : false,
          recipientCurrencyToSenderCurrencyExchangeRate: product.recipientCurrencyToSenderCurrencyExchangeRate || 1,
          metadata: product.metadata || null,
          updatedAt: now
        };

        bulkOps.push({
          updateOne: {
            filter: { externalId: externalId },
            update: {
              $set: productData,
              $setOnInsert: {
                createdAt: now
              }
            },
            upsert: true
          }
        });
      }

      if (bulkOps.length > 0) {
        // Execute bulk write for this page
        const result = await collection.bulkWrite(bulkOps, { ordered: false });
        totalSynced += bulkOps.length;
        totalCreated += result.upsertedCount || 0;
        totalUpdated += result.modifiedCount || 0;

        console.log(`Page ${page + 1} synced: ${bulkOps.length} products (${result.upsertedCount || 0} created, ${result.modifiedCount || 0} updated)`);
      }

      page++;
    }

    console.log(`Product sync completed: ${totalSynced} total, ${totalCreated} created, ${totalUpdated} updated`);
    
    return {
      success: true,
      total: totalSynced,
      created: totalCreated,
      updated: totalUpdated
    };
  } catch (error) {
    console.error('Error syncing products:', error);
    throw new Error(`Failed to sync products: ${error.message}`);
  }
};

module.exports = {
  getProducts,
  getProductByExternalId,
  getActiveProducts,
  getProductsByBrand,
  getProductsByCategory,
  createProduct,
  updateProduct,
  syncProducts,
  getProductsByCountryISO
};

