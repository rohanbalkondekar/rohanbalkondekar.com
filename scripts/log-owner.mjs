import { neon } from '@neondatabase/serverless';
import { text } from 'node:stream/consumers';
import { setOwner } from '../live-log/auth.mjs';

if (process.stdin.isTTY || process.argv.length !== 3) throw new Error('Pipe the password on stdin and pass the email as the only argument.');
await setOwner(neon(process.env.DATABASE_URL), process.argv[2], (await text(process.stdin)).replace(/\r?\n$/, ''));
console.log('Journal owner saved. Previous browser sessions revoked.');
