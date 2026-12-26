"use client"; // để bộ hình chỉ nằm một lần trong mỗi trang (nếu không, dữ liệu trang tĩnh lặp lại nó 4 lần, web nặng gấp đôi)
/* Bộ hình minh họa sản phẩm, vẽ MỘT lần mỗi trang (khung 200×200, riêng "treo" 240×300); chỗ khác dùng lại bằng <use href="#art-…">.
   Màu lấy từ biến CSS đặt trên thẻ <svg class="art"> (xem Art trong Icons.tsx): --a màu chính · --b màu phụ (cổ áo, đế, sọc).
   Bóng đổ, nếp vải là lớp đen/trắng trong suốt nên đúng với mọi màu. Không in chữ, số lên hình (khách dễ tưởng áo thật có). */
import type { CSSProperties, ReactNode } from "react";
import type { ArtKind } from "@/lib/art";

const A: CSSProperties = { fill: "var(--a)" }, B: CSSProperties = { fill: "var(--b)" };
const LA: CSSProperties = { stroke: "var(--a)", fill: "none" }, LB: CSSProperties = { stroke: "var(--b)", fill: "none" };
const D = (o: number) => `rgba(12,12,16,${o})`, W = (o: number) => `rgba(255,255,255,${o})`;
/** Vệt sáng trên vải: --hi nhỏ hơn 1 khi màu áo tối (đặt trong Art) */
const HI: CSSProperties = { opacity: "var(--hi, 1)" };
const FLOOR = <ellipse cx="100" cy="184" rx="62" ry="5" fill="rgba(12,12,16,.16)" />;

/* ---------- Áo trải phẳng ---------- */
const TEE = "M76 28C66 33 53 36 44 42 33 52 23 68 15 86c8 8 18 13 30 16 4-7 8-12 12-16 3 28 1 58-2 86 30 6 60 6 90 0-3-28-5-58-2-86 4 4 8 9 12 16 12-3 22-8 30-16-8-18-18-34-29-44-9-6-22-9-32-14-5 10-13 15-24 15S81 38 76 28z";
const Tee = ({ stripe, crest }: { stripe?: boolean; crest?: boolean }) => (
  <>
    <path style={A} d={TEE} />
    {stripe && <path style={B} d="M49 39.5 44 42C33 52 23 68 15 86l7 5.6C31 72 41 55 57 45zM151 39.5l5 2.5c11 10 21 26 29 44l-7 5.6C169 72 159 55 143 45z" />}
    {stripe && <path style={B} d="M57 86c3 28 1 58-2 86l9 1.5C67 144 67 112 63 80zM143 86c-3 28-1 58 2 86l-9 1.5C133 144 133 112 137 80z" />}
    <path style={B} d="M15 86c8 8 18 13 30 16l4-7.5C38 91.5 28 86.5 19.5 78zM185 86c-8 8-18 13-30 16l-4-7.5c11-3 21-8 29.5-16.5z" />
    <path fill={D(.09)} d="M143 86c-3 28-1 58 2 86-9 2-17 3-26 4 8-28 12-62 9-98 6 4 11 6 15 8zM156 42c11 10 21 26 29 44-8 8-18 13-30 16-4-7-8-12-12-16 4-14 6-30 13-44z" />
    <path fill={D(.1)} d="M57 86c14 8 27 18 36 34-14-10-25-15-35.5-17zM143 86c-14 8-25 16-33 30 12-9 22-13 32-14zM70 174c8-20 12-34 13-54-9 18-14 34-19 53z" />
    <path style={HI} fill={W(.16)} d="M66 40c-5 32-4 74-3 118 7-34 10-78 15-114zM40 52C31 62 24 74 19.5 85c4 3 7 5 11 6.5C33 78 37 64 44 48z" />
    <path fill={D(.3)} d="M76 28c14-5 34-5 48 0-5 10-13 15-24 15S81 38 76 28z" />
    <path style={B} d="M76 28c5 10 13 15 24 15s19-5 24-15l6.5 2.5C124 45 114 51 100 51S76 45 69.5 30.5z" />
    <path fill={D(.12)} d="M100 43c11 0 19-5 24-15l6.5 2.5C124 45 114 51 100 51z" />
    {crest && <path style={B} stroke={D(.25)} strokeWidth="1.2" d="M117 68h15v9c0 6-3 9-7.5 11C120 86 117 83 117 77z" />}
  </>
);

