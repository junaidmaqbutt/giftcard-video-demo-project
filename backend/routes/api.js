const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const { makeRequest } = require('../services/reloadlyService');
const { getProducts, getProductByExternalId, getActiveProducts, getProductsByBrand, getProductsByCategory, getProductsByCountryISO } = require('../models/Product');
const { createOrder, submitOrder, syncRedeemCode, getOrderByCustomIdentifier, updateOrderWithWebhookEvent } = require('../models/Order');
const { createWebhookEvent } = require('../models/WebhookEvent');

router.get('/balance', async (req, res) => {
  try {
    const response = await makeRequest('accounts/balance');
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

router.get('/categories', async (req, res) => {
  try {
    const response = await makeRequest('product-categories');
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

router.get('/countries', async (req, res) => {
  try {
    const response = await makeRequest('countries');
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

router.get('/brands', async (req, res) => {
  try {
    const response = await makeRequest('brands');
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});


router.get('/products', async (req, res) => {
  try {
    const { brandId, categoryId, active, countryISO, page, limit } = req.query;
    
    // Build filters object from query parameters
    const filters = {};
    
    if (brandId) {
      filters.brandId = brandId.toString();
    }
    
    if (categoryId) {
      filters.categoryId = categoryId.toString();
    }
    
    if (countryISO) {
      filters.countryIso = countryISO;
    }
    
    // Build pagination object
    const pagination = {
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20
    };
    
    // Validate pagination parameters
    if (pagination.page < 1) pagination.page = 1;
    if (pagination.limit < 1) pagination.limit = 20;
    if (pagination.limit > 100) pagination.limit = 100; // Max limit
    
    // Use getActiveProducts if active filter is requested, otherwise use getProducts
    // Both functions accept filters object for additional filtering and pagination
    let result;
    if (active === 'true') {
      result = await getActiveProducts(filters, pagination);
    } else {
      result = await getProducts(filters, pagination);
    }

    res.json({
      success: true,
      data: result.products,
      pagination: result.pagination
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

router.get('/product-redeem-instructions', async (req, res) => {
  try {
    const { productId } = req.query;
    const response = await makeRequest(`products/${productId}/redeem-instructions`);
    res.json(response.verbose);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

router.get('/products/:id', async (req, res) => {
  try {
    const product = await getProductByExternalId(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }
    res.json({
      success: true,
      data: product
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Order Routes
router.post('/orders', async (req, res) => {
  try {
    const orderData = req.body;
    
    // Create the order in the database
    const order = await createOrder(orderData);
    
    // Automatically submit the order to Reloadly API
    const submittedOrder = await submitOrder(order._id.toString());
    
    // Try to sync redeem code in a separate try-catch so it doesn't fail the API call
    try {
      const orderWithRedeemCode = await syncRedeemCode(order._id.toString());
      return res.status(201).json({
        success: true,
        message: 'Order created and submitted successfully',
        data: orderWithRedeemCode
      });
    } catch (redeemCodeError) {
      // Log the error but don't fail the request
      console.warn(`Failed to sync redeem code for order ${order._id}:`, redeemCodeError.message);
      // Return the submitted order even if redeem code sync failed
      return res.status(201).json({
        success: true,
        message: 'Order created and submitted successfully. Note: Redeem code could not be fetched at this time.',
        data: submittedOrder
      });
    }
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// Webhook endpoint
router.post('/webhook', async (req, res) => {
  try {
    // Get signing secret and whitelisted IPs from environment
    const signingSecret = process.env.RELOADLY_SIGNING_SECRET_WEBHOOK;
    let whitelistedIPs = [];
    
    if (process.env.RELOADLY_WHITELISTED_WEBHOOK_IPS) {
      try {
        whitelistedIPs = JSON.parse(process.env.RELOADLY_WHITELISTED_WEBHOOK_IPS);
      } catch (parseError) {
        // If it's not valid JSON, try splitting by comma
        whitelistedIPs = process.env.RELOADLY_WHITELISTED_WEBHOOK_IPS.split(',').map(ip => ip.trim());
      }
    }

    if (!signingSecret) {
      console.error('RELOADLY_SIGNING_SECRET_WEBHOOK is not set in environment variables');
      return res.status(500).json({
        success: false,
        message: 'Webhook configuration error'
      });
    }

    // Verify IP address - handle various proxy scenarios
    let clientIP = req.ip;
    if (!clientIP || clientIP === '::1' || clientIP === '127.0.0.1') {
      // Try x-forwarded-for header (first IP in the chain)
      const forwardedFor = req.headers['x-forwarded-for'];
      if (forwardedFor) {
        clientIP = forwardedFor.split(',')[0].trim();
      } else {
        // Fallback to connection remote address
        clientIP = req.connection?.remoteAddress || req.socket?.remoteAddress;
      }
    }
    
    // Remove IPv6 prefix if present
    if (clientIP && clientIP.startsWith('::ffff:')) {
      clientIP = clientIP.replace('::ffff:', '');
    }
    
    if (whitelistedIPs.length > 0 && !whitelistedIPs.includes(clientIP)) {
      console.warn(`Webhook request from unauthorized IP: ${clientIP}`);
      /*
      return res.status(403).json({
        success: false,
        message: 'Unauthorized IP address'
      });
      */
    }

    // Get headers
    const requestSignature = req.headers['x-reloadly-signature'];
    const requestTimestamp = req.headers['x-reloadly-request-timestamp'];

    if (!requestSignature || !requestTimestamp) {
      console.warn('Missing required webhook headers');
      return res.status(400).json({
        success: false,
        message: 'Missing required headers'
      });
    }

    // Get raw body for signature verification
    // Use rawBody if available (from middleware), otherwise try to get it from req.body
    let payload;
    if (req.rawBody) {
      payload = req.rawBody.toString('utf8');
    } else if (Buffer.isBuffer(req.body)) {
      payload = req.body.toString('utf8');
    } else {
      // If body was already parsed as JSON, we need to stringify it back
      // This is not ideal for signature verification, but handles edge cases
      payload = JSON.stringify(req.body);
      console.warn('Webhook body was already parsed. Signature verification may be unreliable.');
    }

    // Verify signature
    const dataToSign = payload + ':' + requestTimestamp;
    const computedSignature = crypto
      .createHmac('sha256', signingSecret)
      .update(dataToSign)
      .digest('hex');

    if (computedSignature !== requestSignature) {
      console.warn('Invalid webhook signature');
      return res.status(400).json({
        success: false,
        message: 'Invalid signature'
      });
    }

    // Parse the event
    let event;
    try {
      event = JSON.parse(payload);
    } catch (parseError) {
      console.error('Failed to parse webhook payload:', parseError);
      return res.status(400).json({
        success: false,
        message: 'Invalid JSON payload'
      });
    }

    // Log the event to database
    const webhookEvent = await createWebhookEvent({
      type: event.type || 'unknown',
      eventData: event,
      clientIP: clientIP,
      signature: requestSignature,
      timestamp: requestTimestamp
    });

    console.log(`Webhook event received: ${event.type || 'unknown'}, Event ID: ${webhookEvent._id}`);

    // Handle giftcard events
    if (event.type === 'giftcard_transaction.status' || event.type?.includes('giftcard')) {
      console.log('Processing giftcard transaction event');
      console.log('Event data:', JSON.stringify(event, null, 2));
      
      // Check if event has customIdentifier (could be at root level or nested)
      const customIdentifier = event.customIdentifier || event.data?.customIdentifier || event.transaction?.customIdentifier;
      
      if (customIdentifier) {
        try {
          // Find order by customIdentifier
          const order = await getOrderByCustomIdentifier(customIdentifier);
          
          if (order) {
            console.log(`Found order with customIdentifier: ${customIdentifier}, Order ID: ${order._id}`);
            
            // Update order with webhook event data
            await updateOrderWithWebhookEvent(customIdentifier, event);
            
            console.log(`Order ${order._id} updated with webhook event data`);
          } else {
            console.warn(`No order found with customIdentifier: ${customIdentifier}`);
          }
        } catch (orderError) {
          console.error('Error processing giftcard order update:', orderError);
          // Don't fail the webhook, just log the error
        }
      } else {
        console.warn('Giftcard event received but no customIdentifier found in event data');
        console.warn('Event structure:', Object.keys(event));
      }
    } else {
      console.log(`Received non-giftcard event: ${event.type}`);
    }

    // Return success response
    res.status(200).json({
      success: true,
      message: 'Webhook received and processed'
    });

  } catch (error) {
    console.error('Error processing webhook:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error processing webhook'
    });
  }
});

module.exports = router;

