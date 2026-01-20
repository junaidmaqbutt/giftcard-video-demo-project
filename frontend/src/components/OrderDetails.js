import React from 'react';
import './OrderDetails.css';

const OrderDetails = ({ order }) => {
  if (!order) {
    return <div className="order-details-empty">No order details available</div>;
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  const getStatusColor = (status) => {
    const statusMap = {
      'SUCCESSFUL': 'success',
      'PENDING': 'pending',
      'PROCESSING': 'processing',
      'FAILED': 'error',
      'DRAFT': 'draft'
    };
    return statusMap[status] || 'default';
  };

  return (
    <div className="order-details">
      <h3 className="order-details-title">Order Information</h3>
      
      <div className="order-details-grid">
        <div className="order-detail-item">
          <span className="detail-label">Status</span>
          <span className={`detail-value status-${getStatusColor(order.status)}`}>
            {order.status || 'N/A'}
          </span>
        </div>

        {order.transactionId && (
          <div className="order-detail-item">
            <span className="detail-label">Transaction ID</span>
            <span className="detail-value">{order.transactionId}</span>
          </div>
        )}

        {order.customIdentifier && (
          <div className="order-detail-item">
            <span className="detail-label">Order ID</span>
            <span className="detail-value">{order.customIdentifier}</span>
          </div>
        )}

        {order.product && (
          <>
            <div className="order-detail-item">
              <span className="detail-label">Product</span>
              <span className="detail-value">{order.product.productName || order.product.name || 'N/A'}</span>
            </div>
            <div className="order-detail-item">
              <span className="detail-label">Quantity</span>
              <span className="detail-value">{order.quantity || 1}</span>
            </div>
          </>
        )}

        {order.amount !== null && order.amount !== undefined && (
          <div className="order-detail-item">
            <span className="detail-label">Amount</span>
            <span className="detail-value">
              {order.currencyCode || 'USD'} {order.amount.toFixed(2)}
            </span>
          </div>
        )}

        {order.fee !== null && order.fee !== undefined && (
          <div className="order-detail-item">
            <span className="detail-label">Fee</span>
            <span className="detail-value">
              {order.currencyCode || 'USD'} {order.fee.toFixed(2)}
            </span>
          </div>
        )}

        {order.totalFee !== null && order.totalFee !== undefined && (
          <div className="order-detail-item">
            <span className="detail-label">Total Fee</span>
            <span className="detail-value">
              {order.currencyCode || 'USD'} {order.totalFee.toFixed(2)}
            </span>
          </div>
        )}

        {order.recipientEmail && (
          <div className="order-detail-item">
            <span className="detail-label">Recipient Email</span>
            <span className="detail-value">{order.recipientEmail}</span>
          </div>
        )}

        {order.createdAt && (
          <div className="order-detail-item">
            <span className="detail-label">Order Date</span>
            <span className="detail-value">{formatDate(order.createdAt)}</span>
          </div>
        )}

        {order.submittedAt && (
          <div className="order-detail-item">
            <span className="detail-label">Submitted At</span>
            <span className="detail-value">{formatDate(order.submittedAt)}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default OrderDetails;

