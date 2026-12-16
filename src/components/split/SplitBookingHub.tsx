"use client";

import { useMemo, useState } from "react";

type SplitCategoryId =
  | "flights" | "buses" | "restaurants" | "movies" | "stay" | "cabs"
  | "car" | "tourist" | "shopping" | "bills" | "visa" | "forex" | "malls";

type PricingMode = "per_person" | "total_booking";

interface Option {
  id: string;
  provider: string;
  code?: string;
  title: string;
  subtitle: string;
  unitPrice: number;
  pricingMode: PricingMode;
  badge?: string;
}
interface Coupon {
  code: string;
  label: string;
  minPeople: number;
  discountType: "flat" | "percent";
  value: number;
  maxDiscount?: number;
}
interface CategoryConfig {
  id: SplitCategoryId;
  label: string;
  icon: string;
  searchPlaceholder: string;
  defaultQuery: string;
  options: Option[];
  coupons: Coupon[];
}

export interface TrendingHydDeal {
  id: string; tag: string; title: string; location: string; categoryId: string;
  suggestedPeople: number; estimatedTotal: number; couponCode: string; discountAmount: number;
}

export const TRENDING_HYD_DEALS: TrendingHydDeal[] = [
  { id:"hyd-1", tag:"🔥 Dec 25–27 Fest", title:"Khane Ka Bazaar S4 · Squad Food Pool", location:"Public Gardens, Nampally", categoryId:"tourist", suggestedPeople:4, estimatedTotal:2400, couponCode:"HYDFEST15", discountAmount:360 },
  { id:"hyd-2", tag:"🎳 Mall + Bowling", title:"Inorbit Mall · Smaaash Bowling + Buffet", location:"Hitech City, Hyderabad", categoryId:"malls", suggestedPeople:5, estimatedTotal:5500, couponCode:"MALLDAY500", discountAmount:500 },
  { id:"hyd-3", tag:"🍽️ New in 2026", title:"Fireback & BarBack · Group Dinner", location:"RMZ Nexity, HITEC City", categoryId:"restaurants", suggestedPeople:4, estimatedTotal:4800, couponCode:"DINE25", discountAmount:1000 },
  { id:"hyd-4", tag:"✈️ Winter Escape", title:"IndiGo 6E · HYD → GOI Non-stop", location:"RGIA Shamshabad", categoryId:"flights", suggestedPeople:4, estimatedTotal:17196, couponCode:"FLYGROUP", discountAmount:800 },
  { id:"hyd-5", tag:"🏕️ Weekend Trip", title:"Gandikota & Belum Caves 2D/1N", location:"Departs Gachibowli", categoryId:"buses", suggestedPeople:4, estimatedTotal:19996, couponCode:"BUSGROUP15", discountAmount:450 },
];

