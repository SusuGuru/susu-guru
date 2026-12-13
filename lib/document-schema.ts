import { z } from "zod";
export const formats = [
  "CV",
  "Portfolio",
  "Cover letter",
  "Professional bio",
  "LinkedIn profile",
] as const;
export const templates = ["Classic", "Editorial", "Minimal"] as const;
export const documentSchema = z.object({
  format: z.enum(formats),
  template: z.enum(templates),
  series: z.string().uuid(),
  saved: z.iso.datetime(),
  role: z.string().max(160),
  company: z.string().max(160),
  name: z.string().max(240),
  contact: z.string().max(800),
  sections: z
    .array(
      z.object({
        heading: z.string().max(300),
        text: z.string().max(35000),
        images: z.array(z.string().cuid()).max(30),
      }),
    )
    .min(1)
    .max(80),
});
export type CareerDoc = z.infer<typeof documentSchema>;
export type Format = CareerDoc["format"];
export type Section = CareerDoc["sections"][number];
