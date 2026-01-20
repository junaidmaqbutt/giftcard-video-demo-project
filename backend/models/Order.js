const { getDB } = require('../config/database');
const { makeRequest } = require('../services/reloadlyService');
const { ObjectId } = require('mongodb');
const { randomUUID } = require('crypto');
const { getProductByExternalId } = require('./Product');

const COLLECTION_NAME = 'orders';

const getCollection = () => {
  const db = getDB();
  return db.collection(COLLECTION_NAME);
};

const getOrders = async (filters = {}) => {
  try {
    const collection = getCollection();
    const query = { ...filters };
    const orders = await collection.find(query).sort({ createdAt: -1 }).toArray();
    return orders;
  } catch (error) {
    console.error('Error fetching orders:', error);
    throw new Error('Failed to fetch orders');
  }
};

const getOrderById = async (orderId) => {
  try {
    const collection = getCollection();
    const order = await collection.findOne({ _id: new ObjectId(orderId) });
    return order;
  } catch (error) {
    console.error('Error fetching order:', error);
    throw new Error('Failed to fetch order');
  }
};

const getOrderByTransactionId = async (transactionId) => {
  try {
    const collection = getCollection();
    const order = await collection.findOne({ transactionId: transactionId.toString() });
    return order;
  } catch (error) {
    console.error('Error fetching order by transaction ID:', error);
    throw new Error('Failed to fetch order by transaction ID');
  }
};

const getOrdersByStatus = async (status, filters = {}) => {
  try {
    const collection = getCollection();
    const query = { status, ...filters };
    const orders = await collection.find(query).sort({ createdAt: -1 }).toArray();
    return orders;
  } catch (error) {
    console.error('Error fetching orders by status:', error);
    throw new Error('Failed to fetch orders by status');
  }
};

