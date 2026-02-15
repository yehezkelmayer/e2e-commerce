/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['<rootDir>/tests/e2e/**/*.e2e.test.ts'],
  transform: {
    '^.+\.ts$': 'ts-jest',
  },
  testTimeout: 120000, // 2 minutes for E2E tests
  verbose: true,
};
