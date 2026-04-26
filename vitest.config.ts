import { defineConfig } from 'vitest/config';

const coverageFiles = [
  'src/user/user.service.ts',
  'src/article/article.service.ts',
  'src/article/article-status.util.ts',
  'src/auth/auth.service.ts',
  'src/category/category.service.ts',
  'src/comment/comment.service.ts',
  'src/common/guards/jwt-auth.guard.ts',
  'src/common/guards/roles.guard.ts',
  'src/common/filters/all-exceptions.filter.ts',
  'src/common/interceptors/strip-sensitive-user-fields.interceptor.ts',
  'src/common/errors/domain-error.ts',
  'src/common/jwt-config.ts',
  'src/common/auth-mode.ts',
  'src/common/validation/validation-pipe-factory.utils.ts',
  'src/common/decorators/roles.decorator.ts',
];

export default defineConfig({
  test: {
    globals: false,
    environment: 'node',
    pool: 'forks',
    fileParallelism: false,
    include: ['src/**/*.unit.spec.ts'],
    setupFiles: ['./vitest.setup.ts'],
    testTimeout: 15000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: coverageFiles,
      exclude: ['**/*.unit.spec.ts'],
      thresholds: {
        lines: 90,
        branches: 85,
        functions: 80,
        statements: 90,
      },
    },
  },
});
