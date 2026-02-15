import {
  normalizeProduct,
  normalizePrice,
  detectCurrency,
  Product,
  RawProduct,
} from './Product';
import { Currency } from './enums';

describe('Product Domain Logic', () => {
  // Test normalizePrice
  describe('normalizePrice', () => {
    it('should handle integer strings', () => {
      expect(normalizePrice('500')).toBe(500);
    });
    it('should handle float strings', () => {
      expect(normalizePrice('499.99')).toBe(499.99);
    });
    it('should handle currency symbols', () => {
      expect(normalizePrice('Rs. 500')).toBe(500);
      expect(normalizePrice('$19.99')).toBe(19.99);
    });
    it('should handle invalid strings', () => {
      expect(normalizePrice('Free')).toBe(0);
      expect(normalizePrice('N/A')).toBe(0);
    });
    it('should handle null or undefined', () => {
      expect(normalizePrice(null as any)).toBe(0);
      expect(normalizePrice(undefined as any)).toBe(0);
    });
  });

  // Test detectCurrency
  describe('detectCurrency', () => {
    it('should detect INR for Rs.', () => {
      expect(detectCurrency('Rs. 500')).toBe(Currency.INR);
    });
    it('should detect USD for $', () => {
      expect(detectCurrency('$19.99')).toBe(Currency.USD);
    });
    it('should return INR as default for automationexercise.com', () => {
      expect(detectCurrency('500')).toBe(Currency.INR);
    });
  });

  // Test normalizeProduct
  describe('normalizeProduct', () => {
    const rawProduct: RawProduct = {
      id: '123',
      title: '  Fancy T-Shirt  ',
      price: 'Rs. 750',
      productUrl: '/product_details/123',
      imageUrl: '/images/product.jpg',
    };

    it('should normalize a raw product correctly', () => {
      const product = normalizeProduct(rawProduct, 'test-source');
      expect(product).not.toBeNull();
      const p = product as Product;
      expect(p.id).toBe('123');
      expect(p.title).toBe('Fancy T-Shirt');
      expect(p.price).toBe(750);
      expect(p.currency).toBe(Currency.INR);
      expect(p.productUrl).toBe('/product_details/123');
    });

    it('should return null if productUrl is missing', () => {
      const faultyRawProduct = { ...rawProduct, productUrl: undefined };
      const product = normalizeProduct(faultyRawProduct, 'test-source');
      expect(product).toBeNull();
    });
    
    it('should return null if productUrl is an empty string', () => {
      const faultyRawProduct = { ...rawProduct, productUrl: '  ' };
      const product = normalizeProduct(faultyRawProduct, 'test-source');
      expect(product).toBeNull();
    });
  });
});
