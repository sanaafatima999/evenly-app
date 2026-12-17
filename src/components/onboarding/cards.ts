import type { ComponentType } from "react";
import {
  BillsArt,
  CarArt,
  FoodPlateArt,
  HospitalArt,
  ShoppingArt,
  SplitMoneyArt,
} from "~/components/onboarding/illustrations";

type ArtProps = { className?: string };

export type CategoryCard = {
  key: string;
  label: string;
  Art: ComponentType<ArtProps>;
  tint: string;
  href?: string;
  size?: "normal" | "tall";
};

export const SHOWCASE_CARDS: CategoryCard[] = [
  { key: "splitmoney", label: "Split Money", Art: SplitMoneyArt, tint: "#FFE7D2" },
  { key: "food", label: "Food", Art: FoodPlateArt, tint: "#FFEFE3" },
  { key: "shopping", label: "Shopping", Art: ShoppingArt, tint: "#FBE9E2" },
  { key: "bills", label: "Bills", Art: BillsArt, tint: "#FFF6D8" },
  { key: "cabs", label: "Cabs", Art: CarArt, tint: "#FFF3C9" },
  { key: "hospital", label: "Hospital", Art: HospitalArt, tint: "#FFE6E6" },
];

export const CARD_BY_KEY: Record<string, CategoryCard> = Object.fromEntries(
  SHOWCASE_CARDS.map((card) => [card.key, card]),
);

export function pickShowcaseCards(keys: string[]): CategoryCard[] {
  return keys.map((key) => CARD_BY_KEY[key]).filter(Boolean) as CategoryCard[];
}