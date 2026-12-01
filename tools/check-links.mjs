import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const INLINE = /!?\[[^\]]*\]\(\s*(<[^>]*>|[^)\s]+)(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/g;
const DEFINITION = /^\s{0,3}\[[^\]]+\]:\s*(<[^>]*>|\S+)/gm;
const FENCE = /^\s*(`{3,}|~{3,})/;
const SCHEME = /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i;

function withoutCode(text) {
  const kept = [];
  let fence = null;
  for (const line of String(text).split(/\r?\n/)) {
    const marker = FENCE.exec(line)?.[1];
    if (fence) {
      if (marker && marker[0] === fence[0] && marker.length >= fence.length) fence = null;
      kept.push('');
    } else if (marker) {
      fence = marker;
      kept.push('');
    } else {
      kept.push(line.replace(/`[^`]*`/g, ''));
    }
  }
  return kept.join('\n');
}

function targets(text) {
  const prose = withoutCode(text);
  const found = [...prose.matchAll(INLINE), ...prose.matchAll(DEFINITION)].map((match) => ({ at: match.index, raw: match[1] }));
  return found.sort((a, b) => a.at - b.at).map(({ raw }) => raw.replace(/^<|>$/g, ''));
}

function pathOf(link) {
  const bare = link.replace(/[#?].*$/, '');
  try {
    return decodeURIComponent(bare);
  } catch {
    return bare;
  }
}

// files: [{ file, text }]. Returns [{ file, link }] for each relative link whose target does not exist.
export function brokenLinks(files, exists = existsSync) {
  const broken = [];
  for (const { file, text } of files) {
    for (const link of targets(text)) {
      if (SCHEME.test(link)) continue;
      const path = pathOf(link);
      if (path !== '' && !exists(resolve(dirname(file), path))) broken.push({ file, link });
    }
  }
  return broken;
}

function trackedMarkdown() {
  const listed = execFileSync('git', ['ls-files', '-z', '--', '*.md'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const files = [];
  for (const file of listed.split('\0').filter(Boolean)) {
    try {
      files.push({ file: resolve(file), text: readFileSync(file, 'utf8') });
    } catch {
      // a tracked file deleted in the working tree has no links to check
    }
  }
  return files;
}

function main() {
  const broken = brokenLinks(trackedMarkdown());
  for (const { file, link } of broken) console.log(`${file.slice(process.cwd().length + 1).replace(/\\/g, '/')}: broken link "${link}"`);
  return broken.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main();
}
