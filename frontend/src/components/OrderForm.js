import React, { useState } from 'react';
import './OrderForm.css';

const OrderForm = ({ product, unitPrice, onSubmit, loading }) => {
  const [recipientEmail, setRecipientEmail] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [errors, setErrors] = useState({});

  const validateEmail = (email) => {
    if (!email) return true;
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const newErrors = {};

    if (recipientEmail && !validateEmail(recipientEmail)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (quantity < 1) {
      newErrors.quantity = 'Quantity must be at least 1';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const orderData = {
      productId: product.externalId,
      unitPrice: unitPrice,
      quantity: quantity
    };

    if (recipientEmail) {
      orderData.recipientEmail = recipientEmail;
    }

    onSubmit(orderData);
  };

  return (
    <form className="order-form" onSubmit={handleSubmit}>
      <h3 className="order-form-title">Order Details</h3>
      
      <div className="form-group">
        <label htmlFor="recipient-email" className="form-label">
          Recipient Email <span className="optional">(optional)</span>
        </label>
        <input
          id="recipient-email"
          type="email"
          className={`form-input ${errors.email ? 'error' : ''}`}
          value={recipientEmail}
          onChange={(e) => {
            setRecipientEmail(e.target.value);
            if (errors.email) setErrors({ ...errors, email: null });
          }}
          placeholder="recipient@example.com"
        />
        {errors.email && <div className="form-error">{errors.email}</div>}
      </div>

      <div className="form-group">
        <label htmlFor="quantity" className="form-label">Quantity</label>
        <input
          id="quantity"
          type="number"
          className={`form-input ${errors.quantity ? 'error' : ''}`}
          value={quantity}
          onChange={(e) => {
            const val = parseInt(e.target.value) || 1;
            setQuantity(val);
            if (errors.quantity) setErrors({ ...errors, quantity: null });
          }}
          min="1"
        />
        {errors.quantity && <div className="form-error">{errors.quantity}</div>}
      </div>

      <button
        type="submit"
        className="order-submit-button"
        disabled={loading || !unitPrice}
      >
        {loading ? 'Creating Order...' : 'Create Order'}
      </button>
    </form>
  );
};

export default OrderForm;

