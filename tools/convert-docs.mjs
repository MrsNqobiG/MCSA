#!/usr/bin/env node
/**
 * convert-docs.mjs — convert every .docx in docs/ to greppable markdown in docs/converted/.
 *
 * The project .docx files are genuine OOXML Word documents (CLAUDE.md v1 wrongly said
 * they were plain markdown). This converter is dependency-free: a minimal zip reader
 * (central directory + inflateRawSync) plus a w:document.xml → markdown pass that
 * preserves headings, list items, tables and text. Formatting (bold/italic) is dropped
 * on purpose — the converted files exist so build loops can grep and cite them.
 * The source .docx always wins over the conversion.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const DOCS = path.join(ROOT, 'docs');
const OUT = path.join(DOCS, 'converted');

// ---------- minimal zip reader ----------
function readZipEntry(buf, wantedName) {
  // find End Of Central Directory (scan back for signature 0x06054b50)
  let eocd = -1;
  for (let i = buf.length - 22; i >= 0; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('no EOCD — not a zip');
  const count = buf.readUInt16LE(eocd + 10);
  let off = buf.readUInt32LE(eocd + 16);
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(off) !== 0x02014b50) throw new Error('bad central directory entry');
    const method = buf.readUInt16LE(off + 10);
    const compSize = buf.readUInt32LE(off + 20);
    const nameLen = buf.readUInt16LE(off + 28);
    const extraLen = buf.readUInt16LE(off + 30);
    const commentLen = buf.readUInt16LE(off + 32);
    const localOff = buf.readUInt32LE(off + 42);
    const name = buf.toString('utf8', off + 46, off + 46 + nameLen);
    if (name === wantedName) {
      const lNameLen = buf.readUInt16LE(localOff + 26);
      const lExtraLen = buf.readUInt16LE(localOff + 28);
      const dataStart = localOff + 30 + lNameLen + lExtraLen;
      const data = buf.subarray(dataStart, dataStart + compSize);
      return method === 8 ? zlib.inflateRawSync(data) : Buffer.from(data);
    }
    off += 46 + nameLen + extraLen + commentLen;
  }
  throw new Error(`${wantedName} not found in zip`);
}

// ---------- docx xml → markdown ----------
const decode = (s) => s
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

function paraText(p) {
  let t = '';
  for (const m of p.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\/>|<w:br\/>/g)) {
    if (m[0].startsWith('<w:tab')) t += '\t';
    else if (m[0].startsWith('<w:br')) t += ' ';
    else t += decode(m[1]);
  }
  return t.trim();
}

function paraToMd(p) {
  const text = paraText(p);
  if (!text) return null;
  const style = p.match(/<w:pStyle w:val="([^"]+)"/)?.[1] ?? '';
  const h = style.match(/^Heading(\d)$/);
  if (h) return '#'.repeat(Math.min(+h[1] + 1, 6)) + ' ' + text;
  if (style === 'Title') return '# ' + text;
  if (style === 'ListParagraph' || /<w:numPr>/.test(p)) return '- ' + text;
  return text;
}

function tableToMd(tbl) {
  const rows = [];
  for (const tr of tbl.matchAll(/<w:tr[\s>][\s\S]*?<\/w:tr>/g)) {
    const cells = [];
    for (const tc of tr[0].matchAll(/<w:tc[\s>][\s\S]*?<\/w:tc>/g)) {
      const parts = [];
      for (const p of tc[0].matchAll(/<w:p[\s>][\s\S]*?<\/w:p>/g)) {
        const t = paraText(p[0]);
        if (t) parts.push(t);
      }
      cells.push(parts.join(' ').replace(/\|/g, '\\|'));
    }
    if (cells.length) rows.push(cells);
  }
  if (!rows.length) return null;
  const md = ['| ' + rows[0].join(' | ') + ' |', '|' + rows[0].map(() => '---').join('|') + '|'];
  for (const r of rows.slice(1)) md.push('| ' + r.join(' | ') + ' |');
  return md.join('\n');
}

function docxToMd(buf) {
  const xml = readZipEntry(buf, 'word/document.xml').toString('utf8');
  const bodyStart = xml.indexOf('<w:body');
  const body = xml.slice(bodyStart, xml.indexOf('</w:body>'));
  const out = [];
  let i = 0;
  while (i < body.length) {
    const nextTbl = body.indexOf('<w:tbl>', i);
    const nextP = body.slice(i).search(/<w:p[\s>/]/);
    const pIdx = nextP < 0 ? -1 : i + nextP;
    if (nextTbl >= 0 && (pIdx < 0 || nextTbl < pIdx)) {
      const end = body.indexOf('</w:tbl>', nextTbl) + 8;
      const md = tableToMd(body.slice(nextTbl, end));
      if (md) out.push(md);
      i = end;
    } else if (pIdx >= 0) {
      if (body.slice(pIdx).startsWith('<w:p/>')) { i = pIdx + 6; continue; }
      const end = body.indexOf('</w:p>', pIdx);
      if (end < 0) break;
      const md = paraToMd(body.slice(pIdx, end + 6));
      if (md) out.push(md);
      i = end + 6;
    } else break;
  }
  return out.join('\n\n') + '\n';
}

// ---------- run over every docx in docs/ ----------
fs.mkdirSync(OUT, { recursive: true });
const docxFiles = fs.readdirSync(DOCS).filter((f) => f.toLowerCase().endsWith('.docx')).sort();
if (!docxFiles.length) { console.error('no .docx files in docs/'); process.exit(1); }
let failures = 0;
for (const f of docxFiles) {
  const outName = f.replace(/\.docx$/i, '.md');
  try {
    const md = docxToMd(fs.readFileSync(path.join(DOCS, f)));
    const header = `<!-- Converted from docs/${f} by tools/convert-docs.mjs. The source .docx is authoritative; this file exists so build loops can grep and cite it. -->\n\n`;
    fs.writeFileSync(path.join(OUT, outName), header + md);
    const headings = (md.match(/^#+ /gm) || []).length;
    console.log(`OK  ${f} -> converted/${outName} (${md.length} chars, ${headings} headings)`);
  } catch (e) {
    failures++;
    console.error(`FAIL ${f}: ${e.message}`);
  }
}
process.exit(failures ? 1 : 0);
