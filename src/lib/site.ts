/** Public site facts used by legal pages and metadata. Set these in Vercel env before launch. */
export const SITE = {
  name: "Because",
  url: process.env.NEXT_PUBLIC_SITE_URL || "",
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "",
  effective: "December 22, 2026",
};
