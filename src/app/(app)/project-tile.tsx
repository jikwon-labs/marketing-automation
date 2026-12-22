import Image from "next/image";

const TINTS = [
  "bg-[#2b3163] text-[#c3c9ff]",
  "bg-[#0d4149] text-[#8ee9f3]",
  "bg-[#1c4433] text-[#a0e8c2]",
  "bg-[#50351c] text-[#ffcfa1]",
  "bg-[#522626] text-[#ffb8b8]",
  "bg-[#4a3e17] text-[#f9e3a0]",
];

/** 프로젝트를 눈으로 구별하는 표시. 색은 id 로 정해져 바뀌지 않는다. */
export function ProjectTile({ id, name, image, large }: { id: string; name: string; image?: string; large?: boolean }) {
  if (image) {
    return <Image unoptimized src={image} alt="" width={40} height={40} className={`shrink-0 object-cover ${large ? "size-10 rounded-lg" : "size-5 rounded-md"}`} />;
  }
  const tint = TINTS[parseInt(id.slice(0, 6), 16) % TINTS.length];
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center font-semibold ${large ? "size-10 rounded-lg text-base" : "size-5 rounded-md text-[0.6875rem]"} ${tint}`}
    >
      {[...name][0]}
    </span>
  );
}