/* ---------- Áo treo móc (đầu trang chủ): vai xuôi, tay rủ, thân gợn ---------- */
const HANG = "M97 52C84 60 65 68 52 80 40 94 31 122 24 150c10 8 24 13 39 14 2-12 4-24 7-35 3 42-1 104-7 150 12 5 22-2 34 1 14 4 30 4 45 0 14-4 24 3 36-1-6-46-10-108-7-150 3 11 5 23 7 35 15-1 29-6 39-14-7-28-16-56-28-70-13-12-32-20-45-28-3 13-11 20-23 20S100 65 97 52z";
const Treo = () => (
  <>
    <path fill="none" stroke="#d6d9de" strokeWidth="4.5" strokeLinecap="round" d="M120 46V31c0-9 11-8 11-18 0-11-19-12-19 1" />
    <path fill="none" stroke="#b98a55" strokeWidth="9" strokeLinecap="round" d="M82 64l38-21 38 21" />
    <path fill={D(.34)} d="M97 52c13-5 33-5 46 0 1 12-9 23-23 23S98 65 97 52z" />
    <path fill="none" stroke="#d3a269" strokeWidth="7" strokeLinecap="round" d="M101 53.5 120 43l19 10.5" />
    <path style={A} d={HANG} />
    <path style={B} d="M24 150c10 8 24 13 39 14l1.8-11C51 152 37 147 27 139zM216 150c-10 8-24 13-39 14l-1.8-11c14-1 28-6 38-14z" />
    <path style={B} d="M97 52C84 60 65 68 52 80 46 87 40.8 97.5 36.1 109.8l9.4 3.7C50 100 57 88 66 80L88 63zM143 52c13 8 32 16 45 28 6 7 11.2 17.5 15.9 29.8l-9.4 3.7C190 100 183 88 174 80l-22-17z" />
    <path fill={D(.13)} d="M170 129c-3 42 1 104 7 150-9 3-16 0-25-.500C160 220 160 160 154 104c6 11 11 18 16 25zM188 80c12 14 21 42 28 70-10 8-24 13-39 14-2-12-4-24-7-35 4-18 9-34 18-49z" />
    <path fill={D(.1)} d="M70 129c10 14 16 30 18 50-6-14-12-24-18.5-30zM84 279c8-50 9-96 1-150 12 50 14 100 12 151-5-1-9-1.3-13-1zM142 280c4-50 0-96-8-140 16 44 20 92 18 138.5-4-.5-7 .3-10 1.5zM170 129c-9 10-15 22-17 38 6-10 11-15 17-19z" />
    <path style={HI} fill={W(.17)} d="M76 96c-4 58-2 120-8 182 5 .8 9 .5 13-.5 4-62 4-124 4-176zM108 86c6 60 4 130 2 197 5 .8 9 1 14 1 0-66-3-132-8-196zM50 84C40 98 33 118 28 139c4 3 8 5 13 7 3-22 8-42 18-60z" />
    <path style={B} d="M97 52c3 13 11 20 23 20s20-7 23-20l8 4.5C147 73 136 81 120 81s-27-8-31-24.5z" />
    <path fill={D(.14)} d="M120 72c12 0 20-7 23-20l8 4.5C147 73 136 81 120 81z" />
  </>
);