const createOrder = async (orderData) => {
  try {
    const collection = getCollection();
    
    // Validate required fields
    if (!orderData.productId || !orderData.unitPrice) {
      throw new Error('Missing required fields: productId and unitPrice are required');
    }
    orderData.senderName = 'Juanid Maqsood';
    orderData.customIdentifier = randomUUID();
    if (!orderData.quantity) {
        orderData.quantity = 1;
    }

    const product = await getProductByExternalId(orderData.productId);
    if (!product) {
      throw new Error('Product not found');
    }
    if (product.denominationType === 'FIXED') {
        const exists = product.fixedRecipientDenominations.includes(orderData.unitPrice);
        if (!exists) {
            throw new Error('Unit price is not a valid fixed denomination');
        }
    } else if (product.denominationType === 'RANGE') {
        if (orderData.unitPrice < product.minRecipientDenomination || orderData.unitPrice > product.maxRecipientDenomination) {
            throw new Error('Unit price is not within the valid range');
        }
    }

    const order = {
      // Required fields
      senderName: orderData.senderName,
      productId: parseInt(orderData.productId),
      quantity: parseInt(orderData.quantity),
      unitPrice: parseFloat(orderData.unitPrice),
      
      // Optional fields
      customIdentifier: orderData.customIdentifier || null,
      recipientEmail: orderData.recipientEmail || null,
      recipientPhoneDetails: orderData.recipientPhoneDetails || null,
      preOrder: orderData.preOrder !== undefined ? Boolean(orderData.preOrder) : false,
      productAdditionalRequirements: orderData.productAdditionalRequirements || null,
      
      // Order status and tracking
      status: 'DRAFT', // Initial status before submission
      submittedAt: null,
      transactionId: null,
      
      // Response data (will be populated after submission)
      amount: null,
      discount: null,
      currencyCode: null,
      fee: null,
      smsFee: null,
      totalFee: null,
      recipientPhone: null,
      transactionCreatedTime: null,
      preOrdered: null,
      balanceInfo: null,
      product: null,
      
      // Redeem code data (will be populated after syncing)
      redeemCode: null,
      redeemCodeSyncedAt: null,
      
      // Metadata
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const result = await collection.insertOne(order);
    
    return {
      _id: result.insertedId,
      ...order
    };
  } catch (error) {
    console.error('Error creating order:', error);
    throw new Error(`Failed to create order: ${error.message}`);
  }
};

const updateOrder = async (orderId, orderData) => {
  try {
    const collection = getCollection();
    const result = await collection.updateOne(
      { _id: new ObjectId(orderId) },
      { $set: { ...orderData, updatedAt: new Date() } }
    );
    if (result.matchedCount === 0) {
      throw new Error('Order not found');
    }
    return result;
  } catch (error) {
    console.error('Error updating order:', error);
    throw new Error('Failed to update order');
  }
};

const submitOrder = async (orderId) => {
  try {
    const collection = getCollection();
    
    // Fetch the order from database
    const order = await collection.findOne({ _id: new ObjectId(orderId) });
    
    if (!order) {
      throw new Error('Order not found');
    }

    // Check if order has already been submitted
    if (order.status !== 'DRAFT') {
      throw new Error(`Order has already been submitted with status: ${order.status}`);
    }

    // Prepare request payload for Reloadly API
    const payload = {
      senderName: order.senderName,
      productId: order.productId,
      quantity: order.quantity,
      unitPrice: order.unitPrice
    };

    // Add optional fields if they exist
    if (order.customIdentifier) {
      payload.customIdentifier = order.customIdentifier;
    }
    if (order.recipientEmail) {
      payload.recipientEmail = order.recipientEmail;
    }
    if (order.recipientPhoneDetails) {
      payload.recipientPhoneDetails = order.recipientPhoneDetails;
    }
    if (order.preOrder !== undefined) {
      payload.preOrder = order.preOrder;
    }
    if (order.productAdditionalRequirements) {
      payload.productAdditionalRequirements = order.productAdditionalRequirements;
    }

    console.log(`Submitting order ${orderId} to Reloadly API...`);
    
    // Submit order to Reloadly API
    const response = await makeRequest('orders', 'POST', payload);

    // Update order with response data
    const updateData = {
      status: response.status || 'PENDING',
      transactionId: response.transactionId ? response.transactionId.toString() : null,
      submittedAt: new Date(),
      
      // Response data
      amount: response.amount || null,
      discount: response.discount || null,
      currencyCode: response.currencyCode || null,
      fee: response.fee || null,
      smsFee: response.smsFee || null,
      totalFee: response.totalFee || null,
      recipientEmail: response.recipientEmail || order.recipientEmail,
      recipientPhone: response.recipientPhone || null,
      transactionCreatedTime: response.transactionCreatedTime || null,
      preOrdered: response.preOrdered !== undefined ? response.preOrdered : null,
      balanceInfo: response.balanceInfo || response.balaneInfo || null,
      product: response.product || null,
      
      updatedAt: new Date()
    };

    // Update order in database
    await collection.updateOne(
      { _id: new ObjectId(orderId) },
      { $set: updateData }
    );

    console.log(`Order ${orderId} submitted successfully. Transaction ID: ${updateData.transactionId}, Status: ${updateData.status}`);

    // Fetch and return updated order
    const updatedOrder = await collection.findOne({ _id: new ObjectId(orderId) });
    return updatedOrder;
  } catch (error) {
    console.error('Error submitting order:', error);
    
    // Update order status to FAILED if it was a submission error
    try {
      const collection = getCollection();
      await collection.updateOne(
        { _id: new ObjectId(orderId) },
        { 
          $set: { 
            status: 'FAILED',
            error: error.message,
            updatedAt: new Date()
          } 
        }
      );
    } catch (updateError) {
      console.error('Error updating order status to FAILED:', updateError);
    }
    
    throw new Error(`Failed to submit order: ${error.message}`);
  }
};

const updateOrderStatus = async (orderId, status, additionalData = {}) => {
  try {
    const collection = getCollection();
    
    // Valid statuses
    const validStatuses = ['DRAFT', 'PENDING', 'PROCESSING', 'SUCCESSFUL', 'FAILED', 'REFUNDED'];
    if (!validStatuses.includes(status)) {
      throw new Error(`Invalid status: ${status}. Valid statuses are: ${validStatuses.join(', ')}`);
    }

    const updateData = {
      status,
      updatedAt: new Date(),
      ...additionalData
    };

    const result = await collection.updateOne(
      { _id: new ObjectId(orderId) },
      { $set: updateData }
    );

    if (result.matchedCount === 0) {
      throw new Error('Order not found');
    }

    return result;
  } catch (error) {
    console.error('Error updating order status:', error);
    throw new Error(`Failed to update order status: ${error.message}`);
  }
};

const syncRedeemCode = async (orderId) => {
  try {
    const collection = getCollection();
    
    // Fetch the order from database
    const order = await collection.findOne({ _id: new ObjectId(orderId) });
    
    if (!order) {
      throw new Error('Order not found');
    }

    // Check if order has a transaction ID
    if (!order.transactionId) {
      throw new Error('Order has not been submitted yet. Transaction ID is required to fetch redeem code.');
    }

    // Check if order is in a valid status to get redeem code
    const validStatusesForRedeem = ['SUCCESSFUL', 'PROCESSING', 'PENDING'];
    if (!validStatusesForRedeem.includes(order.status)) {
      throw new Error(`Cannot fetch redeem code for order with status: ${order.status}. Order must be SUCCESSFUL, PROCESSING, or PENDING.`);
    }

    console.log(`Fetching redeem code for order ${orderId} with transaction ID ${order.transactionId}...`);
    
    // Fetch redeem code from Reloadly API using v2 to get redemptionUrl as well
    const headers = {
      'Accept': 'application/com.reloadly.giftcards-v2+json'
    };
    
    const response = await makeRequest(
      `orders/transactions/${order.transactionId}/cards`,
      'GET',
      null,
      headers
    );

    // Update order with redeem code data
    const updateData = {
      redeemCode: response, // Store Response object as redeemCode
      redeemCodeSyncedAt: new Date(),
      updatedAt: new Date()
    };

    // Update order in database
    await collection.updateOne(
      { _id: new ObjectId(orderId) },
      { $set: updateData }
    );

    console.log(`Redeem code synced successfully for order ${orderId}. Card Number: ${updateData.cardNumber}`);

    // Fetch and return updated order
    const updatedOrder = await collection.findOne({ _id: new ObjectId(orderId) });
    return updatedOrder;
  } catch (error) {
    console.error('Error syncing redeem code:', error);
    throw new Error(`Failed to sync redeem code: ${error.message}`);
  }
};

const getOrderByCustomIdentifier = async (customIdentifier) => {
  try {
    const collection = getCollection();
    const order = await collection.findOne({ customIdentifier: customIdentifier });
    return order;
  } catch (error) {
    console.error('Error fetching order by custom identifier:', error);
    throw new Error('Failed to fetch order by custom identifier');
  }
};

const updateOrderWithWebhookEvent = async (customIdentifier, eventData) => {
  try {
    const collection = getCollection();
    
    // Find order by customIdentifier
    const order = await collection.findOne({ customIdentifier: customIdentifier });
    
    if (!order) {
      throw new Error(`Order not found with customIdentifier: ${customIdentifier}`);
    }

    // Prepare update data from webhook event
    const updateData = {
      updatedAt: new Date()
    };

    // Update status if present in event
    if (eventData.status) {
      updateData.status = eventData.status;
    }

    // Update transaction-related fields if present
    if (eventData.transactionId) {
      updateData.transactionId = eventData.transactionId.toString();
    }

    // Add event data to webhookEvents array
    const eventReference = {
      eventId: eventData.id || eventData.transactionId || null,
      eventType: eventData.type || null,
      status: eventData.status || null,
      receivedAt: new Date(),
      eventData: eventData // Store full event data
    };

    // Initialize webhookEvents array if it doesn't exist
    if (!order.webhookEvents) {
      await collection.updateOne(
        { _id: order._id },
        { $set: { webhookEvents: [] } }
      );
    }

    // Update order with webhook event data
    // Use $set for other fields and $push for webhookEvents
    const result = await collection.updateOne(
      { _id: order._id },
      { 
        $set: updateData,
        $push: { webhookEvents: eventReference }
      }
    );

    if (result.matchedCount === 0) {
      throw new Error('Order not found');
    }

    // Fetch and return updated order
    const updatedOrder = await collection.findOne({ _id: order._id });
    return updatedOrder;
  } catch (error) {
    console.error('Error updating order with webhook event:', error);
    throw new Error(`Failed to update order with webhook event: ${error.message}`);
  }
};

const syncTransactionsFromReports = async () => {
  try {
    const collection = getCollection();
    let pageNumber = 0;
    let totalSynced = 0;
    let hasMorePages = true;

    console.log('Starting transaction sync from Reloadly reports...');

    while (hasMorePages) {
      // Fetch transactions from reports endpoint with pagination
      const response = await makeRequest(
        `reports/transactions?page=${pageNumber}&size=50`,
        'GET'
      );

      if (!response || !response.content || response.content.length === 0) {
        console.log('No more transactions to sync');
        hasMorePages = false;
        break;
      }

      console.log(`Processing page ${pageNumber + 1} with ${response.content.length} transactions`);

      // Process each transaction
      for (const transaction of response.content) {
        if (!transaction.customIdentifier) {
          console.warn('Transaction missing customIdentifier, skipping:', transaction.transactionId);
          continue;
        }

        // Map transaction data to order structure
        const orderData = {
          // Transaction identifiers
          customIdentifier: transaction.customIdentifier,
          transactionId: transaction.transactionId ? transaction.transactionId.toString() : null,
          
          // Transaction details
          amount: transaction.amount || null,
          discount: transaction.discount || null,
          currencyCode: transaction.currencyCode || null,
          fee: transaction.fee || null,
          smsFee: transaction.smsFee || null,
          totalFee: transaction.totalFee || null,
          status: transaction.status || null,
          transactionCreatedTime: transaction.transactionCreatedTime || null,
          preOrdered: transaction.preOrdered !== undefined ? transaction.preOrdered : null,
          
          // Recipient information
          recipientEmail: transaction.recipientEmail || null,
          recipientPhone: transaction.recipientPhone || null,
          
          // Product information
          product: transaction.product || null,
          productId: transaction.product?.productId || null,
          
          // Balance information
          balanceInfo: transaction.balanceInfo || null,
          
          // Metadata
          updatedAt: new Date()
        };

        // Check if order exists
        const existingOrder = await collection.findOne({ 
          customIdentifier: transaction.customIdentifier 
        });

        if (!existingOrder) {
          // New order - set all required fields
          orderData.createdAt = new Date();
          orderData.senderName = 'Synced from Reports';
          orderData.quantity = transaction.product?.quantity || 1;
          orderData.unitPrice = transaction.product?.unitPrice || null;
          
          // Upsert order based on customIdentifier
          await collection.updateOne(
            { customIdentifier: transaction.customIdentifier },
            { $set: orderData },
            { upsert: true }
          );
        } else {
          // Existing order - preserve createdAt and update other fields
          await collection.updateOne(
            { customIdentifier: transaction.customIdentifier },
            { $set: orderData }
          );
        }

        totalSynced++;
      }

      // Check if there are more pages
      hasMorePages = !response.last && response.content.length > 0;
      pageNumber++;

      // Safety check to prevent infinite loops
      if (pageNumber > 1000) {
        console.warn('Reached maximum page limit (1000), stopping sync');
        break;
      }
    }

    console.log(`Transaction sync completed. Total transactions synced: ${totalSynced}`);
    return {
      success: true,
      totalSynced,
      message: `Successfully synced ${totalSynced} transactions`
    };
  } catch (error) {
    console.error('Error syncing transactions from reports:', error);
    throw new Error(`Failed to sync transactions: ${error.message}`);
  }
};

module.exports = {
  getOrders,
  getOrderById,
  getOrderByTransactionId,
  getOrdersByStatus,
  createOrder,
  updateOrder,
  submitOrder,
  updateOrderStatus,
  syncRedeemCode,
  getOrderByCustomIdentifier,
  updateOrderWithWebhookEvent,
  syncTransactionsFromReports
};

