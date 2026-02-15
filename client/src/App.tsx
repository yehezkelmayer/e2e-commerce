import { useState, useCallback, useRef } from 'react';
import { SearchForm } from './components';
import { getScreenshotUrl } from './services/api';
import type { SearchQuery, AutomationLog, AutomationResult, Product, SearchResult } from './types';
import {
  Container, Grid, Card, CardContent, Typography, Box, AppBar, Toolbar, Alert,
  List, ListItem, ListItemIcon, ListItemText, Paper, Button, CardActions, CardMedia,
  Chip, LinearProgress
} from '@mui/material';
import { CheckCircle, Cancel, ShoppingCart, Search, Refresh, SkipNext, TaskAlt } from '@mui/icons-material';

const WEBSOCKET_URL = 'ws://localhost:3001';
type Screen = 'search' | 'results' | 'status' | 'complete';
type AutomationStatus = 'idle' | 'searching' | 'purchasing' | 'success' | 'error';

function useAutomation() {
  const [screen, setScreen] = useState<Screen>('search');
  const [status, setStatus] = useState<AutomationStatus>('idle');
  const [logs, setLogs] = useState<AutomationLog[]>([]);
  const [searchResults, setSearchResults] = useState<SearchResult | null>(null);
  const [purchaseResult, setPurchaseResult] = useState<AutomationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const socketRef = useRef<WebSocket | null>(null);

  const connect = useCallback(() => {
    if (socketRef.current && socketRef.current.readyState < 2) {
      return socketRef.current;
    }
    const ws = new WebSocket(WEBSOCKET_URL);
    socketRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.event === 'SEARCH_COMPLETE') {
          const result = data.payload as { success: boolean; result?: SearchResult; error?: string };
          if (result.success && result.result) {
            setSearchResults(result.result);
            setScreen('results');
            setStatus('idle');
          } else {
            setError(result.error || 'Search failed.');
            setStatus('error');
            setScreen('search');
          }
        } else if (data.event === 'PURCHASE_COMPLETE' || data.event === 'AUTOMATION_COMPLETE') {
          const resultPayload = data.payload as AutomationResult;
          setPurchaseResult(resultPayload);
          setStatus(resultPayload.success ? 'success' : 'error');
          if (resultPayload.success) {
            setScreen('complete');
          } else {
            setError(resultPayload.error || 'Automation failed.');
            setScreen('status');
          }
        } else if (data.event === 'ERROR') {
           setError(data.payload.details || 'An unknown server error occurred.');
           setStatus('error');
        } else {
          setLogs(prev => [...prev, data as AutomationLog]);
          if (data.status === 'FAILED') {
            setStatus('error');
            setError(data.message || 'A step in the process failed.');
          }
        }
      } catch {
        setError('Received an invalid message from server.');
        setStatus('error');
      }
    };
    ws.onerror = () => {
      setError('WebSocket connection error. Is the server running?');
      setStatus('error');
    };
    return ws;
  }, []);

  const startSearch = useCallback((searchQuery: SearchQuery) => {
    setLogs([]);
    setSearchResults(null);
    setError(null);
    setStatus('searching');
    setScreen('status');
    const ws = connect();
    const sendMessage = () => ws.send(JSON.stringify({ type: 'START_SEARCH', payload: searchQuery }));
    if (ws.readyState === 1) sendMessage();
    else ws.onopen = sendMessage;
  }, [connect]);

  const startPurchase = useCallback((product: Product) => {
    setLogs([]);
    setPurchaseResult(null);
    setError(null);
    setStatus('purchasing');
    setScreen('status');
    const ws = connect();
    const sendMessage = () => ws.send(JSON.stringify({ type: 'START_PURCHASE', payload: { product } }));
    if (ws.readyState === 1) sendMessage();
    else ws.onopen = sendMessage;
  }, [connect]);

  const startFullAutomation = useCallback((searchQuery: SearchQuery) => {
    setLogs([]);
    setSearchResults(null);
    setPurchaseResult(null);
    setError(null);
    setStatus('purchasing');
    setScreen('status');
    const ws = connect();
    const sendMessage = () => ws.send(JSON.stringify({ type: 'START_FULL_AUTOMATION', payload: searchQuery }));
    if (ws.readyState === 1) sendMessage();
    else ws.onopen = sendMessage;
  }, [connect]);

  const reset = () => {
    setScreen('search');
    setStatus('idle');
    setLogs([]);
    setSearchResults(null);
    setPurchaseResult(null);
    setError(null);
  };

  return { screen, status, logs, searchResults, purchaseResult, error, startSearch, startPurchase, startFullAutomation, reset };
}

