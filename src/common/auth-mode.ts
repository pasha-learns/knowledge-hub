export function isAuthMode(): boolean {
  return process.env.TEST_MODE === 'auth';
}
