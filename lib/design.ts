import { z } from "zod";
export const schema = z.strictObject({
  model: z.int().min(0).max(2),
  finish: z.int().min(0).max(3),
  size: z.int().min(0).max(2),
  warm: z.int().min(0).max(100),
  power: z.int().min(0).max(100),
  angle: z.int().min(-180).max(180),
});
export type Design = z.infer<typeof schema>;
export const start: Design = {
  model: 0,
  finish: 0,
  size: 1,
  warm: 20,
  power: 82,
  angle: 0,
};
export const names = ["Eclipse", "Cascade", "Solstice"];
export const diameters = [60, 80, 100];
export function price(d: Design) {
  return (
    [89000, 109000, 129000][d.model] +
    [0, 9000, 6000, 3000][d.finish] +
    [0, 20000, 45000][d.size]
  );
}