function App() {
  const { screen, status, logs, searchResults, purchaseResult, error, startSearch, startPurchase, startFullAutomation, reset } = useAutomation();
  const isLoading = status === 'searching' || status === 'purchasing';
  const filteredLogs = logs.filter(log => log.status === 'COMPLETED' || log.status === 'FAILED' || log.status === 'SKIPPED');

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: '#f5f5f5' }}>
      <AppBar position="static">
        <Toolbar>
          <Search sx={{ mr: 1 }} />
          <Typography variant="h6" sx={{ flexGrow: 1 }}>E2E Commerce</Typography>
          {screen !== 'search' && (
            <Button color="inherit" startIcon={<Refresh />} onClick={reset}>
              New Search
            </Button>
          )}
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

        {/* SEARCH SCREEN */}
        {screen === 'search' && (
          <Box>
            <Typography variant="h4" gutterBottom align="center" sx={{ color: '#1a1a1a', fontWeight: 600 }}>
              E2E Commerce Automation
            </Typography>
            <Typography variant="body1" align="center" sx={{ mb: 4, color: '#424242' }}>
              Automate shopping on automationexercise.com - from search to checkout
            </Typography>

            <Paper sx={{ p: 3, mb: 4 }}>
              <Typography variant="h6" gutterBottom>Start Automation</Typography>
              <SearchForm onSearch={startSearch} onFullAutomation={startFullAutomation} isLoading={isLoading} />
            </Paper>

            <Typography variant="h6" gutterBottom>How it works:</Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} md={4}>
                <Card>
                  <CardContent>
                    <Search color="primary" sx={{ fontSize: 40, mb: 1 }} />
                    <Typography variant="h6">1. Search</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Enter a product name. The automation searches the catalog and extracts matching products.
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} md={4}>
                <Card>
                  <CardContent>
                    <ShoppingCart color="secondary" sx={{ fontSize: 40, mb: 1 }} />
                    <Typography variant="h6">2. Add to Cart</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Pick a product manually or let automation choose based on your selection policy.
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} md={4}>
                <Card>
                  <CardContent>
                    <TaskAlt color="success" sx={{ fontSize: 40, mb: 1 }} />
                    <Typography variant="h6">3. Checkout</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Automation completes checkout with registration, shipping, and payment.
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </Box>
        )}

        {/* RESULTS SCREEN */}
        {screen === 'results' && searchResults && (
          <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
              <Typography variant="h5">Search Results</Typography>
              <Chip label={`${searchResults.products.length} products`} color="primary" />
            </Box>
            <Grid container spacing={2}>
              {searchResults.products.map(p => (
                <Grid item key={p.id} xs={12} sm={6} md={4} lg={3}>
                  <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                    <CardMedia
                      component="img"
                      height="160"
                      image={p.imageUrl || '/placeholder.svg'}
                      alt={p.title}
                    />
                    <CardContent sx={{ flexGrow: 1 }}>
                      <Typography variant="subtitle1" sx={{ height: 48, overflow: 'hidden' }}>
                        {p.title}
                      </Typography>
                      <Typography variant="h6" color="primary">
                        {p.currency} {p.price}
                      </Typography>
                    </CardContent>
                    <CardActions>
                      <Button
                        fullWidth
                        variant="contained"
                        startIcon={<ShoppingCart />}
                        onClick={() => startPurchase(p)}
                        disabled={isLoading}
                      >
                        Buy Now
                      </Button>
                    </CardActions>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Box>
        )}

        {/* STATUS SCREEN */}
        {screen === 'status' && (
          <Paper sx={{ p: 3 }}>
            <Typography variant="h5" gutterBottom>
              {status === 'searching' ? 'Searching Products...' : 'Processing Purchase...'}
            </Typography>
            {isLoading && <LinearProgress sx={{ mb: 2 }} />}
            <List>
              {filteredLogs.map((log, i) => (
                <ListItem key={i} sx={{
                  backgroundColor: log.status === 'COMPLETED' ? '#c8e6c9' :
                                   log.status === 'FAILED' ? '#ffcdd2' : '#e0e0e0',
                  border: log.status === 'COMPLETED' ? '1px solid #4caf50' :
                          log.status === 'FAILED' ? '1px solid #f44336' : '1px solid #9e9e9e',
                  mb: 1,
                  borderRadius: 1
                }}>
                  <ListItemIcon>
                    {log.status === 'COMPLETED' ? <CheckCircle sx={{ color: '#2e7d32' }} /> :
                     log.status === 'FAILED' ? <Cancel sx={{ color: '#c62828' }} /> :
                     <SkipNext sx={{ color: '#616161' }} />}
                  </ListItemIcon>
                  <ListItemText
                    primary={log.step}
                    secondary={
                      <>
                        {log.message}
                        {log.durationMs !== undefined && (
                          <span style={{ marginLeft: 8, fontWeight: 500 }}>
                            ({(log.durationMs / 1000).toFixed(1)}s)
                          </span>
                        )}
                      </>
                    }
                    primaryTypographyProps={{ color: '#212121', fontWeight: 500 }}
                    secondaryTypographyProps={{ color: '#424242' }}
                  />
                </ListItem>
              ))}
            </List>
            {filteredLogs.length === 0 && <Typography color="text.secondary">Starting...</Typography>}
          </Paper>
        )}

        {/* COMPLETE SCREEN */}
        {screen === 'complete' && purchaseResult && (
          <Paper sx={{ p: 4, textAlign: 'center' }}>
            <TaskAlt sx={{ fontSize: 80, color: 'success.main', mb: 2 }} />
            <Typography variant="h4" color="success.main" gutterBottom>
              Purchase Complete!
            </Typography>
            {purchaseResult.selectedProduct && (
              <Typography variant="h6" color="text.secondary" gutterBottom>
                {purchaseResult.selectedProduct.title}
              </Typography>
            )}
            {purchaseResult.screenshotPath && (
              <Box sx={{ my: 3 }}>
                <img
                  src={getScreenshotUrl(purchaseResult.screenshotPath.split('/').pop() || '')}
                  alt="Confirmation"
                  style={{ maxWidth: '100%', maxHeight: 400, border: '1px solid #ddd', borderRadius: 8 }}
                />
              </Box>
            )}
            <Button variant="contained" startIcon={<Refresh />} onClick={reset} size="large">
              Start New Search
            </Button>
          </Paper>
        )}
      </Container>

      <Box component="footer" sx={{ py: 2, textAlign: 'center', borderTop: '1px solid #ddd', backgroundColor: 'white' }}>
        <Typography variant="body2" color="text.secondary">
          E2E Commerce - Educational Automation Project
        </Typography>
      </Box>
    </Box>
  );
}

export default App;
