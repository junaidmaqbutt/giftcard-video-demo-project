import React, { useState, useEffect } from 'react';
import { fetchCategories, fetchCountries, fetchBrands } from '../services/api';
import './FilterBar.css';

const FilterBar = ({ onFilterChange, currentFilters }) => {
  const [categories, setCategories] = useState([]);
  const [countries, setCountries] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState(currentFilters?.categoryId || '');
  const [selectedCountry, setSelectedCountry] = useState(currentFilters?.countryISO || '');
  const [selectedBrand, setSelectedBrand] = useState(currentFilters?.brandId || '');

  useEffect(() => {
    loadFilterOptions();
  }, []);

  useEffect(() => {
    const filters = {};
    if (selectedCategory) filters.categoryId = selectedCategory;
    if (selectedCountry) filters.countryISO = selectedCountry;
    if (selectedBrand) filters.brandId = selectedBrand;
    onFilterChange(filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory, selectedCountry, selectedBrand]);

  const loadFilterOptions = async () => {
    try {
      setLoading(true);
      const [categoriesData, countriesData, brandsData] = await Promise.all([
        fetchCategories(),
        fetchCountries(),
        fetchBrands()
      ]);

      setCategories(Array.isArray(categoriesData) ? categoriesData : categoriesData.content || []);
      setCountries(Array.isArray(countriesData) ? countriesData : countriesData.content || []);
      setBrands(Array.isArray(brandsData) ? brandsData : brandsData.content || []);
    } catch (error) {
      console.error('Error loading filter options:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleClearFilters = () => {
    setSelectedCategory('');
    setSelectedCountry('');
    setSelectedBrand('');
  };

  const hasActiveFilters = selectedCategory || selectedCountry || selectedBrand;

  if (loading) {
    return <div className="filter-bar-loading">Loading filters...</div>;
  }

  return (
    <div className="filter-bar">
      <div className="filter-bar-content">
        <div className="filter-group">
          <label htmlFor="category-filter" className="filter-label">Category</label>
          <select
            id="category-filter"
            className="filter-select"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((category) => (
              <option key={category.id || category.categoryId} value={category.id || category.categoryId}>
                {category.name || category.categoryName}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="country-filter" className="filter-label">Country</label>
          <select
            id="country-filter"
            className="filter-select"
            value={selectedCountry}
            onChange={(e) => setSelectedCountry(e.target.value)}
          >
            <option value="">All Countries</option>
            {countries.map((country) => (
              <option key={country.isoName || country.iso} value={country.isoName || country.iso}>
                {country.name || country.countryName}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="brand-filter" className="filter-label">Brand</label>
          <select
            id="brand-filter"
            className="filter-select"
            value={selectedBrand}
            onChange={(e) => setSelectedBrand(e.target.value)}
          >
            <option value="">All Brands</option>
            {brands.map((brand) => (
              <option key={brand.brandId || brand.id} value={brand.brandId || brand.id}>
                {brand.brandName || brand.name}
              </option>
            ))}
          </select>
        </div>

        {hasActiveFilters && (
          <button className="filter-clear-button" onClick={handleClearFilters}>
            Clear Filters
          </button>
        )}
      </div>
    </div>
  );
};

export default FilterBar;

