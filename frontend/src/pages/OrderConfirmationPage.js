import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import OrderDetails from '../components/OrderDetails';
import RedeemDetails from '../components/RedeemDetails';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import './OrderConfirmationPage.css';

const OrderConfirmationPage = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!location.state?.order);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!order) {
      setError('Order information not available. Please create a new order.');
      setLoading(false);
    }
  }, [order]);

  if (loading) {
    return (
      <div className="order-confirmation-page">
        <LoadingSpinner message="Loading order details..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="order-confirmation-page">
        <ErrorMessage message={error} />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="order-confirmation-page">
        <ErrorMessage message="Order not found" />
      </div>
    );
  }

  return (
    <div className="order-confirmation-page">
      <div className="order-confirmation-container">
        <div className="order-confirmation-header">
          <h1 className="confirmation-title">Order Confirmation</h1>
          <button className="back-button" onClick={() => navigate('/')}>
            ← Back to Products
          </button>
        </div>

        <div className="order-confirmation-content">
          <OrderDetails order={order} />
          <RedeemDetails redeemCode={order.redeemCode} />
        </div>
      </div>
    </div>
  );
};

export default OrderConfirmationPage;

