process.env.NODE_ENV = 'test';
process.env.PORT = '0';
process.env.DATABASE_URL = process.env.DATABASE_URL || 'file:./test.db';
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test-access-secret-32-chars-min!!';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test-refresh-secret-32-chars-min!';
process.env.STORAGE_DRIVER = 'local';
process.env.LOCAL_STORAGE_DIR = './uploads-test';
