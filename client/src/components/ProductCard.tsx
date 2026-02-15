/**
 * ProductCard - Displays a single product
 */

import type { Product } from '../types';

interface ProductCardProps {
  product: Product;
  onBuy?: (product: Product) => void;
  isSelected?: boolean;
}

export function ProductCard({ product, onBuy, isSelected }: ProductCardProps) {
  return (
    <div
      style={{
        border: isSelected ? '2px solid #4CAF50' : '1px solid #ddd',
        borderRadius: '8px',
        padding: '16px',
        backgroundColor: isSelected ? '#f0fff0' : '#fff',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      {/* Product Image */}
      {product.imageUrl && (
        <div style={{ textAlign: 'center' }}>
          <img
            src={product.imageUrl}
            alt={product.title}
            style={{
              maxWidth: '100%',
              maxHeight: '150px',
              objectFit: 'contain',
              borderRadius: '4px',
            }}
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
        </div>
      )}

      {/* Product Title */}
      <h3
        style={{
          margin: 0,
          fontSize: '14px',
          fontWeight: 500,
          color: '#333',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          minHeight: '40px',
        }}
        title={product.title}
      >
        {product.title}
      </h3>

      {/* Price */}
      <div
        style={{
          fontSize: '18px',
          fontWeight: 'bold',
          color: '#e63946',
        }}
      >
        {product.currency === 'INR' ? 'Rs. ' : '$'}
        {product.price.toFixed(2)}
      </div>

      {/* Buy Button */}
      {onBuy && (
        <button
          onClick={() => onBuy(product)}
          style={{
            padding: '10px 16px',
            backgroundColor: '#4CAF50',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontWeight: 'bold',
            transition: 'background-color 0.2s',
          }}
          onMouseOver={(e) => {
            (e.target as HTMLButtonElement).style.backgroundColor = '#45a049';
          }}
          onMouseOut={(e) => {
            (e.target as HTMLButtonElement).style.backgroundColor = '#4CAF50';
          }}
        >
          Buy Now
        </button>
      )}

      {/* Source */}
      <div
        style={{
          fontSize: '11px',
          color: '#999',
          textAlign: 'right',
        }}
      >
        {product.source}
      </div>
    </div>
  );
}
