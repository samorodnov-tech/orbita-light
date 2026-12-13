import type { Design } from "./design";
const { sin, cos, PI } = Math;
const palettes = [
  [246, 191, 117],
  [229, 141, 104],
  [203, 216, 229],
  [88, 88, 94],
];
// Each hoop has a radius, tilt, azimuth and vertical offset.
const forms = [
  [
    [245, 0.45, -0.42, -16],
    [222, -0.68, 0.64, 5],
    [190, 0.8, 0.8, 26],
  ],
  [
    [142, 0.27, -0.2, -145],
    [201, 0.28, 0.19, -28],
    [246, 0.28, -0.15, 110],
  ],
  [
    [246, 1.27, 0.1, 0],
    [227, 1.15, 1.2, 0],
    [211, 1.24, 2.24, 0],
    [188, 0.19, 0.15, 0],
  ],
];
export type Room = { image: ImageBitmap; x: number; y: number; zoom: number };
export function draw(canvas: HTMLCanvasElement, d: Design, room: Room | null) {
  const c = canvas.getContext("2d")!;
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    ratio = Math.min(devicePixelRatio, 2);
  if (!w || !h) return;
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  if (room) {
    const img = room.image,
      k = Math.max(canvas.width / img.width, canvas.height / img.height);
    c.drawImage(
      img,
      (canvas.width - img.width * k) / 2,
      (canvas.height - img.height * k) / 2,
      img.width * k,
      img.height * k,
    );
    c.fillStyle = "rgba(0,0,0," + (0.32 - 0.002 * d.power) + ")";
    c.fillRect(0, 0, canvas.width, canvas.height);
  }
  const scale =
    Math.min(w / 615, h / (w < 660 ? 775 : 665)) *
    (0.88 + d.size * 0.09) *
    (room ? room.zoom / 100 : 1);
  c.setTransform(
    ratio * scale,
    0,
    0,
    ratio * scale,
    w * ratio * (room ? room.x / 100 : 0.5),
    h * ratio * (room ? room.y / 100 : 0.51),
  );
  const p = d.power / 100,
    t = d.warm / 100,
    light = [255, 148 + 95 * t, 58 + 185 * t],
    metal = palettes[d.finish];
  const rgb = (base: number[], v: number, a = 1) =>
    "rgba(" + base.map((x) => Math.round(x * v)).join(",") + "," + a + ")";
  function halo(x: number, y: number, r: number, intensity: number) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgb(light, 1, intensity));
    g.addColorStop(1, rgb(light, 1, 0));
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  halo(0, 0, 440, 0.22 * p);
  const parts: { z: number; paint: () => void }[] = [];
  const yaw = (d.angle * PI) / 180;
  function cable(x: number, y: number) {
    c.fillStyle = "#080705";
    c.fillRect(x - 1, -9000, 2, y + 9000);
    c.fillStyle = "#ffecd154";
    c.fillRect(x, -9000, 0.65, y + 9000);
    c.fillStyle = rgb(metal, 0.8);
    c.fillRect(x - 2, y - 14, 4, 15);
  }
  for (const [r, tilt, az, offset] of forms[d.model]) {
    const point = (a: number) => {
      const x = r * cos(a),
        y = r * sin(a) * sin(tilt),
        z = r * sin(a) * cos(tilt);
      const dx = x * cos(az) - y * sin(az),
        dy = x * sin(az) + y * cos(az) + offset;
      const depth = z * cos(yaw) - dx * sin(yaw),
        k = 1700 / (1700 - depth);
      return {
        x: (dx * cos(yaw) + z * sin(yaw)) * k,
        y: (dy + depth * 0.12) * k,
        z: depth,
        k,
      };
    };
    const points = Array.from({ length: 280 }, (_, i) =>
      point((i * 2 * PI) / 280),
    );
    const top = points.reduce((a, b) => (a.y < b.y ? a : b));
    cable(top.x, top.y);
    c.beginPath();
    points.forEach((q) => c.lineTo(q.x, q.y));
    c.closePath();
    for (let width = 85; width >= 17; width -= 4) {
      c.lineWidth = width;
      c.strokeStyle = rgb(light, 1, p * 0.071 * Math.exp((17 - width) / 16));
      c.stroke();
    }
    points.forEach((q, i) => {
      const b = points[(i + 1) % points.length],
        a = (i * PI) / 140;
      const shine =
        0.37 +
        0.2 * sin(5 * a + yaw) +
        0.18 * cos(a * 3) +
        1.1 * Math.pow(Math.abs(cos(3 * a + az + yaw)), 32);
      parts.push({
        z: q.z,
        paint() {
          c.save();
          c.translate(q.x, q.y);
          c.rotate(Math.atan2(b.y - q.y, b.x - q.x));
          const len = Math.hypot(b.x - q.x, b.y - q.y) + 1.4;
          c.scale(1, q.k);
          const g = c.createLinearGradient(0, -9, 0, 9);
          for (const [at, v] of [
            [0, 0.2],
            [0.06, 1.8],
            [0.15, 1],
            [0.35, 0.4],
            [0.44, 0.14],
            [0.8, 0.3],
            [0.95, 1.1],
            [1, 0.18],
          ])
            g.addColorStop(at, rgb(metal, v * shine + 0.04));
          c.fillStyle = g;
          c.fillRect(-0.7, -9, len, 18);
          c.fillStyle = rgb(light, 0.23 + p * 1.1);
          c.fillRect(-0.7, -1, len, 7);
          c.fillStyle = rgb([255, 245, 211], 0.2 + p * 1.3);
          c.fillRect(-0.7, 0.4, len, 4);
          c.restore();
        },
      });
    });
  }
  cable(0, -48);
  parts.push({
    z: 0,
    paint() {
      halo(0, 0, 155, p * 0.65);
      c.fillStyle = rgb(metal, 0.7);
      c.fillRect(-11, -65, 22, 22);
      const g = c.createRadialGradient(-12, -16, 1, 0, 0, 56);
      g.addColorStop(0, rgb([255, 255, 252], 0.56 + p));
      g.addColorStop(0.63, rgb([255, 239, 207], 0.3 + p));
      g.addColorStop(1, rgb(light, 0.13 + p));
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, 54, 0, 2 * PI);
      c.fill();
    },
  });
  parts.sort((a, b) => a.z - b.z).forEach((part) => part.paint());
}
