import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export type GuideCopy = {
  dir: "rtl" | "ltr";
  notifications: string;
  buy: string;
  sell: string;
  code: string;
  entry: string;
  submit: string;
  cancel: string;
  implement: string;
  implemented: string;
  opened: string;
  balance: string;
  minimum: string;
  activity: string;
  signals: string;
  other: string;
  all: string;
  pending: string;
  working: string;
  done: string;
  brand: string;
  expiresOn: string;
  balanceValue: string;
  minimumValue: string;
};

const DURATION = 36;
const CODE = "K7M-2QX-9PL";
const PURPLE = "#7c5cff";
const W = 390;
const H = 844;
const MARKS = [0, 4.2, 11.2, 20.6, 25.4, 30.6];

export function guideStep(time: number) {
  const t = ((time % DURATION) + DURATION) % DURATION;
  let step = 0;
  for (let index = 0; index < MARKS.length; index += 1) if (t >= MARKS[index]) step = index;
  return step;
}

export type SignalSimulation = {
  replay: () => void;
  setPaused: (paused: boolean) => void;
  destroy: () => void;
};

export function mountSignalSimulation(
  canvas: HTMLCanvasElement,
  getCopy: () => GuideCopy,
  onStep: (step: number) => void,
): SignalSimulation {
  const screen = document.createElement("canvas");
  screen.width = W * 2;
  screen.height = H * 2;
  const ctx = screen.getContext("2d");
  if (!ctx) throw new Error("canvas");

  const view = canvas.getContext("2d");
  if (!view) throw new Error("canvas");
  const glCanvas = document.createElement("canvas");
  let webgl = createPhone(glCanvas, screen);

  let elapsed = 0;
  let last = performance.now();
  let paused = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let lastStep = -1;
  let frame = 0;
  let stopped = false;

  const fit = () => {
    const width = canvas.clientWidth || 360;
    const height = Math.max(420, Math.round(width * 1.42));
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    view.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (webgl) webgl.fit(width, height);
  };

  const resize = new ResizeObserver(fit);
  resize.observe(canvas);
  fit();

  const tick = (now: number) => {
    if (stopped) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!paused) elapsed = (elapsed + dt) % DURATION;
    const copy = getCopy();
    paint(ctx, elapsed, copy);
    const width = canvas.clientWidth || 360;
    const height = Math.max(420, Math.round(width * 1.42));
    view.clearRect(0, 0, width, height);
    view.fillStyle = readBackground();
    view.fillRect(0, 0, width, height);
    if (webgl) {
      try { webgl.draw(view, width, height, elapsed); }
      catch { webgl.destroy(); webgl = null; drawFlatPhone(view, screen, width, height); }
    } else drawFlatPhone(view, screen, width, height);
    const step = guideStep(elapsed);
    if (step !== lastStep) {
      lastStep = step;
      onStep(step);
    }
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);

  return {
    replay: () => { elapsed = 0; lastStep = -1; paused = false; },
    setPaused: (value) => { paused = value; },
    destroy: () => {
      stopped = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      webgl?.destroy();
    },
  };
}

function createPhone(glCanvas: HTMLCanvasElement, screen: HTMLCanvasElement) {
  try {
    const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
    camera.position.set(0, 0.02, 3.5);
    scene.add(new THREE.AmbientLight("#ffffff", 0.75));
    const key = new THREE.DirectionalLight("#ffffff", 1.25);
    key.position.set(-1.2, 2, 2.2);
    scene.add(key);
    const phone = new THREE.Group();
    const body = new THREE.Mesh(
      new RoundedBoxGeometry(0.86, 1.78, 0.08, 4, 0.1),
      new THREE.MeshStandardMaterial({ color: "#1c1c1e", roughness: 0.35, metalness: 0.5 }),
    );
    phone.add(body);
    const texture = new THREE.CanvasTexture(screen);
    texture.colorSpace = THREE.SRGBColorSpace;
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 1.66), new THREE.MeshBasicMaterial({ map: texture }));
    glass.position.z = 0.042;
    phone.add(glass);
    scene.add(phone);
    return {
      fit(width: number, height: number) {
        renderer.setSize(width, height, false);
        camera.aspect = width / Math.max(height, 1);
        camera.updateProjectionMatrix();
        const visible = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
        phone.scale.setScalar((visible * 0.92) / 1.78);
      },
      draw(view: CanvasRenderingContext2D, width: number, height: number, elapsed: number) {
        texture.needsUpdate = true;
        scene.background = new THREE.Color(readBackground());
        phone.rotation.y = Math.sin(elapsed * 0.28) * 0.08;
        camera.lookAt(0, 0.02, 0);
        renderer.render(scene, camera);
        view.drawImage(glCanvas, 0, 0, width, height);
      },
      destroy() {
        texture.dispose();
        body.geometry.dispose();
        (body.material as THREE.Material).dispose();
        glass.geometry.dispose();
        (glass.material as THREE.Material).dispose();
        renderer.dispose();
      },
    };
  } catch {
    return null;
  }
}

