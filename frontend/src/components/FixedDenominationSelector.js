import React from 'react';
import './FixedDenominationSelector.css';

const FixedDenominationSelector = ({ denominations, currencyCode, selectedValue, onSelect }) => {
  if (!denominations || denominations.length === 0) {
    return <div className="denomination-error">No fixed denominations available</div>;
  }

  return (
    <div className="fixed-denomination-selector">
      <label className="denomination-label">Select Amount</label>
      <div className="denomination-options">
        {denominations.map((denomination) => (
          <button
            key={denomination}
            type="button"
            className={`denomination-option ${selectedValue === denomination ? 'selected' : ''}`}
            onClick={() => onSelect(denomination)}
          >
            {currencyCode} {denomination}
          </button>
        ))}
      </div>
      {selectedValue && (
        <div className="selected-amount">
          Selected: <strong>{currencyCode} {selectedValue}</strong>
        </div>
      )}
    </div>
  );
};

export default FixedDenominationSelector;

