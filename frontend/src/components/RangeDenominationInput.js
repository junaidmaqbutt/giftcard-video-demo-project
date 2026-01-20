import React, { useState, useEffect } from 'react';
import './RangeDenominationInput.css';

const RangeDenominationInput = ({ min, max, currencyCode, value, onChange }) => {
  const [inputValue, setInputValue] = useState(value || '');
  const [error, setError] = useState('');

  useEffect(() => {
    if (value) {
      setInputValue(value);
    }
  }, [value]);

  const handleChange = (e) => {
    const newValue = e.target.value;
    setInputValue(newValue);

    if (!newValue) {
      setError('');
      onChange('');
      return;
    }

    const numValue = parseFloat(newValue);
    
    if (isNaN(numValue)) {
      setError('Please enter a valid number');
      onChange('');
      return;
    }

    if (numValue < min) {
      setError(`Minimum amount is ${currencyCode} ${min}`);
      onChange('');
      return;
    }

    if (numValue > max) {
      setError(`Maximum amount is ${currencyCode} ${max}`);
      onChange('');
      return;
    }

    setError('');
    onChange(numValue);
  };

  return (
    <div className="range-denomination-input">
      <label className="denomination-label">
        Enter Amount ({currencyCode} {min} - {max})
      </label>
      <div className="input-wrapper">
        <span className="currency-prefix">{currencyCode}</span>
        <input
          type="number"
          className={`denomination-input ${error ? 'error' : ''}`}
          value={inputValue}
          onChange={handleChange}
          min={min}
          max={max}
          step="0.01"
          placeholder={`${min} - ${max}`}
        />
      </div>
      {error && <div className="input-error">{error}</div>}
      {!error && inputValue && (
        <div className="input-hint">Amount: {currencyCode} {inputValue}</div>
      )}
    </div>
  );
};

export default RangeDenominationInput;

