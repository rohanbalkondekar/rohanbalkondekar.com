import Sale from "./Sale";
export const metadata = {
  title: "KL moving sale · Rohan Balkondekar",
  robots: { index: false },
};
export default function Page() {
  const phone = process.env.SALE_WHATSAPP;
  if (!phone) return <p>Sale enquiries are closed.</p>;
  return (
    <Sale phone={phone} telegram={process.env.SALE_TELEGRAM || "+" + phone} />
  );
}
