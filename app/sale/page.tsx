import { bundle, items } from "./catalog";
import Sale from "./Sale";
const title = "KL moving sale · Rohan Balkondekar";
const description =
  items.length +
  " listings. RM " +
  bundle.toLocaleString("en-MY") +
  " for everything, or choose individual items. Pickup in Kuala Lumpur.";
export const metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    url: "https://rohanbalkondekar.com/sale",
    images: [
      {
        url: "https://rohanbalkondekar.com/img/sale/share.png",
        width: 1200,
        height: 630,
        alt: "KL moving sale with an IKEA desk, chair and Tefal multicooker",
      },
    ],
  },
  robots: { index: false },
};
export default function Page() {
  const phone = process.env.SALE_WHATSAPP;
  if (!phone) return <p>Sale enquiries are closed.</p>;
  return (
    <Sale phone={phone} telegram={process.env.SALE_TELEGRAM || "+" + phone} />
  );
}
