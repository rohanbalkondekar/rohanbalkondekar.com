import { bundle, pickupBy, price } from "./catalog";
import Sale from "./Sale";
const title = "KL moving sale · Rohan Balkondekar";
const description =
  (bundle ? price(bundle) + " for all available items. " : "") +
  "Moving sale. Pickup in Kuala Lumpur by " +
  pickupBy +
  ".";
export const metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    url: "https://rohanbalkondekar.com/sale",
    images: [
      {
        url: "https://rohanbalkondekar.com/img/sale/share.png?v=7",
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
  return (
    <>
      {phone ? (
        <Sale phone={phone} telegram={process.env.SALE_TELEGRAM || "+" + phone} />
      ) : (
        <p>Sale enquiries are closed.</p>
      )}
      <script defer src="/visits.js" />
    </>
  );
}
