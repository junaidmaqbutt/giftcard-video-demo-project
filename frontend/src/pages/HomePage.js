import React, { useState, useEffect, useCallback, useRef } from 'react';
import FilterBar from '../components/FilterBar';
import ProductGrid from '../components/ProductGrid';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import { fetchProducts } from '../services/api';
import './HomePage.css';

const HomePage = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({});
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [pagination, setPagination] = useState(null);
  const observerTarget = useRef(null);

  const loadProducts = useCallback(async (page = 1, reset = false) => {
    try {
      if (reset) {
      setLoading(true);
      } else {
        setLoadingMore(true);
      }
      setError(null);
      
      const result = await fetchProducts(filters, page, 20);
      
      if (reset) {
        setProducts(result.products || []);
      } else {
        setProducts(prev => [...prev, ...(result.products || [])]);
      }
      
      setPagination(result.pagination);
      setHasMore(result.pagination?.hasMore || false);
      setCurrentPage(page);
    } catch (err) {
      setError('Failed to load products. Please try again later.');
      console.error('Error loading products:', err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [filters]);

  useEffect(() => {
    // Reset pagination when filters change
    setCurrentPage(1);
    setHasMore(true);
    setProducts([]);
    loadProducts(1, true);
  }, [loadProducts]);

  const loadMore = useCallback(() => {
    if (!loadingMore && hasMore && !loading) {
      loadProducts(currentPage + 1, false);
    }
  }, [currentPage, hasMore, loadingMore, loading, loadProducts]);

  // Intersection Observer for infinite scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore && !loading) {
          loadMore();
        }
      },
      { threshold: 0.1 }
    );

    const currentTarget = observerTarget.current;
    if (currentTarget) {
      observer.observe(currentTarget);
    }

    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget);
      }
    };
  }, [hasMore, loadingMore, loading, loadMore]);

  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
  };

  return (
    <div className="home-page">
      <div className="home-hero">
        <h1 className="hero-title">Gift Cards & Digital Products</h1>
        <p className="hero-subtitle">Browse our collection of gift cards and digital products from top brands</p>
      </div>

      <div className="home-content">
        <FilterBar onFilterChange={handleFilterChange} currentFilters={filters} />

        {loading && <LoadingSpinner message="Loading products..." />}

        {error && (
          <ErrorMessage
            message={error}
            onRetry={loadProducts}
          />
        )}

        {!loading && !error && (
          <>
          <ProductGrid products={products} loading={loading} />
            {loadingMore && (
              <div style={{ textAlign: 'center', padding: '20px' }}>
                <LoadingSpinner message="Loading more products..." />
              </div>
            )}
            <div ref={observerTarget} style={{ height: '20px' }} />
            {!hasMore && products.length > 0 && (
              <div style={{ textAlign: 'center', padding: '20px', color: '#666' }}>
                <p>No more products to load</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default HomePage;

