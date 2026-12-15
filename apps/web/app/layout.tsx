import "./styles.css";
export const metadata = { title: "MarketSphere", description: "Multi-vendor marketplace" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
