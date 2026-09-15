import dotenv from 'dotenv';
import path from 'node:path';
import { defineConfig } from 'prisma/config';

dotenv.config({ path: path.join(__dirname, '.env'), override: true });

export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url: process.env.DATABASE_URL || 'postgresql://snm_admin:snm_password_2026_sec!@localhost:5432/memo_control_plane?schema=public',
  },
});
