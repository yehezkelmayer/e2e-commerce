import { useState } from 'react';
import type { SearchQuery } from '../types';
import { ProductSelectionPolicy } from '../types';
import {
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Box,
  CircularProgress,
  FormHelperText,
} from '@mui/material';
import { Search, ShoppingCart } from '@mui/icons-material';

interface SearchFormProps {
  onSearch: (query: SearchQuery) => void;
  onFullAutomation: (query: SearchQuery) => void;
  isLoading?: boolean;
}

export function SearchForm({ onSearch, onFullAutomation, isLoading }: SearchFormProps) {
  const [query, setQuery] = useState('tshirt');
  const [maxPrice, setMaxPrice] = useState('');
  const [selectionPolicy, setSelectionPolicy] = useState<ProductSelectionPolicy>(
    ProductSelectionPolicy.FIRST
  );

  const buildSearchQuery = (): SearchQuery => ({
    query: query.trim(),
    maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
    selectionPolicy,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() || isLoading) return;
    onSearch(buildSearchQuery());
  };

  const handleFullAutomation = () => {
    if (!query.trim() || isLoading) return;
    onFullAutomation(buildSearchQuery());
  };

  return (
    <Box component="form" onSubmit={handleSearch}>
      <Grid container spacing={2}>
        <Grid item xs={12}>
          <TextField
            fullWidth
            variant="outlined"
            id="search"
            label="Search Query"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g., shirt, jeans, dress"
            disabled={isLoading}
            required
            helperText="Enter product name to search in the catalog"
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField
            fullWidth
            variant="outlined"
            id="maxPrice"
            label="Max Price (Optional)"
            type="number"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            disabled={isLoading}
            helperText="Filter products by maximum price"
            InputProps={{ inputProps: { min: 0 } }}
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          <FormControl fullWidth variant="outlined" disabled={isLoading}>
            <InputLabel id="policy-label">Product Selection</InputLabel>
            <Select
              labelId="policy-label"
              id="policy"
              value={selectionPolicy}
              label="Product Selection"
              onChange={(e) => setSelectionPolicy(e.target.value as ProductSelectionPolicy)}
            >
              <MenuItem value={ProductSelectionPolicy.FIRST}>First Result</MenuItem>
              <MenuItem value={ProductSelectionPolicy.CHEAPEST}>Cheapest Product</MenuItem>
              <MenuItem value={ProductSelectionPolicy.MOST_EXPENSIVE}>Most Expensive</MenuItem>
            </Select>
            <FormHelperText>Used for "Search & Buy" auto-selection</FormHelperText>
          </FormControl>
        </Grid>
        <Grid item xs={12} sm={6}>
          <Button
            type="submit"
            fullWidth
            variant="outlined"
            color="primary"
            size="large"
            disabled={isLoading || !query.trim()}
            startIcon={isLoading ? <CircularProgress size={20} /> : <Search />}
            sx={{ height: 56 }}
          >
            {isLoading ? 'Running...' : 'Search Only'}
          </Button>
        </Grid>
        <Grid item xs={12} sm={6}>
          <Button
            type="button"
            fullWidth
            variant="contained"
            color="primary"
            size="large"
            disabled={isLoading || !query.trim()}
            onClick={handleFullAutomation}
            startIcon={isLoading ? <CircularProgress size={20} color="inherit" /> : <ShoppingCart />}
            sx={{ height: 56 }}
          >
            {isLoading ? 'Running...' : 'Search & Buy'}
          </Button>
        </Grid>
      </Grid>
    </Box>
  );
}
