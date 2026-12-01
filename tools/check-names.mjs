import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function matcher(word) {
  const body = escapeRegExp(word);
  return new RegExp(/\s/.test(word) ? body : `(?<![\\p{L}\\p{N}_])${body}(?![\\p{L}\\p{N}_])`, 'iu');
}

export function findBanned(files, words) {
  const matchers = words.filter((word) => word.trim() !== '').map((word) => [word, matcher(word)]);
  const found = [];
  for (const { file, text } of files) {
    String(text).split(/\r?\n/).forEach((lineText, index) => {
      for (const [word, pattern] of matchers) {
        if (pattern.test(lineText)) found.push({ file, line: index + 1, word });
      }
    });
  }
  return found;
}

function loadWords() {
  const fromEnv = process.env.BANNED_WORDS;
  let text = fromEnv && fromEnv.trim() !== '' ? fromEnv : null;
  if (text === null) {
    try {
      text = readFileSync(join(homedir(), '.story-workflow', 'banned-words.txt'), 'utf8');
    } catch {
      return null;
    }
  }
  return text.split(/\r?\n/).map((word) => word.trim()).filter(Boolean);
}

function trackedTextFiles() {
  const listed = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const files = [];
  for (const file of listed.split('\0').filter(Boolean)) {
    try {
      const text = readFileSync(file, 'utf8');
      if (!text.includes('\0')) files.push({ file, text });
    } catch {
      // a tracked file deleted in the working tree has nothing to scan
    }
  }
  return files;
}

function main() {
  const words = loadWords();
  if (words === null) {
    console.error('No banned-words list found. Put one word or phrase per line in ~/.story-workflow/banned-words.txt (on Windows %USERPROFILE%\\.story-workflow\\banned-words.txt), or set the BANNED_WORDS variable to the list separated by newlines.');
    return 2;
  }
  const found = findBanned(trackedTextFiles(), words);
  for (const { file, line, word } of found) console.log(`${file}:${line}: banned word "${word}"`);
  return found.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main();
}