function drawFlatPhone(view: CanvasRenderingContext2D, screen: HTMLCanvasElement, width: number, height: number) {
  const phoneH = height * 0.92;
  const phoneW = Math.min(width * 0.72, phoneH * 0.48);
  const x = (width - phoneW) / 2;
  const y = (height - phoneH) / 2;
  view.fillStyle = "#1c1c1e";
  roundRect(view, x, y, phoneW, phoneH, phoneW * 0.12);
  view.fill();
  const pad = phoneW * 0.045;
  view.save();
  roundRect(view, x + pad, y + pad, phoneW - pad * 2, phoneH - pad * 2, phoneW * 0.09);
  view.clip();
  view.drawImage(screen, x + pad, y + pad, phoneW - pad * 2, phoneH - pad * 2);
  view.restore();
}

function readBackground() {
  const value = getComputedStyle(document.documentElement).getPropertyValue("--app-background").trim();
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : "#f5f5f7";
}

function paint(ctx: CanvasRenderingContext2D, t: number, copy: GuideCopy) {
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, W, H);
  if (t < 4.2) intro(ctx, copy);
  else if (t < 11.2) notification(ctx, copy, false, t >= 8.4 && t < 10.2 ? press(t, 8.7, 9.1, 9.5, 9.9) : 0);
  else if (t < 21.5) form(ctx, copy, t);
  else if (t < 26.4) result(ctx, copy);
  else if (t < 31.4) activity(ctx, copy);
  else notification(ctx, copy, true, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

function press(t: number, down: number, hold: number, up: number, end: number) {
  return smooth(seg(t, down, hold)) * (1 - smooth(seg(t, up, end)));
}

function intro(ctx: CanvasRenderingContext2D, copy: GuideCopy) {
  fillPage(ctx);
  statusBar(ctx);
  text(ctx, copy.brand, W / 2, 250, { size: 18, weight: 700, align: "center", color: "#6e6e73", dir: "ltr" });
  const title = copy.dir === "rtl" ? ["تنفيذ إشارة", "التداول"] : ["Implement", "a signal"];
  text(ctx, title[0], W / 2, 330, { size: 36, weight: 700, align: "center", dir: copy.dir });
  text(ctx, title[1], W / 2, 378, { size: 36, weight: 700, align: "center", dir: copy.dir });
}

function notification(ctx: CanvasRenderingContext2D, copy: GuideCopy, implemented: boolean, tap: number) {
  const rtl = copy.dir === "rtl";
  fillPage(ctx);
  statusBar(ctx);
  text(ctx, copy.notifications, edge(rtl, 24), 78, { size: 28, weight: 700, align: startAlign(rtl), dir: copy.dir });
  roundRect(ctx, 16, 108, W - 32, 300, 22);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.beginPath();
  ctx.fillStyle = "#171719";
  ctx.arc(edge(rtl, 36), 146, 4, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, `BTC · ${copy.buy}`, edge(rtl, 52), 152, { size: 18, weight: 700, align: startAlign(rtl), dir: copy.dir });
  text(ctx, CODE, 36, 204, { size: 26, weight: 700, align: "left", dir: "ltr" });
  text(ctx, copy.minimum, edge(rtl, 32), 250, { size: 14, color: "#6e6e73", align: startAlign(rtl), dir: copy.dir });
  text(ctx, copy.minimumValue, edge(!rtl, 32), 250, { size: 14, color: "#6e6e73", align: rtl ? "left" : "right", dir: "ltr" });
  text(ctx, copy.expiresOn, edge(rtl, 32), 276, { size: 14, color: "#6e6e73", align: startAlign(rtl), dir: copy.dir });
  if (implemented) button(ctx, 32, 318, W - 64, 44, `✓  ${copy.implemented}`, { bg: "#e8e8ed", color: "#249b68", dir: copy.dir });
  else {
    button(ctx, 32, 318, W - 64, 44, copy.implement, { bg: PURPLE, dir: copy.dir });
    if (tap > 0) finger(ctx, W / 2, 360, tap);
  }
}

function form(ctx: CanvasRenderingContext2D, copy: GuideCopy, t: number) {
  asset(ctx, copy);
  const slide = smooth(seg(t, 11.2, 12.1));
  const top = lerp(844, 300, slide);
  sheet(ctx, top);
  if (slide < 0.98) return;
  const rtl = copy.dir === "rtl";
  text(ctx, `BTC · ${copy.submit}`, edge(rtl, 28), top + 46, { size: 20, weight: 700, align: startAlign(rtl), dir: copy.dir });
  text(ctx, copy.code, edge(rtl, 28), top + 84, { size: 14, color: "#6e6e73", align: startAlign(rtl), dir: copy.dir });
  roundRect(ctx, 20, top + 98, W - 40, 56, 16);
  ctx.fillStyle = "#eaeaec";
  ctx.fill();
  text(ctx, CODE, 36, top + 134, { size: 22, weight: 700, align: "left", dir: "ltr" });
  ctx.strokeStyle = "#6e6e73";
  ctx.lineWidth = 1.6;
  ctx.strokeRect(W - 58, top + 114, 16, 20);
  ctx.strokeRect(W - 52, top + 110, 16, 20);
  text(ctx, copy.entry, W / 2, top + 196, { size: 14, color: "#6e6e73", align: "center", dir: copy.dir });
  const typed = "100".slice(0, Math.floor(seg(t, 13.2, 16.4) * 3));
  text(ctx, typed || "0.00", W / 2, top + 258, { size: 48, weight: 700, align: "center", color: typed ? "#171719" : "#b0b0b5", dir: "ltr" });
  if (typed && t < 18.4 && Math.floor(t * 2) % 2 === 0) {
    ctx.font = `700 48px "Noto Sans Arabic", "DM Sans", sans-serif`;
    ctx.direction = "ltr";
    const caret = W / 2 + ctx.measureText(typed).width / 2 + 4;
    ctx.fillStyle = PURPLE;
    ctx.fillRect(caret, top + 222, 2, 42);
  }
  const loading = t >= 20.6 && t < 21.5;
  button(ctx, 20, top + 300, W - 40, 54, loading ? copy.working : copy.submit, { disabled: !typed || loading, dir: copy.dir });
  text(ctx, copy.cancel, W / 2, top + 392, { size: 16, weight: 700, align: "center", dir: copy.dir });
  if (t >= 19.2 && t < 20.6) finger(ctx, W / 2, top + 348, press(t, 19.5, 19.9, 20.1, 20.5));
}

function result(ctx: CanvasRenderingContext2D, copy: GuideCopy) {
  asset(ctx, copy);
  sheet(ctx, 300);
  const rtl = copy.dir === "rtl";
  text(ctx, `BTC · ${copy.submit}`, edge(rtl, 28), 352, { size: 20, weight: 700, align: startAlign(rtl), dir: copy.dir });
  text(ctx, copy.opened, edge(rtl, 28), 430, { size: 20, weight: 700, align: startAlign(rtl), dir: copy.dir });
  text(ctx, copy.balance, edge(rtl, 28), 478, { size: 16, color: "#6e6e73", align: startAlign(rtl), dir: copy.dir });
  text(ctx, copy.balanceValue, edge(!rtl, 28), 478, { size: 16, color: "#6e6e73", align: rtl ? "left" : "right", dir: "ltr" });
  button(ctx, 20, 530, W - 40, 54, copy.done, { dir: copy.dir });
}

function activity(ctx: CanvasRenderingContext2D, copy: GuideCopy) {
  const rtl = copy.dir === "rtl";
  fillPage(ctx);
  statusBar(ctx);
  text(ctx, copy.activity, edge(rtl, 24), 78, { size: 28, weight: 700, align: startAlign(rtl), dir: copy.dir });
  [{ label: copy.signals, on: true }, { label: copy.other, on: false }, { label: copy.all, on: false }].forEach((tab, index) => {
    const x = rtl ? W - 128 - index * 118 : 20 + index * 118;
    roundRect(ctx, x, 104, 108, 36, 18);
    ctx.fillStyle = tab.on ? "#171719" : "#eaeaec";
    ctx.fill();
    text(ctx, tab.label, x + 54, 128, { size: 14, weight: 700, align: "center", base: "middle", color: tab.on ? "#fff" : "#171719", dir: copy.dir });
  });
  roundRect(ctx, 16, 164, W - 32, 118, 20);
  ctx.fillStyle = "#fff";
  ctx.fill();
  text(ctx, `BTC · ${copy.buy}`, edge(rtl, 36), 206, { size: 18, weight: 700, align: startAlign(rtl), dir: copy.dir });
  text(ctx, "100.00 USDT", edge(!rtl, 32), 206, { size: 16, weight: 700, align: rtl ? "left" : "right", dir: "ltr" });
  text(ctx, copy.pending, edge(rtl, 36), 246, { size: 14, color: "#6e6e73", align: startAlign(rtl), dir: copy.dir });
}

function asset(ctx: CanvasRenderingContext2D, copy: GuideCopy) {
  const rtl = copy.dir === "rtl";
  fillPage(ctx);
  statusBar(ctx);
  text(ctx, "BTC", W / 2, 72, { size: 20, weight: 700, align: "center", dir: "ltr" });
  text(ctx, "97,420.00", rtl ? W - 24 : 24, 118, { size: 32, weight: 700, align: rtl ? "right" : "left", dir: "ltr" });
  text(ctx, "USDT", rtl ? W - 196 : 196, 118, { size: 14, color: "#6e6e73", align: rtl ? "right" : "left", dir: "ltr" });
  roundRect(ctx, 20, 138, W - 40, 78, 16);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.beginPath();
  ctx.strokeStyle = "#249b68";
  ctx.lineWidth = 3;
  [58, 46, 50, 28, 34, 22, 18, 14, 12, 8].forEach((point, index, points) => {
    const x = 36 + index * ((W - 72) / (points.length - 1));
    const y = 138 + point;
    if (index === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();
  const buyX = rtl ? W / 2 + 6 : 20;
  const sellX = rtl ? 20 : W / 2 + 6;
  button(ctx, sellX, 232, (W - 52) / 2, 52, copy.sell, { bg: "#df4e52", radius: 14, dir: copy.dir });
  button(ctx, buyX, 232, (W - 52) / 2, 52, copy.buy, { bg: "#249b68", radius: 14, dir: copy.dir });
}

function fillPage(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = "#f5f5f7";
  ctx.fillRect(0, 0, W, H);
}

function statusBar(ctx: CanvasRenderingContext2D) {
  text(ctx, "9:41", 28, 34, { size: 15, weight: 700, align: "left", dir: "ltr" });
  roundRect(ctx, 286, 22, 74, 16, 8);
  ctx.fillStyle = "#171719";
  ctx.fill();
}

function sheet(ctx: CanvasRenderingContext2D, top: number) {
  ctx.fillStyle = "rgba(0,0,0,0.38)";
  ctx.fillRect(0, 0, W, top);
  roundRect(ctx, 0, top, W, H - top + 20, 28);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.beginPath();
  ctx.strokeStyle = "#d2d2d7";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.moveTo(W / 2 - 24, top + 14);
  ctx.lineTo(W / 2 + 24, top + 14);
  ctx.stroke();
}

function button(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, options: { bg?: string; color?: string; disabled?: boolean; radius?: number; dir?: "rtl" | "ltr" } = {}) {
  ctx.save();
  ctx.globalAlpha = options.disabled ? 0.4 : 1;
  roundRect(ctx, x, y, w, h, options.radius ?? 16);
  ctx.fillStyle = options.bg ?? "#171719";
  ctx.fill();
  text(ctx, label, x + w / 2, y + h / 2 + 1, { size: 16, weight: 700, color: options.color ?? "#fff", align: "center", base: "middle", dir: options.dir ?? "ltr" });
  ctx.restore();
}

function finger(ctx: CanvasRenderingContext2D, x: number, y: number, tap: number) {
  const radius = tap > 0.5 ? 14 : 18;
  ctx.beginPath();
  ctx.fillStyle = `rgba(23,23,25,${0.12 + tap * 0.12})`;
  ctx.arc(x, y + 4, radius + 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#171719";
  ctx.lineWidth = 2;
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function text(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, options: { size?: number; weight?: number; color?: string; align?: CanvasTextAlign; dir?: "rtl" | "ltr"; base?: CanvasTextBaseline } = {}) {
  if (!value) return;
  ctx.fillStyle = options.color ?? "#171719";
  ctx.font = `${options.weight ?? 400} ${options.size ?? 16}px "Noto Sans Arabic", "DM Sans", sans-serif`;
  ctx.direction = options.dir ?? "ltr";
  ctx.textAlign = options.align ?? "left";
  ctx.textBaseline = options.base ?? "alphabetic";
  ctx.fillText(value, x, y);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function edge(rtl: boolean, inset: number) {
  return rtl ? W - inset : inset;
}

function startAlign(rtl: boolean): CanvasTextAlign {
  return rtl ? "right" : "left";
}

function seg(t: number, a: number, b: number) {
  return Math.max(0, Math.min(1, (t - a) / (b - a)));
}

function smooth(t: number) {
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}