/* ---------- Giày ---------- */
const UPPER = "M31 78c3-5 11-5 13 0 5 10 17 11 27 1 5-5 9-12 14-15 5-3 10-1 12 4 6 12 19 21 36 27 22 7 48 12 53 32 2 9-3 13-11 13H40c-9 0-13-6-12-14 2-18-2-34 3-48z";
const LACES = <path fill="none" stroke={W(.92)} strokeWidth="4" strokeLinecap="round" d="M91 86l14-8M101 95l13-9M113 102l11-10" />;
const Upper = ({ children }: { children?: ReactNode }) => (
  <>
    <path fill={D(.35)} d="M34 77c4 14 24 18 38 2 5-5 9-12 14-15l6-1C84 82 66 98 48 94c-9-2-14-9-14-17z" />
    <path style={A} d={UPPER} />
    {children}
    <path style={HI} fill={W(.16)} d="M33 86c5 11 20 15 34 6 10-6 17-16 24-24 7 14 21 23 38 29-24 6-52 2-68 6-12 3-22 6-30 4 1-8 2-14 2-21z" />
    <path fill={D(.12)} d="M28 126c0 8 3 14 12 14h135c8 0 13-4 11-13-1-4-3-8-6-11-40 14-108 18-152 10z" />
    {LACES}
  </>
);

