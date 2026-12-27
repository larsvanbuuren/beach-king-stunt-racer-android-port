import { t } from './i18n.js';

// Leest een (ongedeeld, niet-zip64) zipbestand zonder het in het geheugen te laden.
const CRC = new Uint32Array(256).map((_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});

const bytes = async blob => new DataView(await blob.arrayBuffer());

export async function readEntries(file) {
  const tail = await bytes(file.slice(Math.max(0, file.size - 65557)));
  let end = tail.byteLength - 22;
  while (end >= 0 && tail.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error(t('This is not a complete zip file. Has the download finished?', 'Dit is geen (compleet) zipbestand. Is de download helemaal klaar?'));
  const count = tail.getUint16(end + 10, true);
  const size = tail.getUint32(end + 12, true);
  const start = tail.getUint32(end + 16, true);
  const dir = await bytes(file.slice(start, start + size));
  const entries = [];
  for (let at = 0, i = 0; i < count; i++) {
    if (dir.getUint32(at, true) !== 0x02014b50) throw new Error(t('The zip file is damaged. Download it again.', 'De inhoudsopgave van de zip is beschadigd.'));
    const nameLength = dir.getUint16(at + 28, true);
    entries.push({
      name: new TextDecoder().decode(new Uint8Array(dir.buffer, at + 46, nameLength)),
      method: dir.getUint16(at + 10, true),
      crc: dir.getUint32(at + 16, true),
      packed: dir.getUint32(at + 20, true),
      size: dir.getUint32(at + 24, true),
      offset: dir.getUint32(at + 42, true),
    });
    at += 46 + nameLength + dir.getUint16(at + 30, true) + dir.getUint16(at + 32, true);
  }
  return entries;
}

/** Pakt één bestand uit naar een WritableStream en controleert lengte en CRC. */
export async function extract(file, entry, writable, onBytes) {
  const head = await bytes(file.slice(entry.offset, entry.offset + 30));
  if (head.byteLength < 30 || head.getUint32(0, true) !== 0x04034b50) throw new Error(t('The zip file is damaged: ', 'De zip is beschadigd: ') + entry.name);
  const start = entry.offset + 30 + head.getUint16(26, true) + head.getUint16(28, true);
  let stream = file.slice(start, start + entry.packed).stream();
  if (entry.method === 8) stream = stream.pipeThrough(new DecompressionStream('deflate-raw'));
  else if (entry.method !== 0) throw new Error(t('Unknown compression: ', 'Onbekende compressie: ') + entry.name);
  let crc = 0xffffffff, total = 0;
  await stream.pipeThrough(new TransformStream({
    transform(chunk, controller) {
      for (let i = 0; i < chunk.length; i++) crc = CRC[(crc ^ chunk[i]) & 255] ^ (crc >>> 8);
      total += chunk.length;
      onBytes(chunk.length);
      controller.enqueue(chunk);
    },
    flush() {
      // Een fout hier breekt ook het schrijven af, dus een half bestand blijft nooit staan.
      if (total !== entry.size || (crc ^ 0xffffffff) >>> 0 !== entry.crc) throw new Error(t('The zip file is damaged: ', 'De zip is beschadigd: ') + entry.name);
    },
  })).pipeTo(writable);
}
