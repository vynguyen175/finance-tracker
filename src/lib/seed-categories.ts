import { prisma } from "./prisma";

const DEFAULT_CATEGORIES = [
  { name: "Groceries", color: "#4CAF50", icon: "cart" },
  { name: "Dining", color: "#FF9800", icon: "utensils" },
  { name: "Transport", color: "#2196F3", icon: "car" },
  { name: "Entertainment", color: "#9C27B0", icon: "film" },
  { name: "Shopping", color: "#E91E63", icon: "bag" },
  { name: "Bills & Utilities", color: "#607D8B", icon: "zap" },
  { name: "Health", color: "#F44336", icon: "heart" },
  { name: "Subscriptions", color: "#673AB7", icon: "repeat" },
  { name: "Income", color: "#00BCD4", icon: "dollar-sign" },
  { name: "Transfer", color: "#795548", icon: "arrow-right-left" },
  { name: "Other", color: "#9E9E9E", icon: "circle" },
];

export async function seedCategoriesForUser(userId: string) {
  const categories = DEFAULT_CATEGORIES.map((cat) => ({
    ...cat,
    userId,
    isDefault: true,
  }));

  await prisma.category.createMany({ data: categories });
}
