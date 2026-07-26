import Link from "next/link";

const routes = [{ href: "/orderbook/zustand", label: "Order Book — Zustand + selectors" }];

export default function HomePage() {
  return (
    <main>
      <h1>Trading UI Lab</h1>
      <nav>
        <ul>
          {routes.map((route) => (
            <li key={route.href}>
              <Link href={route.href}>{route.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </main>
  );
}
