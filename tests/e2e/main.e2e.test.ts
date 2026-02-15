/**
 * E2E Test Suite
 *
 * Implements specification section 5:
 * - At least one E2E test
 * - Runs the full flow: search -> add to cart -> checkout -> success
 * - The test must generate a screenshot of the confirmation screen
 */

import { runAutomation } from '../../server/src/automation';
import { SearchQuery, ProductSelectionPolicy } from '../../server/src/domain';
import * as fs from 'fs';
import * as path from 'path';

// Increase timeout for E2E tests which can be slow
// Full automation including browser launch, search, checkout takes ~90 seconds
jest.setTimeout(180000); // 3 minutes

describe('E2E Automation Flow', () => {
  let screenshotPath: string | undefined;

  // NOTE: Not cleaning up screenshot - it serves as proof of successful test run
  // as required by the assignment specification

  it('should complete the full search-to-purchase flow successfully', async () => {
    const searchQuery: SearchQuery = {
      query: 'tshirt',
      selectionPolicy: ProductSelectionPolicy.FIRST,
    };

    const result = await runAutomation(searchQuery, 'e2e-test-run');

    // Store path for cleanup
    screenshotPath = result.screenshotPath;

    // 1. Assert overall success
    expect(result.success).toBe(true);
    expect(result.error).toBeUndefined();

    // 2. Assert a product was selected and purchased
    expect(result.selectedProduct).toBeDefined();
    expect(result.selectedProduct?.title.toLowerCase()).toContain('tshirt');

    // 3. Assert that a screenshot was created as proof (as required by spec)
    expect(screenshotPath).toBeDefined();
    expect(typeof screenshotPath).toBe('string');
    
    // Verify the screenshot file actually exists
    const absolutePath = path.resolve(screenshotPath as string);
    expect(fs.existsSync(absolutePath)).toBe(true);
  });
});
