"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import { ImagePlus, LayoutTemplate } from "lucide-react";
import { quietButton } from "@/app/styles";
import { useSpace, row } from "./shared";

async function jpeg(file?: File, headline = "", color = "") {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  if (file) {
    if (file.size > 12000000 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw Error();
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    canvas.width = bitmap.width * scale;
    canvas.height = bitmap.height * scale;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
  } else {
    await document.fonts.ready;
    canvas.width = 1080;
    canvas.height = 1350;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1080, 1350);
    ctx.fillStyle =
      parseInt(color.slice(1, 3), 16) * 299 + parseInt(color.slice(3, 5), 16) * 587 + parseInt(color.slice(5), 16) * 114 >
      155000
        ? "#101114"
        : "white";
    ctx.font = "600 76px 'IBM Plex Sans KR', sans-serif";
    const lines = [""];
    for (const char of headline.trim().split("\n")[0]) {
      if (ctx.measureText(lines.at(-1) + char).width > 892) lines.push("");
      lines[lines.length - 1] += char;
    }
    ctx.fillRect(90, 125, 90, 12);
    lines
      .slice(0, 8)
      .forEach((line, i) =>
        ctx.fillText(
          line + (i === 7 && lines.length > 8 ? "…" : ""),
          90,
          700 + (i - (Math.min(lines.length, 8) - 1) / 2) * 110,
          900,
        ),
      );
  }
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject()), "image/jpeg", 0.89),
  );
}
export function Picture({ src, alt = "" }: { src: string; alt?: string }) {
  return (
    <Image
      src={src}
      unoptimized
      width={200}
      height={250}
      alt={alt || "첨부 이미지"}
      className="h-[250px] w-[200px] max-w-full rounded-lg object-contain object-left"
    />
  );
}
export function Media({
  image,
  text,
  onChange,
  onBusy,
}: {
  image: string;
  text?: string;
  onChange: (value: string) => void;
  onBusy?: (busy: boolean) => void;
}) {
  const { brand, s } = useSpace();
  const [status, set] = useState("");
  const [card, show] = useState(false);
  const [active, setActive] = useState<AbortController>();
  const [preview, setPreview] = useState("");
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  useEffect(() => () => active?.abort(), [active]);
  async function upload(file?: File, color?: string) {
    if (active) return;
    const controller = new AbortController();
    setActive(controller);
    if (file) setPreview(URL.createObjectURL(file));
    onBusy?.(true);
    set("이미지 저장 중");
    try {
      const body = await jpeg(file, text, color);
      const res = await fetch("/media/" + brand.id, { method: "POST", body, signal: controller.signal });
      if (!res.ok) throw Error();
      const { url } = await res.json();
      if (controller.signal.aborted) return;
      onChange(url);
      set("");
      show(false);
    } catch {
      set("이미지를 저장하지 못했습니다. 12MB 이하의 JPG, PNG, WebP를 선택해 주세요.");
    } finally {
      setActive(undefined);
      setPreview("");
      onBusy?.(false);
    }
  }
  return (
    <div className="space-y-2">
      {image || active ? (
        <>
          <div className="relative h-[250px] w-[200px] max-w-full">
            {image ? <Picture src={image} /> : preview ? (
              <Image src={preview} alt="첨부 이미지" unoptimized width={200} height={250} className="h-full w-full rounded-lg object-contain object-left" />
            ) : <div className="h-full rounded-lg bg-hover" />}
            {active && <span role="status" className="absolute inset-x-0 bottom-0 rounded bg-page/90 p-2 text-center">{status}</span>}
          </div>
          <button type="button" className={quietButton} disabled={!!active} onClick={() => onChange("")}>
            이미지 삭제
          </button>
        </>
      ) : (
        <fieldset disabled={!!active} className={row}>
          <label className={quietButton + " cursor-pointer gap-2"}>
            <ImagePlus size={15} />
            이미지 업로드
            <input
              type="file"
              className="sr-only"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) upload(file);
                e.target.value = "";
              }}
            />
          </label>
          {text !== undefined && (
            <button
              type="button"
              className={quietButton + " gap-2 disabled:opacity-50"}
              disabled={!text.trim()}
              onClick={() => show(!card)}
            >
              <LayoutTemplate size={15} />
              카드 이미지 만들기
            </button>
          )}
          {card &&
            ["다크", "라이트", "컬러"].map((look, i) => (
              <button
                key={look}
                type="button"
                className={quietButton}
                onClick={() => upload(undefined, ["#15161a", "#fafafa", s.brandColor ?? "#5e6ad2"][i])}
              >
                {look}
              </button>
            ))}
        </fieldset>
      )}
      {status && !active && <p role="status">{status}</p>}
    </div>
  );
}
