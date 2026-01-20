import React from 'react';
import { useNavigate } from 'react-router-dom';
import './ProductCard.css';

const ProductCard = ({ product }) => {
  const navigate = useNavigate();

  const handleClick = () => {
    navigate(`/product/${product.externalId}`);
  };

  const getPriceDisplay = () => {
    if (product.denominationType === 'FIXED' && product.fixedRecipientDenominations?.length > 0) {
      const min = Math.min(...product.fixedRecipientDenominations);
      const max = Math.max(...product.fixedRecipientDenominations);
      if (min === max) {
        return `${product.recipientCurrencyCode} ${min}`;
      }
      return `${product.recipientCurrencyCode} ${min} - ${max}`;
    } else if (product.denominationType === 'RANGE') {
      return `${product.recipientCurrencyCode} ${product.minRecipientDenomination} - ${product.maxRecipientDenomination}`;
    }
    return 'Price varies';
  };

  const imageUrl = product.logoUrls?.[0] || product.brandLogoUrl;

  return (
    <div className="product-card" onClick={handleClick}>
      {imageUrl && (
        <div className="product-card-image">
          <img src={imageUrl} alt={product.name} />
        </div>
      )}
      <div className="product-card-header">
        <h3>{product.name}</h3>
        {product.categoryName && (
          <span className="product-category">{product.categoryName}</span>
        )}
      </div>
      
      <div className="product-card-body">
        {product.brandName && (
          <p className="product-brand">Brand: {product.brandName}</p>
        )}
        {product.countryName && (
          <p className="product-country">{product.countryName}</p>
        )}
        <div className="product-price">
          <span className="price-amount">{getPriceDisplay()}</span>
        </div>
      </div>

      <div className="product-card-footer">
        <button className="product-button">View Details</button>
      </div>
    </div>
  );
};

export default ProductCard;

