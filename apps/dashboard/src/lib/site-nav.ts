export interface NavLink {
  title: string;
  href: string;
}

// Shared by the four variant explainer pages so each one can link to its
// three siblings without four separate copies of this list drifting apart.
export const VARIANT_LINKS: NavLink[] = [
  { title: "Order Book: Zustand + selectors", href: "/orderbook/zustand" },
  { title: "Order Book: Jotai atom-per-level", href: "/orderbook/jotai" },
  { title: "Multi-Symbol: react-window + Zustand", href: "/multi-symbol/virtualized" },
  { title: "Multi-Symbol: windowed subscriptions", href: "/multi-symbol/windowed" },
];

export const ORDER_BOOK_BENCHMARK_LINK: NavLink = {
  title: "Benchmark: Order book, Zustand vs Jotai",
  href: "/benchmark/order-book",
};

export const MULTI_SYMBOL_BENCHMARK_LINK: NavLink = {
  title: "Benchmark: Multi-symbol, firehose vs windowed",
  href: "/benchmark/multi-symbol",
};
