const { getDB } = require('../config/database');

const COLLECTION_NAME = 'webhook_events';

const getCollection = () => {
  const db = getDB();
  return db.collection(COLLECTION_NAME);
};

const createWebhookEvent = async (eventData) => {
  try {
    const collection = getCollection();
    
    const webhookEvent = {
      ...eventData,
      receivedAt: new Date(),
      createdAt: new Date()
    };

    const result = await collection.insertOne(webhookEvent);
    
    return {
      _id: result.insertedId,
      ...webhookEvent
    };
  } catch (error) {
    console.error('Error creating webhook event:', error);
    throw new Error(`Failed to create webhook event: ${error.message}`);
  }
};

const getWebhookEvents = async (filters = {}) => {
  try {
    const collection = getCollection();
    const query = { ...filters };
    const events = await collection.find(query).sort({ receivedAt: -1 }).toArray();
    return events;
  } catch (error) {
    console.error('Error fetching webhook events:', error);
    throw new Error('Failed to fetch webhook events');
  }
};

const getWebhookEventById = async (eventId) => {
  try {
    const collection = getCollection();
    const event = await collection.findOne({ _id: eventId });
    return event;
  } catch (error) {
    console.error('Error fetching webhook event:', error);
    throw new Error('Failed to fetch webhook event');
  }
};

module.exports = {
  createWebhookEvent,
  getWebhookEvents,
  getWebhookEventById
};

