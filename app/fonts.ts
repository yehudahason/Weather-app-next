import localFont from "next/font/local";

export const dmSans = localFont({
  src: [
    {
      path: "../public/assets/fonts/DM_Sans/DMSans-VariableFont_opsz,wght.ttf",
      weight: "100 1000",
      style: "normal",
    },
    {
      path: "../public/assets/fonts/DM_Sans/DMSans-Italic-VariableFont_opsz,wght.ttf",
      weight: "100 1000",
      style: "italic",
    },
  ],
  variable: "--font-dm-sans",
  display: "swap",
});

export const bricolage = localFont({
  src: "../public/assets/fonts/Bricolage_Grotesque/BricolageGrotesque-VariableFont_opsz,wdth,wght.ttf",
  weight: "200 800",
  variable: "--font-bricolage",
  display: "swap",
});
