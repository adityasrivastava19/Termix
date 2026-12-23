import * as readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

export async function getPrompt() {
  const rl = readline.createInterface({ input, output });
  try {
    return await rl.question('> ');
  } finally {
    rl.close();
  }
}