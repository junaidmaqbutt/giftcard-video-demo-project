import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const fetchCategories = async () => {
  try {
    const response = await api.get('/api/categories');
    return response.data;
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
};

export const fetchCountries = async () => {
  try {
    const response = await api.get('/api/countries');
    return response.data;
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
};

export const fetchBrands = async () => {
  try {
    const response = await api.get('/api/brands');
    return response.data;
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
};

export const fetchProducts = async (filters = {}, page = 1, limit = 20) => {
  try {
    const params = new URLSearchParams();
    if (filters.brandId) params.append('brandId', filters.brandId);
    if (filters.categoryId) params.append('categoryId', filters.categoryId);
    if (filters.countryISO) params.append('countryISO', filters.countryISO);
    if (filters.active !== undefined) params.append('active', filters.active);
    if (page) params.append('page', page.toString());
    if (limit) params.append('limit', limit.toString());
    
    const queryString = params.toString();
    const url = queryString ? `/api/products?${queryString}` : '/api/products';
    
    const response = await api.get(url);
    if (response.data.success) {
      return {
        products: response.data.data,
        pagination: response.data.pagination
      };
    }
    throw new Error('Failed to fetch products');
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
};

export const fetchProductById = async (id) => {
  try {
    const response = await api.get(`/api/products/${id}`);
    if (response.data.success) {
      return response.data.data;
    }
    throw new Error('Failed to fetch product');
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
};

export const createOrder = async (orderData) => {
  try {
    const response = await api.post('/api/orders', orderData);
    if (response.data.success) {
      return response.data.data;
    }
    throw new Error(response.data.message || 'Failed to create order');
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
};

export default api;

