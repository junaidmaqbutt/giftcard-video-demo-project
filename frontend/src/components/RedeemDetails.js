import React, { useState } from 'react';
import './RedeemDetails.css';

const RedeemDetails = ({ redeemCode }) => {
  const [copied, setCopied] = useState({});

  if (!redeemCode) {
    return (
      <div className="redeem-details-empty">
        <p>Redeem code information will be available once the order is processed.</p>
      </div>
    );
  }

  const copyToClipboard = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied({ ...copied, [key]: true });
      setTimeout(() => {
        setCopied({ ...copied, [key]: false });
      }, 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const getCardData = () => {
    if (Array.isArray(redeemCode) && redeemCode.length > 0) {
      return redeemCode[0];
    }
    return redeemCode;
  };

  const cardData = getCardData();
  const cardNumber = cardData.cardNumber || cardData.card_number || cardData.number;
  const pin = cardData.pin || cardData.PIN;
  const redemptionUrl = cardData.redemptionUrl || cardData.redemption_url || cardData.url;

  return (
    <div className="redeem-details">
      <h3 className="redeem-details-title">Redeem Information</h3>
      
      <div className="redeem-details-content">
        {cardNumber && (
          <div className="redeem-item">
            <div className="redeem-item-header">
              <span className="redeem-label">Card Number</span>
              <button
                className="copy-button"
                onClick={() => copyToClipboard(cardNumber, 'cardNumber')}
                title="Copy to clipboard"
              >
                {copied.cardNumber ? '✓ Copied' : 'Copy'}
              </button>
            </div>
            <div className="redeem-value">{cardNumber}</div>
          </div>
        )}

        {pin && (
          <div className="redeem-item">
            <div className="redeem-item-header">
              <span className="redeem-label">PIN</span>
              <button
                className="copy-button"
                onClick={() => copyToClipboard(pin, 'pin')}
                title="Copy to clipboard"
              >
                {copied.pin ? '✓ Copied' : 'Copy'}
              </button>
            </div>
            <div className="redeem-value">{pin}</div>
          </div>
        )}

        {redemptionUrl && (
          <div className="redeem-item">
            <div className="redeem-item-header">
              <span className="redeem-label">Redemption URL</span>
              <button
                className="copy-button"
                onClick={() => copyToClipboard(redemptionUrl, 'url')}
                title="Copy to clipboard"
              >
                {copied.url ? '✓ Copied' : 'Copy'}
              </button>
            </div>
            <div className="redeem-value">
              <a href={redemptionUrl} target="_blank" rel="noopener noreferrer" className="redeem-link">
                {redemptionUrl}
              </a>
            </div>
          </div>
        )}

        {!cardNumber && !pin && !redemptionUrl && (
          <div className="redeem-details-empty">
            <p>Redeem code data is being processed. Please check back shortly.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default RedeemDetails;

