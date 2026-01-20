const axios = require('axios');

const RELOADLY_AUTH_URL = 'https://auth.reloadly.com/oauth/token';

let cachedToken = null;
let tokenExpiry = null;

const generateToken = async () => {
  try {
    const clientId = process.env.RELOADLY_CLIENT_ID;
    const clientSecret = process.env.RELOADLY_CLIENT_SECRET;
    const audience = process.env.RELOADLY_AUDIENCE || 'https://giftcards-sandbox.reloadly.com';

    if (!clientId || !clientSecret) {
      throw new Error('RELOADLY_CLIENT_ID and RELOADLY_CLIENT_SECRET must be set in .env file');
    }

    const response = await axios.post(
      RELOADLY_AUTH_URL,
      {
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'client_credentials',
        audience: audience
      },
      {
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );

    cachedToken = response.data.access_token;
    const expiresIn = response.data.expires_in || 3600;
    tokenExpiry = Date.now() + (expiresIn * 1000);

    console.log('Token generated successfully');
    console.log(cachedToken);
    return cachedToken;
  } catch (error) {
    console.error('Error generating token:', error.response?.data || error.message);
    throw new Error('Failed to generate access token');
  }
};

const getToken = async () => {
  if (cachedToken && tokenExpiry && Date.now() < tokenExpiry) {
    console.log('Using cached token');
    return cachedToken;
  }

  console.log('Generating new token');
  return await generateToken();
};

const makeRequest = async (url, method = 'GET', data = null, headers = {}) => {
  const token = await getToken();
  const baseUrl = process.env.RELOADLY_BASE_URL || 'https://giftcards-sandbox.reloadly.com';
  const config = {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...headers
    }
  };

  const methodLower = method.toLowerCase();
  let response;

  if (methodLower === 'get' || methodLower === 'delete') {
    // GET and DELETE requests don't take a data parameter
    response = await axios[methodLower](`${baseUrl}/${url}`, config);
  } else {
    // POST, PUT, PATCH requests take data as second parameter
    response = await axios[methodLower](`${baseUrl}/${url}`, data, config);
  }

  return response.data;
};

module.exports = {
  getToken,
  makeRequest
};

