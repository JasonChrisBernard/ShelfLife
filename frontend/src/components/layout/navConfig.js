// Single source of truth for primary navigation (routes are unchanged from before Phase 8C).

export const NAV_ITEMS = [
  {
    to: "/dashboard",
    label: "Dashboard",
    icon: "home",
    title: "Dashboard",
    subtitle: "",
    ownsHeader: true, // the page renders its own greeting header
  },
  {
    to: "/",
    end: true,
    label: "My Pantry",
    icon: "pantry",
    title: "My Pantry",
    subtitle: "",
    ownsHeader: true, // the page renders its own header with search, filters and Add Food
  },
  {
    to: "/use-first",
    label: "Use First",
    icon: "hourglass",
    title: "Use First",
    subtitle: "",
    ownsHeader: true, // the page renders its own header with the real counts
  },
  {
    to: "/scan",
    label: "Scan Food",
    icon: "scan",
    title: "Scan Food",
    subtitle: "Scan barcodes, labels and food to add it to your pantry.",
  },
  {
    to: "/history",
    label: "Food History",
    icon: "history",
    title: "Food History",
    subtitle: "",
    ownsHeader: true, // the page renders its own header
  },
  {
    to: "/analytics",
    label: "Analytics",
    icon: "chart",
    title: "Analytics",
    subtitle: "",
    ownsHeader: true, // the page renders its own header
  },
  {
    to: "/ai",
    label: "AI Assistant",
    icon: "sparkle",
    title: "ShelfLife AI",
    subtitle: "",
    ownsHeader: true, // the page renders its own header
  },
  {
    to: "/profile",
    label: "Profile",
    icon: "user",
    title: "Profile",
    subtitle: "",
    ownsHeader: true,
    hidden: true, // reached from the account menu, not the sidebar
  },
];

export function getRouteMeta(pathname) {
  const exact = NAV_ITEMS.find((item) => (item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`)));
  return exact || { to: pathname, label: "ShelfLife", icon: "leaf", title: "ShelfLife", subtitle: "" };
}

