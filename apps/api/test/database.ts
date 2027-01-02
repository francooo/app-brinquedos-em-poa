export const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:55432/brinca_test';
// Os testes apagam dados: só aceitam um banco local.
if (!['localhost', '127.0.0.1'].includes(new URL(TEST_DATABASE_URL).hostname)) throw new Error('TEST_DATABASE_URL precisa ser local');
