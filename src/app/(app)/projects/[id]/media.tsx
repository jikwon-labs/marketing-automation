"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import { ImagePlus, LayoutTemplate } from "lucide-react";
import { quietButton } from "@/app/styles";
import { maxImages, maxVideoBytes } from "@/lib/post-check";
import type { Content } from "@/lib/studio";
import { useSpace, row, field, muted } from "./shared";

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
  batch,
}: {
  batch?: { remaining: number; preview: (urls: string[]) => void; append: (images: string[]) => void };
  image: string;
  text?: string;
  onChange?: (value: string) => void;
  onBusy?: (busy: boolean) => void;
}) {
  const { brand, s } = useSpace();
  const [status, set] = useState("");
  const [card, show] = useState(false);
  const [headline, setHeadline] = useState("");
  const [active, setActive] = useState<AbortController>();
  const [preview, setPreview] = useState("");
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  useEffect(() => () => active?.abort(), [active]);
  async function upload(files: File[], color?: string) {
    if (batch && files.length > batch.remaining) {
      set("이미지는 20장까지 올릴 수 있습니다.");
      return;
    }
    if (active) return;
    const controller = new AbortController();
    setActive(controller);
    const pending = files.length ? files.map((file) => URL.createObjectURL(file)) : [""];
    if (batch) batch.preview(pending);
    else setPreview(pending[0]);
    onBusy?.(true);
    set("이미지 저장 중");
    try {
      const urls: string[] = [];
      for (const file of files.length ? files : [undefined]) {
        const body = await jpeg(file, headline, color);
        const res = await fetch("/media/" + brand.id, { method: "POST", body, signal: controller.signal });
        if (!res.ok) throw Error();
        const { url } = await res.json();
        if (controller.signal.aborted) return;
        urls.push(url);
      }
      if (batch) batch.append(urls);
      else onChange?.(urls[0]);
      set("");
      show(false);
    } catch {
      set("이미지를 저장하지 못했습니다. 12MB 이하의 JPG, PNG, WebP를 선택해 주세요.");
    } finally {
      setActive(undefined);
      if (batch) {
        batch.preview([]);
        for (const url of pending) if (url) URL.revokeObjectURL(url);
      } else setPreview("");
      onBusy?.(false);
    }
  }
  return (
    <div className="space-y-2">
      {image || (active && !batch) ? (
        <>
          <div className="relative h-[250px] w-[200px] max-w-full">
            {image ? <Picture src={image} /> : preview ? (
              <Image src={preview} alt="첨부 이미지" unoptimized width={200} height={250} className="h-full w-full rounded-lg object-contain object-left" />
            ) : <div className="h-full rounded-lg bg-hover" />}
            {active && <span role="status" className="absolute inset-x-0 bottom-0 rounded bg-page/90 p-2 text-center">{status}</span>}
          </div>
          <button type="button" className={quietButton} disabled={!!active} onClick={() => onChange?.("")}>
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
              multiple={!!batch}
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                if (files.length) upload(files);
                e.target.value = "";
              }}
            />
          </label>
          {text !== undefined && (
            <button
              type="button"
              className={quietButton + " gap-2 disabled:opacity-50"}
              aria-expanded={card}
              onClick={() => {
                if (!card) setHeadline(text.trim().split("\n")[0].slice(0, 72));
                show(!card);
              }}
            >
              <LayoutTemplate size={15} />
              카드 이미지 만들기
            </button>
          )}
          {card && !active && (
            <div className="w-full space-y-2">
              <label className="block text-sm">
                카드 문구
                <input className={field + " mt-1"} value={headline} maxLength={72}
                  onChange={(e) => setHeadline(e.target.value)} placeholder="카드에 넣을 문구를 적어 주세요" />
              </label>
              <p className={muted}>본문은 그대로 둡니다. 배경을 고르면 카드 한 장이 추가됩니다.</p>
              <div className={row}>
                {["다크", "라이트", "컬러"].map((look, i) => (
                  <button
                    key={look}
                    disabled={!headline.trim()}
                    type="button"
                    className={quietButton}
                    onClick={() => upload([], ["#15161a", "#fafafa", s.brandColor ?? "#5e6ad2"][i])}
                  >
                    {look}
                  </button>
                ))}
              </div>
            </div>
          )}
        </fieldset>
      )}
      {status && !active && <p role="status">{status}</p>}
    </div>
  );
}

function attachments(c: Content) {
  return c.images?.length ? c.images : c.image ? [{ image: c.image, alt: c.alt }] : [];
}

export function MediaPreview({ content }: { content: Content }) {
  if (content.video)
    return <video className="max-h-96 w-full rounded-lg bg-black" src={"/video/" + content.video} controls playsInline preload="metadata" />;
  return (
    <div className="flex gap-2 overflow-x-auto">
      {attachments(content).map(({ image, alt }, index) => (
        <div key={index} className="shrink-0">
          <Picture src={image} alt={alt} />
        </div>
      ))}
    </div>
  );
}