const CATEGORIES: CategoryConfig[] = [
  {
    id: "flights",
    label: "Flights",
    icon: "✈️",
    searchPlaceholder: "Source → Destination",
    defaultQuery: "Hyderabad → Goa",
    options: [
      { id:"fl-1", provider:"IndiGo", code:"6E", title:"Non-stop · 1h 15m", subtitle:"06:10 – 07:25 · Cabin bag included", unitPrice:4299, pricingMode:"per_person", badge:"Best value" },
      { id:"fl-2", provider:"Air India", code:"AI", title:"Non-stop · 1h 20m", subtitle:"09:00 – 10:20 · 15kg check-in", unitPrice:4899, pricingMode:"per_person" },
      { id:"fl-3", provider:"Akasa Air", code:"QP", title:"Non-stop · 1h 15m", subtitle:"18:40 – 19:55 · Flexi fare", unitPrice:4549, pricingMode:"per_person" },
    ],
    coupons: [{ code:"FLYGROUP", label:"Flat ₹800 off for 4+ travellers", minPeople:4, discountType:"flat", value:800 }],
  },
  {
    id: "buses",
    label: "Buses",
    icon: "🚌",
    searchPlaceholder: "Source → Destination",
    defaultQuery: "Hyderabad → Bangalore",
    options: [
      { id: "bs-1", provider: "IntrCity SmartBus", title: "AC Sleeper (2+1) · 18 Seats Left", subtitle: "21:30 – 06:15 · Washroom + Live Tracking", unitPrice: 1399, pricingMode: "per_person", badge: "4.8 ★" },
      { id: "bs-2", provider: "Zingbus Plus", title: "Volvo Multi-Axle Semi-Sleeper", subtitle: "22:15 – 06:45 · Free Travel Insurance", unitPrice: 1149, pricingMode: "per_person" },
    ],
    coupons: [{ code: "BUSGROUP15", label: "15% off up to ₹450 for 3+ seats", minPeople: 3, discountType: "percent", value: 15, maxDiscount: 450 }],
  },
  {
    id: "restaurants",
    label: "Restaurants",
    icon: "🍽️",
    searchPlaceholder: "Search restaurant or area",
    defaultQuery: "Jubilee Hills · Dinner Table",
    options: [
      { id: "rs-1", provider: "The Hoppery Brewery", title: "Jubilee Hills · Craft Brews & Continental", subtitle: "District Pay · Instant Bill Split", unitPrice: 4800, pricingMode: "total_booking", badge: "25% Off Bill" },
      { id: "rs-2", provider: "Exotica Rooftop", title: "Banjara Hills · North Indian & Tandoor", subtitle: "Group Table for 4–10", unitPrice: 3600, pricingMode: "total_booking" },
    ],
    coupons: [{ code: "DINE25", label: "Flat 25% off up to ₹1,000 on dining bill", minPeople: 2, discountType: "percent", value: 25, maxDiscount: 1000 }],
  },
  {
    id: "movies",
    label: "Movie Tickets",
    icon: "🎬",
    searchPlaceholder: "Search movie or cinema",
    defaultQuery: "PVR Nexus · Evening Show",
    options: [
      { id: "mv-1", provider: "PVR IMAX", title: "IMAX Laser 2D · Prime Rows (G–J)", subtitle: "07:30 PM · Includes Combo Offer", unitPrice: 450, pricingMode: "per_person", badge: "Filling Fast" },
      { id: "mv-2", provider: "AMB Cinemas", title: "Barco Laser · Executive Seats", subtitle: "09:15 PM · Gachibowli", unitPrice: 350, pricingMode: "per_person" },
    ],
    coupons: [{ code: "MOVIENIGHT", label: "Flat ₹250 off on 3+ tickets", minPeople: 3, discountType: "flat", value: 250 }],
  },
  {
    id: "stay",
    label: "Stay",
    icon: "🏡",
    searchPlaceholder: "Search villa or homestay",
    defaultQuery: "Lonavala · 3BHK Pool Villa",
    options: [
      { id: "st-1", provider: "StayVista", title: "Casa Blanca 3BHK Private Pool Villa", subtitle: "Sleeps up to 8 · Caretaker + BBQ", unitPrice: 14500, pricingMode: "total_booking", badge: "Top Pick" },
    ],
    coupons: [{ code: "VILLA15", label: "15% off up to ₹2,000 for 4+ guests", minPeople: 4, discountType: "percent", value: 15, maxDiscount: 2000 }],
  },
  {
    id: "cabs",
    label: "Cabs",
    icon: "🚕",
    searchPlaceholder: "Pickup → Drop location",
    defaultQuery: "Airport Transfer · XL SUV",
    options: [
      { id: "cb-1", provider: "Uber XL / BluSmart", title: "6-Seater Ertiga / Innova", subtitle: "45 km · Toll & Airport Parking Included", unitPrice: 1450, pricingMode: "total_booking", badge: "6 Seater" },
    ],
    coupons: [{ code: "CABSHARE", label: "Flat ₹150 off group airport rides", minPeople: 3, discountType: "flat", value: 150 }],
  },
  {
    id: "car",
    label: "Car",
    icon: "🚗",
    searchPlaceholder: "City & rental days",
    defaultQuery: "Goa · 3 Days Self-Drive",
    options: [
      { id: "cr-1", provider: "Zoomcar", title: "Mahindra Thar / Hyundai Creta (3 Days)", subtitle: "Unlimited Kms · Zero Security Deposit", unitPrice: 7200, pricingMode: "total_booking" },
    ],
    coupons: [{ code: "ROADTRIP500", label: "Flat ₹500 off self-drive rentals", minPeople: 2, discountType: "flat", value: 500 }],
  },
  {
    id: "tourist",
    label: "Tourist Places",
    icon: "🎡",
    searchPlaceholder: "Search park, museum or tour",
    defaultQuery: "Ramoji Film City · Day Pass",
    options: [
      { id: "tp-1", provider: "Ramoji Film City", title: "Studio Tour + Guided Bus + Shows", subtitle: "Valid Today · Instant QR Entry", unitPrice: 1450, pricingMode: "per_person" },
    ],
    coupons: [{ code: "SQUAD4", label: "Flat ₹600 off on 4+ entry passes", minPeople: 4, discountType: "flat", value: 600 }],
  },
  {
    id: "malls",
    label: "Malls",
    icon: "🛒",
    searchPlaceholder: "Search mall or activity",
    defaultQuery: "Inorbit Mall · Hitech City",
    options: [
      { id: "ml-1", provider: "Inorbit / Smaaash", title: "Bowling + Gaming + Food Court Pool", subtitle: "Hitech City · Group fun pack", unitPrice: 5500, pricingMode: "total_booking", badge: "Popular" },
    ],
    coupons: [{ code: "MALLDAY500", label: "Flat ₹500 off mall group plans", minPeople: 4, discountType: "flat", value: 500 }],
  },
  {
    id: "shopping",
    label: "Shopping",
    icon: "🛍️",
    searchPlaceholder: "Store or shared cart",
    defaultQuery: "Decathlon · Trek & Trip Gear",
    options: [
      { id: "sh-1", provider: "Decathlon / Blinkit", title: "Shared Group Supplies & Snacks Cart", subtitle: "Split equally across trip members", unitPrice: 3200, pricingMode: "total_booking" },
    ],
    coupons: [{ code: "GROUPCART", label: "Flat ₹300 off shared group orders", minPeople: 2, discountType: "flat", value: 300 }],
  },
  {
    id: "bills",
    label: "Bills",
    icon: "🧾",
    searchPlaceholder: "Electricity, Wi-Fi, Rent",
    defaultQuery: "Flat 4B · Monthly Utilities",
    options: [
      { id: "bl-1", provider: "ACT Fibernet + Electricity", title: "Monthly Flatmate Utility Bundle", subtitle: "Auto-split among flatmates", unitPrice: 4200, pricingMode: "total_booking" },
    ],
    coupons: [{ code: "BILLUPI50", label: "₹50 instant cashback on bill split", minPeople: 2, discountType: "flat", value: 50 }],
  },
  {
    id: "visa",
    label: "Visa",
    icon: "🛂",
    searchPlaceholder: "Destination country",
    defaultQuery: "Vietnam / UAE · Tourist e-Visa",
    options: [
      { id: "vs-1", provider: "Atlys / StampMyPassport", title: "30-Day Single Entry Tourist e-Visa", subtitle: "3 Working Days · Digital Delivery", unitPrice: 2450, pricingMode: "per_person", badge: "Express" },
    ],
    coupons: [{ code: "VISAGROUP", label: "₹500 off service fee for 3+ travelers", minPeople: 3, discountType: "flat", value: 500 }],
  },
  {
    id: "forex",
    label: "Forex",
    icon: "💱",
    searchPlaceholder: "Currency (USD, THB, AED)",
    defaultQuery: "1,000 USD · Shared Travel Card",
    options: [
      { id: "fx-1", provider: "BookMyForex / Niyo", title: "1,000 USD @ ₹84.20 (Zero Markup)", subtitle: "Same-day Doorstep Delivery", unitPrice: 84200, pricingMode: "total_booking", badge: "Interbank Rate" },
    ],
    coupons: [{ code: "ZEROFOREX", label: "Flat ₹400 cashback on group forex", minPeople: 2, discountType: "flat", value: 400 }],
  },
];

