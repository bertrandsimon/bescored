import AdminNews from "./AdminNews";

export const metadata = {
  title: "News interne",
  robots: { index: false, follow: false },
};

export default function InternNewsPage() {
  return (
    <main>
      <AdminNews />
    </main>
  );
}
