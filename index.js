/** Host half: validates and persists the five ASCII-eye constants. */
import z from './vendor/schemastery/index.mjs';

export const Config = z.object({
  DOT: z.number()
    .min(3)
    .max(12)
    .step(1)
    .default(5)
    .description('Size and spacing of one ASCII dot, in pixels (3..12).')
    .volatile(),
  PETALS: z.number()
    .min(3)
    .max(12)
    .step(1)
    .default(5)
    .description('Number of petals in the iris outline (3..12).')
    .volatile(),
  PUPIL: z.number()
    .min(0)
    .max(1)
    .step(0.01)
    .default(0.32)
    .description('Radius of the dark pupil as a fraction of the iris radius (0..1).')
    .volatile(),
  SPIN: z.number()
    .min(0)
    .max(0.8)
    .step(0.01)
    .default(0.14)
    .description('Iris rotation speed in radians per second (0 stops the rotation).')
    .volatile(),
  GREY: z.number()
    .min(20)
    .max(255)
    .step(1)
    .default(225)
    .description('Brightness of the ASCII dots on a dark theme, from 20 to 255.')
    .volatile(),
});

export function apply() {}
