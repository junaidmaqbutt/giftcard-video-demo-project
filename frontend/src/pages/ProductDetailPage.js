import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import FixedDenominationSelector from '../components/FixedDenominationSelector';
import RangeDenominationInput from '../components/RangeDenominationInput';
import OrderForm from '../components/OrderForm';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import { fetchProductById, createOrder } from '../services/api';
import './ProductDetailPage.css';

const ProductDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedUnitPrice, setSelectedUnitPrice] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadProduct();
  }, [id]);

  const loadProduct = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchProductById(id);
      setProduct(data);
    } catch (err) {
      setError('Failed to load product. Please try again later.');
      console.error('Error loading product:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFixedDenominationSelect = (denomination) => {
    setSelectedUnitPrice(denomination);
  };

  const handleRangeDenominationChange = (value) => {
    setSelectedUnitPrice(value);
  };

  const handleOrderSubmit = async (orderData) => {
    try {
      setSubmitting(true);
      const order = await createOrder(orderData);
      navigate(`/order/${order._id}`, { state: { order } });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create order. Please try again.');
      console.error('Error creating order:', err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="product-detail-page">
        <LoadingSpinner message="Loading product details..." />
      </div>
    );
  }

  if (error && !product) {
    return (
      <div className="product-detail-page">
        <ErrorMessage message={error} onRetry={loadProduct} />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="product-detail-page">
        <ErrorMessage message="Product not found" />
      </div>
    );
  }

  const imageUrl = product.logoUrls?.[0] || product.brandLogoUrl;

  return (
    <div className="product-detail-page">
      <div className="product-detail-container">
        <div className="product-detail-main">
          <div className="product-detail-image-section">
            {imageUrl && (
              <div className="product-detail-image">
                <img src={imageUrl} alt={product.name} />
              </div>
            )}
          </div>

          <div className="product-detail-info">
            <h1 className="product-detail-name">{product.name}</h1>
            
            <div className="product-detail-meta">
              {product.brandName && (
                <span className="product-meta-item">Brand: {product.brandName}</span>
              )}
              {product.categoryName && (
                <span className="product-meta-item">Category: {product.categoryName}</span>
              )}
              {product.countryName && (
                <span className="product-meta-item">Country: {product.countryName}</span>
              )}
            </div>

            {product.redeemInstructionConcise && (
              <div className="product-detail-description">
                <h3>How to Redeem</h3>
                <p>{product.redeemInstructionConcise}</p>
              </div>
            )}

            {product.redeemInstructionVerbose && (
              <div className="product-detail-description">
                <h3>Detailed Instructions</h3>
                <p>{product.redeemInstructionVerbose}</p>
              </div>
            )}

            <div className="product-detail-pricing">
              <h3>Select Amount</h3>
              {product.denominationType === 'FIXED' ? (
                <FixedDenominationSelector
                  denominations={product.fixedRecipientDenominations || []}
                  currencyCode={product.recipientCurrencyCode || 'USD'}
                  selectedValue={selectedUnitPrice}
                  onSelect={handleFixedDenominationSelect}
                />
              ) : product.denominationType === 'RANGE' ? (
                <RangeDenominationInput
                  min={product.minRecipientDenomination || 0}
                  max={product.maxRecipientDenomination || 0}
                  currencyCode={product.recipientCurrencyCode || 'USD'}
                  value={selectedUnitPrice}
                  onChange={handleRangeDenominationChange}
                />
              ) : (
                <p className="pricing-error">Pricing information not available</p>
              )}
            </div>

            {error && (
              <div className="product-detail-error">
                <ErrorMessage message={error} />
              </div>
            )}

            <OrderForm
              product={product}
              unitPrice={selectedUnitPrice}
              onSubmit={handleOrderSubmit}
              loading={submitting}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetailPage;