const ART: Record<ArtKind, ReactNode> = {
  jersey: <Tee stripe crest />,
  tee: <Tee />,
  kids: <g transform="translate(24 46) scale(.76)"><Tee stripe /></g>,
  bib: (
    <>
      <path style={A} d="M66 26c4 30 14 44 34 44s30-14 34-44l20 4c-1 28 3 46 12 58-4 28-4 56-2 84-42 6-86 6-128 0 2-28 2-56-2-84 9-12 13-30 12-58z" />
      <path fill={D(.1)} d="M154 30c-1 28 3 46 12 58-4 28-4 56-2 84-12 2-24 3-36 4 10-46 14-94 8-126l-2-24z" />
      <path fill={W(.2)} d="M52 36c1 26-3 44-10 54 4 26 4 52 2 78 8-40 14-90 18-134z" />
      <path fill="none" style={LB} strokeWidth="7" d="M66 26c4 30 14 44 34 44s30-14 34-44M34 90c4 28 4 54 2 82M166 90c-4 28-4 54-2 82" />
    </>
  ),
  brief: (
    <>
      <path style={A} d="M34 62h132c2 26 2 50 6 76-18 6-38 8-56 6-4-14-8-24-16-28-8 4-12 14-16 28-18 2-38 0-56-6 4-26 4-50 6-76z" />
      <path fill={D(.1)} d="M166 62c2 26 2 50 6 76-10 3-20 5-31 6 8-26 11-54 9-82zM100 78c10 10 12 24 0 38-6-12-6-26 0-38z" />
      <path style={B} d="M33 50h134v18H33z" /><path fill={W(.2)} d="M46 74c-2 22-2 40-6 62 4 2 9 3 14 3 4-22 5-44 5-65z" />
    </>
  ),
  shorts: (
    <>
      <path style={A} d="M40 46h120c6 32 12 66 16 100-20 7-42 9-64 7-3-18-7-34-12-48-5 14-9 30-12 48-22 2-44 0-64-7 4-34 10-68 16-100z" />
      <path fill={D(.11)} d="M160 46c6 32 12 66 16 100-12 4-24 6-37 7 8-34 11-72 7-107zM100 64c9 12 11 26 0 41-7-13-7-28 0-41z" />
      <path style={B} d="M38 40h124l2 17H36zM24 141c20 7 42 9 64 7l-1 6c-22 2-44 0-64-7zM176 141c-20 7-42 9-64 7l1 6c22 2 44 0 64-7z" />
      <path fill={W(.2)} d="M50 62c-4 28-10 54-13 80l14 4c2-28 6-56 9-84z" /><path fill="none" stroke={W(.75)} strokeWidth="3" strokeLinecap="round" d="M94 56c-2 9-4 15-7 20M106 56c2 9 4 15 7 20" />
    </>
  ),
  pants: (
    <>
      <path style={A} d="M56 26h88c4 46 8 100 10 150-13 4-26 5-38 4-2-42-8-82-16-112-8 30-14 70-16 112-12 1-25 0-38-4 2-50 6-104 10-150z" />
      <path fill={D(.11)} d="M144 26c4 46 8 100 10 150-8 2-15 4-22 4 6-52 7-106 0-154zM100 40c7 9 8 18 0 28-6-9-6-19 0-28z" />
      <path style={B} d="M54 20h92l1 14H53zM46 168c12 4 25 5 38 4v8c-13 1-26 0-38-4zM154 168c-12 4-25 5-38 4v8c13 1 26 0 38-4z" />
      <path fill={W(.2)} d="M64 42c-4 42-8 82-10 124l10 2c2-42 6-84 10-126z" /><path fill="none" stroke={W(.75)} strokeWidth="3" strokeLinecap="round" d="M95 34c-2 8-4 13-6 18M105 34c2 8 4 13 6 18" />
    </>
  ),
  brace: (
    <>
      {FLOOR}
      <path style={A} d="M58 30c26 8 58 8 84 0-2 22-10 40-10 62 0 28 12 52 14 80-28 10-64 10-92 0 2-28 14-52 14-80 0-22-8-40-10-62z" />
      <path fill={D(.13)} d="M142 30c-2 22-10 40-10 62 0 28 12 52 14 80-12 4-24 7-37 7 10-44 11-104 5-143 10-1 19-3 28-6z" />
      <path style={B} d="M58 30c26 8 58 8 84 0l-2 15c-26 7-54 7-80 0zM56 157c28 9 60 9 88 0l2 15c-28 10-64 10-92 0z" />
      <ellipse cx="98" cy="100" rx="20" ry="26" fill="none" style={LB} strokeWidth="5" /><path fill="none" stroke={W(.28)} strokeWidth="3" d="M70 62c18 5 42 5 60 0M72 74c16 4 40 4 56 0M68 130c20 5 44 5 64 0M64 142c22 5 50 5 72 0" />
    </>
  ),
  box: (
    <>
      {FLOOR}
      <path style={A} d="M34 78l66 24v82l-66-26z" /><path style={B} d="M166 78l-66 24v82l66-26z" /><path style={A} d="M34 78l66-26 66 26-66 24z" /><path fill={W(.3)} d="M34 78l66-26 66 26-66 24z" />
      <path fill={W(.45)} d="M60 68l66 25v20l-10 4V97L50 72z" />
    </>
  ),
  boot: (
    <>
      {FLOOR}
      <g transform="translate(-6 24)">
        <path style={B} d="M38 142h15l-3 14h-9zM62 142h15l-3 14h-9zM112 142h15l-3 14h-9zM136 142h15l-3 14h-9zM160 140h14l-3 14h-8z" />
        <Upper><path style={B} d="M62 134c26-4 50-18 62-41l12 4c-11 26-32 38-54 41z" /></Upper>
        <path style={B} d="M28 129c46 9 116 8 158-3 2 10-3 18-13 18H41c-9 0-14-6-13-15z" />
        <path fill={W(.18)} d="M28 129c46 9 116 8 158-3l.3 4c-44 11-112 12-158 4z" />
      </g>
    </>
  ),
  sneaker: (
    <>
      {FLOOR}
      <g transform="translate(-6 28)">
        <Upper><path style={B} d="M60 126c22-2 44-12 58-34l8 3c-12 24-34 36-58 38zM30 84c4 12 6 28 2 44l-5-2c2-16 0-30 3-42z" /></Upper>
        <path fill="#f6f5f2" d="M26 126c48 7 118 6 160-4 6 2 7 22-8 26-46 5-94 5-142 0-12-2-14-14-10-22z" />
        <path style={B} d="M27 138c50 7 110 7 160-2-1 6-4 11-9 12-46 5-94 5-142 0-6-1-9-5-9-10z" />
        <path fill={D(.08)} d="M26 126c48 7 118 6 160-4l1 5c-44 9-112 11-162 4z" />
      </g>
    </>
  ),
  sock: (
    <>
      <g transform="translate(26 6)" opacity=".9"><path style={A} d="M74 20h42v92c0 10 5 15 12 20l22 16c12 9 11 24-2 28-9 3-17 0-25-6l-38-29c-8-6-11-12-11-22z" /><path fill={D(.22)} d="M74 20h42v92c0 10 5 15 12 20l22 16c12 9 11 24-2 28-9 3-17 0-25-6l-38-29c-8-6-11-12-11-22z" /></g>
      <path style={A} d="M52 20h46v94c0 10 5 15 12 20l24 17c12 9 11 25-2 29-10 3-18 0-26-6l-42-31c-9-7-12-13-12-24z" />
      <path fill={D(.09)} d="M84 20h14v94c0 10 5 15 12 20l24 17c12 9 11 25-2 29-3 1-6 1.3-9 1 8-10 4-18-6-26l-18-13c-10-8-15-15-15-26z" />
      <path fill={W(.2)} d="M58 48h8v66c0 10 3 16 9 21-12-6-17-12-17-24z" />
      <path style={B} d="M52 20h46v12H52zM52 38h46v6H52zM108 176c-2-14 6-26 24-26l2 1c12 9 11 25-2 29-9 3-17 0-24-4z" />
    </>
  ),
  trophy: (
    <>
      {FLOOR}
      <path fill="none" style={LA} strokeWidth="9" d="M62 44c-28-2-28 40 8 42M138 44c28-2 28 40-8 42" />
      <path style={A} d="M58 26h84c2 44-6 74-34 82v20h-16v-20C64 100 56 70 58 26z" />
      <path fill={D(.14)} d="M116 26h26c2 44-6 74-34 82v20h-7v-18c18-14 20-46 15-84z" />
      <path fill={W(.4)} d="M68 34h10c0 26 4 44 14 58-16-8-24-28-24-58z" />
      <path style={A} d="M78 128h44l6 16H72z" /><path style={B} d="M62 144h76v36H62z" /><path fill={W(.16)} d="M62 144h76v6H62z" /><path style={A} d="M82 156h36v13H82z" />
    </>
  ),
  medal: (
    <>
      <path style={B} d="M54 14h34l24 74-20 12zM146 14h-34L88 88l20 12z" /><path fill={W(.28)} d="M66 14h10l28 78-5 4zM134 14h-10L96 92l5 4z" />
      <circle cx="100" cy="132" r="46" style={A} /><circle cx="100" cy="132" r="46" fill={D(.12)} /><circle cx="100" cy="132" r="37" style={A} />
      <path fill={W(.4)} d="M72 128a28 28 0 0 1 30-25c-14 4-24 12-26 26z" />
      <path fill={D(.3)} d="M100 108l7.3 15.6 17 2-12.6 11.7 3.3 16.8L100 146l-15 8.1 3.3-16.8L75.7 125.6l17-2z" />
    </>
  ),
  pennant: (
    <>
      <path stroke="#c9a35c" strokeWidth="6" strokeLinecap="round" d="M38 34h124" /><path fill="none" stroke="#c9a35c" strokeWidth="3" d="M52 34 100 10l48 24" />
      <path style={A} d="M48 36h104v74L100 182 48 110z" /><path fill={D(.12)} d="M126 36h26v74l-52 72z" /><path style={B} d="M48 36h104v14H48zM48 110l52 72 52-72v-14l-52 72-52-72z" />
      <circle cx="100" cy="88" r="24" fill="#fff" /><path fill="#26272b" d="M100 77l10 7.5-4 12H94l-4-12zM99 64h2v13h-2zM110 84l12-5M94 96l-7 11M106 96l7 11" stroke="#26272b" strokeWidth="2" />
    </>
  ),
  ball: (
    <>
      {FLOOR}
      <circle cx="100" cy="112" r="68" style={A} />
      <path style={B} d="M100 84l25 18-9.5 30h-31L75 102zM100 44c12 0 23 3 33 8l-11 17-22-7-22 7-11-17c10-5 21-8 33-8zM166 96c4 14 2 31-4 45l-19-3-5-21 15-16zM34 96l13 5 15 16-5 21-19 3c-6-14-8-31-4-45zM74 158l18 5 8 17c-14 0-29-5-40-14zM126 158l-18 5-8 17c14 0 29-5 40-14z" />
      <path fill="none" stroke={D(.45)} strokeWidth="2.5" d="M100 84V62M125 102l28-1M115.5 132l10.5 26M84.5 132 74 158M75 102l-28-1M122 69l31 32M78 69l-31 32M57 138l17 20M143 138l-17 20M92 163h16" />
      <path fill={D(.13)} d="M140 57a68 68 0 0 1-72 115c40 4 84-28 80-78-1-14-4-26-8-37z" /><path fill={W(.35)} d="M54 88c6-14 16-24 30-29-16 14-24 26-26 44z" />
    </>
  ),
  glove: (
    <>
      <path style={A} d="M58 104V54c0-13 17-13 17 0V38c0-14 19-14 19 0v-6c0-14 20-14 20 0v10c0-13 18-13 18 0v44l10-17c7-11 23-3 17 10l-21 46c-3 8-4 14-4 22H62c0-16-4-28-4-43z" />
      <path fill={D(.11)} d="M132 86l12-17c7-11 23-3 17 10l-21 46c-3 8-4 14-4 22h-26c10-20 17-38 22-61z" />
      <path style={B} d="M62 56c0-6 9-6 9 0v34h-9zM79 40c0-7 11-7 11 0v48H79zM98 34c0-7 12-7 12 0v54H98zM118 44c0-6 10-6 10 0v44h-10zM66 100h60c0 16-6 30-14 38H78c-8-10-12-22-12-38z" />
      <path style={B} d="M58 150h82v30H58z" /><path fill={W(.2)} d="M58 150h82v7H58z" /><path style={A} d="M112 158h34v14h-34z" />
    </>
  ),
  sleeve: (
    <>
      <path style={A} d="M52 24h40c6 40 6 82-2 122l-8 32H54l-2-30C44 106 46 64 52 24zM108 24h40c6 40 8 82 0 124l-2 30h-28l-8-32c-8-40-8-82-2-122z" />
      <path fill={D(.11)} d="M78 24h14c6 40 6 82-2 122l-8 32H68c14-50 16-106 10-154zM134 24h14c6 40 8 82 0 124l-2 30h-14c12-50 10-106 2-154z" /><path style={B} d="M51 24h42v9H50zM107 24h42l1 9h-43zM53 168h32l-3 10H54zM115 168h32l-1 10h-28z" />
    </>
  ),
  wristband: (
    <>
      {FLOOR}
      <path fill={D(.4)} d="M44 78c0-16 112-16 112 0s-112 16-112 0z" /><path style={A} d="M36 78c0 20 128 20 128 0v66c0 24-128 24-128 0z" />
      <path fill={D(.12)} d="M130 91c20-3 34-7 34-13v66c0 9-18 15-40 17 6-24 8-46 6-70z" /><path style={B} d="M36 100c0 20 128 20 128 0v18c0 20-128 20-128 0z" />
      <path style={A} d="M36 78c0-26 128-26 128 0 0 20-128 20-128 0zm12 0c0 12 104 12 104 0s-104-12-104 0z" /><path fill={W(.2)} d="M46 92c4 2 9 4 15 5v60c-6-1-11-3-15-5z" />
    </>
  ),
  armband: (
    <>
      {FLOOR}
      <path fill={D(.4)} d="M40 72c0-18 120-18 120 0s-120 18-120 0z" /><path style={B} d="M30 72c0 24 140 24 140 0v72c0 28-140 28-140 0z" />
      <path fill={D(.12)} d="M134 87c22-3 36-8 36-15v72c0 10-20 17-44 19 8-26 10-52 8-76z" /><path style={A} d="M30 80c0 24 140 24 140 0v8c0 24-140 24-140 0zM30 132c0 28 140 28 140 0v8c0 28-140 28-140 0z" />
      <path style={B} d="M30 72c0-28 140-28 140 0 0 24-140 24-140 0zm12 0c0 14 116 14 116 0s-116-14-116 0z" />
      <path fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" d="M113 113a18 18 0 1 0 0 23" />
    </>
  ),
  spray: (
    <>
      {FLOOR}
      <path fill="#e8eaed" d="M84 18h32v22H84z" /><path fill={D(.18)} d="M104 18h12v22h-12zM84 26h-8v7h8z" /><path fill="#c6cad0" d="M76 40h48c8 6 12 12 12 22H64c0-10 4-16 12-22z" />
      <path style={A} d="M62 62h76v116c0 5-76 5-76 0z" /><path style={B} d="M62 96h76v50H62z" /><path fill={W(.9)} d="M100 102c10 12 15 18 15 25a15 15 0 0 1-30 0c0-7 5-13 15-25z" />
      <path fill={D(.13)} d="M118 62h20v116c0 3-10 4-24 4 6-40 8-80 4-120z" /><path fill={W(.3)} d="M70 62h9v118l-9-1.5z" />
    </>
  ),
  cards: (
    <>
      <g transform="rotate(-13 90 110)"><rect x="42" y="34" width="78" height="118" rx="7" fill="#f2c230" /><path fill={W(.3)} d="M50 42h10v102H50z" /></g>
      <g transform="rotate(11 110 110)"><rect x="82" y="50" width="78" height="118" rx="7" fill="#d0202e" /><path fill={D(.12)} d="M138 50h15a7 7 0 0 1 7 7v104a7 7 0 0 1-7 7h-30z" /><path fill={W(.22)} d="M90 58h10v102H90z" /></g>
    </>
  ),
  bands: (
    <>
      {["#f2c230", "#d0202e", "#2370d8", "#2e9d4b", "#26272b"].map((c, i) => (
        <g key={c} transform={`translate(0 ${i * 24})`}><path fill="none" stroke={c} strokeWidth={9 + i * 1.5} strokeLinecap="round" d="M42 52c10-22 106-22 116 0s-106 22-116 0z" /><path fill="none" stroke={W(.35)} strokeWidth="2.5" strokeLinecap="round" d="M56 42c22-10 66-10 88 0" /></g>
      ))}
    </>
  ),
  laces: (
    <>
      <path fill="none" style={LA} strokeWidth="9" strokeLinecap="round" d="M62 30c-30 24 76 34 66 62s-92 2-86 32 80 6 100 40M138 30c30 24-76 34-66 62s92 2 86 32-80 6-100 40" />
      <path fill="none" stroke={D(.2)} strokeWidth="9" strokeDasharray="2.5 7" d="M62 30c-30 24 76 34 66 62s-92 2-86 32 80 6 100 40" /><path fill="none" style={LB} strokeWidth="11" strokeLinecap="round" d="M58 34l6-6M142 34l-6-6M138 158l8 10M62 158l-8 10" />
    </>
  ),
  sack: (
    <>
      <path fill="none" style={LB} strokeWidth="5" d="M60 44c-22 40-24 84-14 128M140 44c22 40 24 84 14 128" /><path style={A} d="M56 40c14 6 74 6 88 0 6 44 12 92 12 128 0 10-112 10-112 0 0-36 6-84 12-128z" />
      <path fill={D(.12)} d="M126 43c8-1 14-2 18-3 6 44 12 92 12 128 0 5-24 8-52 8 26-36 30-88 22-133z" /><path fill={D(.16)} d="M56 40c14 6 74 6 88 0l1.5 12c-20 6-71 6-91 0z" /><path fill={W(.2)} d="M62 58c-4 36-8 70-8 108l12 4c0-40 2-76 6-110z" />
      <path style={B} d="M72 96h56v34H72z" opacity=".9" />
    </>
  ),
  bag: (
    <>
      {FLOOR}
      <path fill="none" style={LB} strokeWidth="9" strokeLinecap="round" d="M68 84c0-52 64-52 64 0" /><path style={A} d="M26 92c0-12 8-18 20-18h108c12 0 20 6 20 18l6 66c1 12-6 20-18 20H38c-12 0-19-8-18-20z" />
      <path fill={D(.13)} d="M140 74h14c12 0 20 6 20 18l6 66c1 12-6 20-18 20h-34c14-34 18-70 12-104z" /><path style={B} d="M24 112h152l1.5 14H22.5z" /><path fill={W(.22)} d="M38 84h124v5H38z" /><path fill="#d6d9de" d="M92 106h16v26H92z" />
    </>
  ),
  insole: (
    <>
      {[[0, 1], [200, -1]].map(([x, s]) => <g key={s} transform={`translate(${x} 0) scale(${s} 1)`}><path style={A} d="M44 40c14-22 40-20 46 6 4 20-8 36-8 58 0 20 8 34 4 54-4 22-36 22-42 0-6-24 6-40 2-62-3-18-12-38-2-56z" /><path style={B} d="M52 138c8-6 22-6 30 0 2 8 1 14-1 20-4 14-26 14-30 0-2-8-1-14 1-20z" /><path fill={W(.25)} d="M52 48c6-10 16-12 22-4-10 6-16 18-14 34-8-10-12-20-8-30z" /></g>)}
    </>
  ),
  tape: (
    <>
      {FLOOR}
      <path style={A} d="M34 100a66 66 0 0 0 132 0v22a66 60 0 0 1-132 0z" /><path fill={D(.16)} d="M34 100a66 66 0 0 0 132 0v22a66 60 0 0 1-132 0z" /><circle cx="100" cy="92" r="66" style={A} /><circle cx="100" cy="92" r="66" fill="none" stroke={D(.12)} strokeWidth="3" />
      <circle cx="100" cy="92" r="52" fill="none" stroke={D(.08)} strokeWidth="3" /><circle cx="100" cy="92" r="36" fill="#b98a55" /><circle cx="100" cy="92" r="29" fill={D(.5)} /><path fill={W(.35)} d="M50 78c6-18 18-30 36-35-14 12-24 24-26 42z" />
    </>
  ),
  shuttle: (
    <>
      <path style={A} d="M80 124 48 34c14-10 28-10 34-2 8-10 28-10 36 0 6-8 20-8 34 2l-32 90z" /><path fill={D(.1)} d="M118 32c6-8 20-8 34 2l-32 90h-16z" />
      <path fill="none" stroke={D(.28)} strokeWidth="2.5" d="M88 124 66 30M96 124 82 32M104 124l14-92M112 124l22-94M60 66c26 8 54 8 80 0M69 92c20 6 42 6 62 0" />
      <path style={B} d="M78 122h44v14H78z" /><path fill="#f3ead9" d="M78 136h44c2 44-46 44-44 0z" /><path fill={D(.1)} d="M106 136h16c1 24-13 35-26 33 10-6 14-18 10-33z" />
    </>
  ),
  treo: <Treo />,
};

export default function ArtSprite() {
  return (
    <svg width="0" height="0" style={{ position: "absolute", overflow: "hidden" }} aria-hidden="true" focusable="false">
      <defs>
        {Object.entries(ART).map(([k, body]) => <symbol key={k} id={`art-${k}`} viewBox={k === "treo" ? "0 0 240 300" : "0 0 200 200"}>{body}</symbol>)}
      </defs>
    </svg>
  );
}
