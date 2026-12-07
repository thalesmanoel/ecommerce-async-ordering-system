module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/apps/api-gateway'],
  testMatch: ['**/*.spec.ts'],
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { tsconfig: 'apps/api-gateway/tsconfig.spec.json' }],
  },
};
