import { fitsVideo, type Channel } from "./post-check";

// JPEG의 프레임 헤더에서 실제 크기를 읽는다. MIME과 확장자는 신뢰하지 않는다.
export function jpegSize(file: Buffer) {
  if (file.length < 12 || file.length > 4000000 || file.readUInt16BE() !== 0xffd8 ||
      file.readUInt16BE(file.length - 2) !== 0xffd9) return;
  let frame;
  for (let i = 2; i + 4 < file.length;) {
    if (file[i++] !== 0xff) return;
    while (file[i] === 0xff) i++;
    if (i + 3 >= file.length) return;
    const tag = file[i++];
    const size = file.readUInt16BE(i);
    if (size < 2 || size + i > file.length) return;
    if (tag === 0xda) return size >= 6 && size + i < file.length - 2 ? frame : undefined;
    if ([0xc0, 0xc1, 0xc2].includes(tag) && size >= 8) {
      const width = file.readUInt16BE(i + 5), height = file.readUInt16BE(i + 3);
      if (!width || !height || size !== 8 + 3 * file[i + 7]) return;
      frame = { width, height };
    }
    i += size;
  }
}
export function fitsImage(file: Buffer, channel: Channel) {
  const size = jpegSize(file);
  if (!size) return false;
  const ratio = size.width / size.height;
  return channel === "인스타그램" ? ratio >= 0.8 && ratio <= 1.91 : ratio >= 0.1 && ratio <= 10;
}

// MP4 상자의 경계를 따라간다. 영상 본문에서 헤더처럼 보이는 문자열은 읽지 않는다.
function boxes(data: Buffer) {
  const result: { type: string; data: Buffer }[] = [];
  for (let offset = 0; offset < data.length;) {
    const size = data.readUInt32BE(offset);
    if (size < 8 || offset + size > data.length || result.length >= 512) throw Error();
    result.push({
      type: data.toString("latin1", offset + 4, offset + 8),
      data: data.subarray(offset + 8, offset + size),
    });
    offset += size;
  }
  return result;
}
function child(data: Buffer, type: string) {
  const match = boxes(data).find((b) => b.type === type);
  if (!match) throw Error();
  return match.data;
}
function duration(header: Buffer) {
  const wide = header[0] === 1;
  const offset = wide ? 20 : 12;
  const ticks = wide ? Number(header.readBigUInt64BE(offset + 4)) : header.readUInt32BE(offset + 4);
  return ticks / header.readUInt32BE(offset);
}
export function mp4Duration(file: Buffer) {
  try {
    const parts = boxes(file);
    const movie = parts.findIndex((b) => b.type === "moov");
    if (parts[0]?.type !== "ftyp" || parts[0].data.toString("latin1", 0, 4) === "qt  " ||
        movie < 1 || parts.findIndex((b) => b.type === "mdat" && b.data.length) <= movie) return;
    const meta = parts[movie].data;
    const seconds = duration(child(meta, "mvhd"));
    if (!fitsVideo(file.length, seconds)) return;
    let videos = 0;
    for (const track of boxes(meta).filter((b) => b.type === "trak")) {
      if (boxes(track.data).some((b) => b.type === "edts")) return;
      const media = child(track.data, "mdia");
      const kind = child(media, "hdlr").toString("latin1", 8, 12);
      const table = child(child(media, "minf"), "stbl");
      const samples = boxes(child(table, "stsd").subarray(8));
      if (samples.length !== 1) return;
      const { type, data } = samples[0];
      if (kind === "soun") {
        if (type !== "mp4a" || data.readUInt16BE(24) > 48000 || ![1, 2].includes(data.readUInt16BE(16))) return;
      } else if (kind === "vide") {
        if (!["avc1", "avc3", "hvc1", "hev1"].includes(type)) return;
        const width = data.readUInt16BE(24), height = data.readUInt16BE(26);
        if (width > 1920 || width / height < 0.01 || width / height > 10 || !height) return;
        const length = duration(child(media, "mdhd"));
        const fps = child(table, "stsz").readUInt32BE(8) / length;
        if (!fitsVideo(file.length, length) || fps < 23 || fps > 60) return;
        videos++;
      } else return;
    }
    if (videos === 1) return seconds;
  } catch {
    return;
  }
}
