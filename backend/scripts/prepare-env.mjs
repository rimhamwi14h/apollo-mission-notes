import { existsSync, copyFileSync } from 'node:fs';

if (!existsSync('backend/.env')) {
  copyFileSync('backend/.env.example', 'backend/.env');
}