import React, { createContext, useContext, useEffect, useState } from 'react';
import { Product } from '@/lib/api';
import { getAllProducts } from '@/lib/api';

interface ProductsContextType {
  products: Product[];
  loading: boolean;
  error: string | null;
  refreshProducts: () => Promise<void>;
}

const ProductsContext = createContext<ProductsContextType | undefined>(undefined);

export const ProductsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadProducts = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('Loading all products...');
      const res = await getAllProducts();
      
      if (res.error || !res.data) {
        throw new Error(res.message || 'Failed to load products');
      }

      console.log(`Successfully loaded ${res.data.length} products`);
      setProducts(res.data);
    } catch (err) {
      console.error('Error loading products:', err);
      setError(err instanceof Error ? err.message : 'Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  // Load products when the provider mounts
  useEffect(() => {
    loadProducts();
  }, []);

  return (
    <ProductsContext.Provider 
      value={{
        products,
        loading,
        error,
        refreshProducts: loadProducts,
      }}
    >
      {children}
    </ProductsContext.Provider>
  );
};

export const useProducts = (): ProductsContextType => {
  const context = useContext(ProductsContext);
  if (context === undefined) {
    throw new Error('useProducts must be used within a ProductsProvider');
  }
  return context;
};
