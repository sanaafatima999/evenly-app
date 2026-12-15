import type { ComponentType } from "react";
import {
  BillsArt,
  BungalowMiniArt,
  BusArt,
  CarArt,
  FoodPlateArt,
  ForexArt,
  HospitalArt,
  HotelArt,
  MovieArt,
  PlaneArt,
  ShoppingArt,
  TajMahalArt,
  TaxiArt,
  TrainArt,
  VisaArt,
} from "./illustrations";

export type CardArt = ComponentType<{ className?: string }>;

export type CategoryCard = {
  key: string;
  label: string;
  Art: CardArt;
  tint: string;
};

/**
 * Every kind of shared expense — travel, food, bills, nights out —
 * shown in the onboarding showcase and reused on the home screen.
 */
export const SHOWCASE_CARDS: CategoryCard[] = [
  { key: "visa", label: "Visa", Art: VisaArt, tint: "#E4F5F7" },
  { key: "flights", label: "Flights", Art: PlaneArt, tint: "#E1F4FD" },
  { key: "hotels", label: "Hotels", Art: HotelArt, tint: "#FFF1DC" },
  { key: "shopping", label: "Shopping", Art: ShoppingArt, tint: "#FFE8EF" },
  { key: "bills", label: "Bills", Art: BillsArt, tint: "#EAF7EC" },
  { key: "buses", label: "Buses", Art: BusArt, tint: "#FFF6D8" },
  { key: "trains", label: "Trains", Art: TrainArt, tint: "#E6F3FB" },
  { key: "touristspot", label: "Tourist spot", Art: TajMahalArt, tint: "#FFE9D6" },
  { key: "food", label: "Food", Art: FoodPlateArt, tint: "#FFF3E0" },
  { key: "hospital", label: "Hospital", Art: HospitalArt, tint: "#FDEDEC" },
  { key: "cars", label: "Cars", Art: CarArt, tint: "#FDE9E4" },
  { key: "movies", label: "Movie Tickets", Art: MovieArt, tint: "#EEE9FF" },
  { key: "stays", label: "Stays", Art: BungalowMiniArt, tint: "#C9F1FC" },
  { key: "forex", label: "Forex", Art: ForexArt, tint: "#E6F7EC" },
  { key: "cabs", label: "Cabs", Art: TaxiArt, tint: "#FFF3D6" },
];

export const CARD_BY_KEY: Record<string, CategoryCard> = Object.fromEntries(
  SHOWCASE_CARDS.map((card) => [card.key, card]),
);
