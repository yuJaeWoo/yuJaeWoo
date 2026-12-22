// 끝나지 않는 GIF를 조각조각 만들기 위한 최소 인코더.
const word = (n) => [n & 255, n >> 8];

export function gifHeader(width, height, palette) {
  const table = Buffer.alloc(768);
  palette.forEach((rgb, i) => table.writeUIntBE(rgb, i * 3, 3));
  return Buffer.concat([Buffer.from('GIF89a'), Buffer.from([...word(width), ...word(height), 0xf7, 0, 0]), table]);
}

// transparent 번호의 픽셀은 이전 화면이 그대로 비친다.
export function gifFrame({ x, y, width, height, pixels, delay, transparent }) {
  const flags = transparent === undefined ? 0x04 : 0x05;
  return Buffer.concat([
    Buffer.from([0x21, 0xf9, 4, flags, ...word(delay), transparent ?? 0, 0]),
    Buffer.from([0x2c, ...word(x), ...word(y), ...word(width), ...word(height), 0, 8]),
    lzw(pixels),
  ]);
}

function lzw(pixels) {
  const CLEAR = 256;
  const END = 257;
  const out = [];
  let bits = 0;
  let count = 0;
  let size = 9;
  let next = 258;
  let table = new Map();
  const emit = (code) => {
    bits |= code << count;
    count += size;
    while (count >= 8) {
      out.push(bits & 255);
      bits >>>= 8;
      count -= 8;
    }
  };
  emit(CLEAR);
  let prefix = pixels[0];
  for (let i = 1; i < pixels.length; i += 1) {
    const key = (prefix << 8) | pixels[i];
    const found = table.get(key);
    if (found !== undefined) {
      prefix = found;
      continue;
    }
    emit(prefix);
    if (next === 4096) {
      emit(CLEAR);
      table = new Map();
      next = 258;
      size = 9;
    } else {
      if (next === 1 << size) size += 1;
      table.set(key, next);
      next += 1;
    }
    prefix = pixels[i];
  }
  emit(prefix);
  // 디코더는 방금 코드로 항목을 하나 더 만들므로 END의 비트 수도 맞춰야 한다.
  if (next === 1 << size && size < 12) size += 1;
  emit(END);
  if (count > 0) out.push(bits & 255);

  const blocks = [];
  for (let i = 0; i < out.length; i += 255) {
    const part = out.slice(i, i + 255);
    blocks.push(Buffer.from([part.length, ...part]));
  }
  return Buffer.concat([...blocks, Buffer.from([0])]);
}
