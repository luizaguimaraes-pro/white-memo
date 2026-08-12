// Aqui você pode adicionar setups globais, como carregar variáveis de ambiente fictícias para testes.
process.env.S3_ENDPOINT = 'http://localhost:9000';
process.env.S3_REGION = 'us-east-1';
process.env.S3_ACCESS_KEY = 'admin';
process.env.S3_SECRET_KEY = 'admin123';
process.env.S3_BUCKET_NAME = 'whitememo-local';
process.env.MEMORIA_CLIENT = 'arquivo-demo';
process.env.CLIENT_ID = 'test-client';
process.env.TELEMETRY_TOKEN = '00000000000000000000000000';
process.env.DATABASE_URL = 'postgresql://localhost/fake';
process.env.AUTH_SECRET = '12345678901234567890123456789012';