export function PostMedia({ content, update, uploading, onBusy }: {
  content: Content;
  update: (patch: Partial<Content>) => void;
  uploading: boolean;
  onBusy: (value: boolean) => void;
}) {
  const images = attachments(content);
  const [pending, preview] = useState<string[]>([]);
  const displayed = [...images, ...pending.map((image) => ({ image, alt: "" }))];
  const { brand, version, videoReady } = useSpace();
  const [message, say] = useState("");
  const [active, setActive] = useState<AbortController>();
  useEffect(() => () => active?.abort(), [active]);
  function change(next: typeof images) {
    update({
      image: next[0]?.image ?? "", alt: next[0]?.alt ?? "",
      images: next.length > 1 ? next : undefined,
      ...(!next.length && { ai: false }),
    });
  }
  function move(index: number, step: number) {
    const next = [...images];
    const [item] = next.splice(index, 1);
    next.splice(index + step, 0, item);
    change(next);
  }
  async function upload(file: File) {
    if (file.type !== "video/mp4" || file.size > maxVideoBytes || !file.size) {
      say("50MB 이하의 MP4 파일을 선택해 주세요.");
      return;
    }
    const controller = new AbortController();
    setActive(controller);
    onBusy(true);
    say("동영상을 저장하고 있습니다.");
    const submit = (body: object) => fetch("/video/" + brand.id, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ version, ...body }), signal: controller.signal,
    });
    try {
      const start = await submit({ step: "start", bytes: file.size });
      if (start.status === 503) return say("동영상을 올리려면 서버의 저장소 키와 비공개 버킷을 설정해 주세요.");
      if (!start.ok) return say("프로젝트 권한과 변경 내용을 확인하고 다시 시도해 주세요.");
      const { video, url, key } = await start.json();
      const put = await fetch(url, {
        method: "PUT", body: file, headers: { apikey: key, "Content-Type": "video/mp4" },
        credentials: "omit", redirect: "error", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(180000)]),
      });
      if (!put.ok) throw Error();
      say("동영상 형식과 길이를 확인하고 있습니다.");
      const finish = await submit({ step: "finish", video });
      if (finish.status === 422)
        return say("3~300초, 가로 1920px 이하, 23~60fps의 H.264 또는 HEVC MP4를 사용하세요. 편집 목록 없이 웹 스트리밍용으로 내보내 주세요.");
      if (!finish.ok) throw Error();
      if (controller.signal.aborted) return;
      update({ video, image: "", alt: "", images: undefined, ai: false });
      say("");
    } catch {
      say("동영상을 저장하지 못했습니다. 네트워크와 저장소 설정을 확인해 주세요.");
    } finally {
      setActive(undefined);
      onBusy(false);
    }
  }
  if (content.video)
    return (
      <div className="space-y-2">
        <MediaPreview content={content} />
        <button className={quietButton} type="button" onClick={() => update({ video: undefined })}>동영상 삭제</button>
      </div>
    );
  return (
    <fieldset disabled={uploading} className="min-w-0 space-y-3">
      {displayed.map(({ image, alt }, i) => (
        <div key={image || "card"} className="space-y-2">
          <div className="relative h-[250px] w-[200px] max-w-full">
            {image ? <Picture src={image} alt={alt} /> : <div className="h-full rounded-lg bg-hover" />}
            {i >= images.length && <span role="status" className="absolute inset-x-0 bottom-0 rounded bg-page/90 p-2 text-center">이미지 저장 중</span>}
          </div>
          <input
            className={field} maxLength={500} placeholder="대체 텍스트" value={alt}
            aria-label={displayed.length === 1 ? "대체 텍스트" : (i + 1) + "번째 이미지 대체 텍스트"}
            onChange={(e) => change(images.map((item, j) => j === i ? { image, alt: e.target.value } : item))}
          />
          <div className={row}>
            {displayed.length > 1 && (
              <>
                <span className={muted}>{i + 1} / {displayed.length}</span>
                <button className={quietButton} type="button" disabled={!i} onClick={() => move(i, -1)}>앞으로</button>
                <button className={quietButton} type="button" disabled={i === images.length - 1} onClick={() => move(i, 1)}>뒤로</button>
              </>
            )}
            <button className={quietButton} type="button" onClick={() => change(images.filter((_, j) => i !== j))}>이미지 삭제</button>
          </div>
        </div>
      ))}
      {images.length < maxImages && (
        <Media image="" text={content.text} onBusy={onBusy}
          batch={{ preview, remaining: maxImages - images.length, append: (urls) => change([...images, ...urls.map(image => ({ image, alt: "" }))]) }}
        />
      )}
      {!displayed.length && !videoReady && <p className={muted}>동영상과 릴스를 올리려면 서버에 비공개 저장소 키를 설정해 주세요.</p>}
      {!displayed.length && videoReady && (
        <label className={quietButton + " cursor-pointer"}>
          {content.channel === "인스타그램" ? "릴스 업로드" : "동영상 업로드"}
          <input type="file" className="sr-only" accept="video/mp4" onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void upload(file);
            e.target.value = "";
          }} />
        </label>
      )}
      <p className={muted}>이미지 최대 20장{!images.length && " 또는 MP4 한 개(3~300초, 50MB 이하)"}</p>
      {message && <p role="status">{message}</p>}
    </fieldset>
  );
}
