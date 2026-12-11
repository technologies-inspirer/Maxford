import { createHash } from 'node:crypto';
import express from 'express';
import { badRequest } from './errors.js';

// What a file really is, from its first bytes (the browser's Content-Type is not trusted).
export function sniff(buffer) {
  const at = (offset, text) => buffer.subarray(offset, offset + text.length).toString('latin1') === text;
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (at(0, '\x89PNG\r\n\x1a\n')) return 'image/png';
  if (at(0, 'RIFF') && at(8, 'WEBP')) return 'image/webp';
  if (at(0, 'RIFF') && at(8, 'WAVE')) return 'audio/wav';
  if (at(0, 'OggS')) return 'audio/ogg';
  if (at(0, 'ID3') || (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0)) return 'audio/mpeg';
  if (at(4, 'ftyp')) return 'audio/mp4';
  return null;
}

// A JPEG, PNG or WebP picture's size in pixels, read from its header.
export function imageSize(buffer, mime) {
  if (mime === 'image/png') return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  if (mime === 'image/webp') {
    const kind = buffer.subarray(12, 16).toString('latin1');
    if (kind === 'VP8X') return { width: 1 + buffer.readUIntLE(24, 3), height: 1 + buffer.readUIntLE(27, 3) };
    if (kind === 'VP8L') { const bits = buffer.readUInt32LE(21); return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }; }
    if (kind === 'VP8 ') return { width: buffer.readUInt16LE(26) & 0x3fff, height: buffer.readUInt16LE(28) & 0x3fff };
    return null;
  }
  if (mime === 'image/jpeg') {
    let offset = 2;
    while (offset + 9 < buffer.length) {
      if (buffer[offset] !== 0xff) { offset++; continue; }
      const marker = buffer[offset + 1];
      const length = buffer.readUInt16BE(offset + 2);
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { width: buffer.readUInt16BE(offset + 7), height: buffer.readUInt16BE(offset + 5) };
      offset += 2 + length;
    }
  }
  return null;
}

export const rawBody = limit => express.raw({ type: () => true, limit });

// Checks an uploaded picture (JPEG, PNG or WebP; other formats are converted to JPEG in the browser first).
export function readImage(request) {
  const buffer = request.body;
  if (!Buffer.isBuffer(buffer) || !buffer.length) throw badRequest('Choose an image file.');
  const mime = sniff(buffer);
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) throw badRequest('Use a JPEG, PNG or WebP image.');
  const size = imageSize(buffer, mime);
  if (!size || size.width < 1 || size.height < 1 || size.width > 12000 || size.height > 12000) throw badRequest('This image could not be read, or it is larger than 12000 pixels.');
  return { buffer, mime, ...size };
}

export function readAudio(request) {
  const buffer = request.body;
  if (!Buffer.isBuffer(buffer) || !buffer.length) throw badRequest('Choose an audio file.');
  const mime = sniff(buffer);
  if (!mime?.startsWith('audio/')) throw badRequest('Use an MP3, M4A, OGG or WAV recording.');
  return { buffer, mime };
}

export async function storeAsset(db, { buffer, mime, width = null, height = null }) {
  const sha256 = createHash('sha256').update(buffer).digest();
  const { rows: [asset] } = await db.query(
    'INSERT INTO assets (mime, byte_size, width, height, sha256, data) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, mime, width, height',
    [mime, buffer.length, width, height, sha256, buffer]);
  return asset;
}

// Removes assets nothing refers to any more (after a page, cover or picture was replaced or deleted).
export async function deleteUnusedAssets(db, ids) {
  const list = [...new Set(ids.filter(Boolean))];
  if (!list.length) return;
  await db.query(
    `DELETE FROM assets a WHERE a.id = ANY($1::uuid[])
       AND NOT EXISTS (SELECT 1 FROM book_pages p WHERE p.asset_id = a.id OR p.thumb_asset_id = a.id)
       AND NOT EXISTS (SELECT 1 FROM books b WHERE b.cover_asset_id = a.id)
       AND NOT EXISTS (SELECT 1 FROM library_cards c WHERE c.asset_id = a.id)
       AND NOT EXISTS (SELECT 1 FROM school_profiles s WHERE s.logo_asset_id = a.id)
       AND NOT EXISTS (SELECT 1 FROM book_pages p WHERE p.overlays @> jsonb_build_array(jsonb_build_object('assetId', a.id::text)))
       AND NOT EXISTS (SELECT 1 FROM app_settings st WHERE st.key = 'organization' AND a.id::text IN (st.value->>'logoAssetId', st.value->>'letterHeadAssetId'))`,
    [list]);
}