export function SplitBookingHub({
  onConfirmSplit,
}: {
  onConfirmSplit: (payload: {
    category: string; provider: string; title: string; peopleCount: number;
    grossTotal: number; discount: number; netTotal: number; perPerson: number; appliedCoupon?: string;
  }) => void;
}) {
  const [selectedCatId, setSelectedCatId] = useState<SplitCategoryId>("flights");
  const [searchQuery, setSearchQuery] = useState(CATEGORIES[0].defaultQuery);
  const [selectedOptionId, setSelectedOptionId] = useState<string>(CATEGORIES[0].options[0].id);
  const [peopleCount, setPeopleCount] = useState<number>(4);
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(CATEGORIES[0].coupons[0]?.code ?? null);

  const activeCategory = useMemo(() => CATEGORIES.find((c) => c.id === selectedCatId) || CATEGORIES[0], [selectedCatId]);
  const selectedOption = useMemo(() => activeCategory.options.find((o) => o.id === selectedOptionId) || activeCategory.options[0], [activeCategory, selectedOptionId]);

  const handleSelectCategory = (cat: CategoryConfig) => {
    setSelectedCatId(cat.id);
    setSearchQuery(cat.defaultQuery);
    setSelectedOptionId(cat.options[0].id);
    const eligibleCoupon = cat.coupons.find((c) => peopleCount >= c.minPeople);
    setAppliedCouponCode(eligibleCoupon ? eligibleCoupon.code : null);
  };

  const filteredOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || q === activeCategory.defaultQuery.toLowerCase()) return activeCategory.options;
    const matches = activeCategory.options.filter((opt) =>
      opt.provider.toLowerCase().includes(q) || opt.title.toLowerCase().includes(q) || opt.subtitle.toLowerCase().includes(q));
    return matches.length > 0 ? matches : activeCategory.options;
  }, [activeCategory, searchQuery]);

  const pricing = useMemo(() => {
    const grossTotal = selectedOption.pricingMode === "per_person" ? selectedOption.unitPrice * peopleCount : selectedOption.unitPrice;
    const coupon = activeCategory.coupons.find((c) => c.code === appliedCouponCode && peopleCount >= c.minPeople);
    let discount = 0;
    if (coupon) {
      if (coupon.discountType === "flat") discount = coupon.value;
      else {
        const raw = Math.round((grossTotal * coupon.value) / 100);
        discount = coupon.maxDiscount ? Math.min(raw, coupon.maxDiscount) : raw;
      }
    }
    const netTotal = Math.max(0, grossTotal - discount);
    const perPerson = Math.ceil(netTotal / Math.max(1, peopleCount));
    return { grossTotal, discount, netTotal, perPerson, validCoupon: coupon };
  }, [selectedOption, peopleCount, activeCategory.coupons, appliedCouponCode]);

  const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

  return (
    <div className="split-hub">
      <section className="split-hub-section">
        <div className="split-hub-head">
          <h2 className="home-section-title">Book &amp; split together</h2>
          <span className="split-hub-pill">{CATEGORIES.length} categories</span>
        </div>
        <div className="split-hub-grid">
          {CATEGORIES.map((cat) => {
            const active = cat.id === selectedCatId;
            return (
              <button key={cat.id} type="button" onClick={() => handleSelectCategory(cat)} className={`split-hub-cat${active ? " is-active" : ""}`}>
                <span className="split-hub-cat-icon">{cat.icon}</span>
                <span className="split-hub-cat-label">{cat.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="split-hub-section split-hub-card">
        <label className="split-hub-search-label">Search {activeCategory.label}</label>
        <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder={activeCategory.searchPlaceholder} className="split-hub-search" />
      </section>

      <section className="split-hub-section">
        <h3 className="split-hub-subtitle">Available {activeCategory.label.toLowerCase()} options</h3>
        <div className="split-hub-options">
          {filteredOptions.map((opt) => {
            const isSelected = opt.id === selectedOption.id;
            return (
              <button key={opt.id} type="button" onClick={() => setSelectedOptionId(opt.id)} className={`split-hub-option${isSelected ? " is-selected" : ""}`}>
                <div className="split-hub-option-top">
                  <div>
                    <div className="split-hub-option-provider">
                      <strong>{opt.provider}</strong>
                      {opt.code && <span className="split-hub-code">{opt.code}</span>}
                      {opt.badge && <span className="split-hub-badge">{opt.badge}</span>}
                    </div>
                    <p className="split-hub-option-title">{opt.title}</p>
                    <p className="split-hub-option-sub">{opt.subtitle}</p>
                  </div>
                  <div className="split-hub-price">
                    <p className="split-hub-price-main">{inr(opt.unitPrice)}</p>
                    <p className="split-hub-price-sub">{opt.pricingMode === "per_person" ? "/ person" : "total"}</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="split-hub-section split-hub-card split-hub-people">
        <div>
          <p className="split-hub-people-title">How many people are splitting?</p>
          <p className="split-hub-people-sub">Includes you + {Math.max(0, peopleCount - 1)} friends</p>
        </div>
        <div className="split-hub-stepper">
          <button type="button" onClick={() => setPeopleCount((p) => Math.max(1, p - 1))} className="split-hub-stepper-btn" aria-label="Decrease people">−</button>
          <span className="split-hub-stepper-val">{peopleCount}</span>
          <button type="button" onClick={() => setPeopleCount((p) => Math.min(20, p + 1))} className="split-hub-stepper-btn is-plus" aria-label="Increase people">+</button>
        </div>
      </section>

      <section className="split-hub-section split-hub-coupons">
        <p className="split-hub-coupons-title">Group offers &amp; coupons</p>
        <div className="split-hub-coupon-list">
          {activeCategory.coupons.map((c) => {
            const eligible = peopleCount >= c.minPeople;
            const isApplied = pricing.validCoupon?.code === c.code;
            return (
              <div key={c.code} className="split-hub-coupon">
                <div>
                  <p className="split-hub-coupon-code">{c.code}</p>
                  <p className="split-hub-coupon-label">{c.label}</p>
                  {!eligible && <p className="split-hub-coupon-warn">Add {c.minPeople - peopleCount} more person(s) to unlock</p>}
                </div>
                <button type="button" disabled={!eligible} onClick={() => setAppliedCouponCode(isApplied ? null : c.code)} className={`split-hub-apply${isApplied ? " is-applied" : ""}`}>
                  {isApplied ? "Applied ✓" : "Apply"}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <section className="split-hub-section split-hub-summary">
        <div className="split-hub-summary-row"><span>Total ({peopleCount} people)</span><span>{inr(pricing.grossTotal)}</span></div>
        {pricing.discount > 0 && <div className="split-hub-summary-row is-save"><span>Coupon savings ({pricing.validCoupon?.code})</span><span>− {inr(pricing.discount)}</span></div>}
        <div className="split-hub-summary-main">
          <div>
            <p className="split-hub-summary-each">Each person pays</p>
            <p className="split-hub-summary-amount">{inr(pricing.perPerson)}</p>
          </div>
          <button type="button" className="split-hub-cta" onClick={() => onConfirmSplit({ category: activeCategory.label, provider: selectedOption.provider, title: selectedOption.title, peopleCount, grossTotal: pricing.grossTotal, discount: pricing.discount, netTotal: pricing.netTotal, perPerson: pricing.perPerson, appliedCoupon: pricing.validCoupon?.code })}>
            Split {inr(pricing.perPerson)} / head →
          </button>
        </div>
      </section>
    </div>
  );
}
