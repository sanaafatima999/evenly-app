"use client";

import UtilityBillScreen from "~/components/utility/UtilityBillScreen";

const PROVIDERS = [
    { id: 'Indane Gas (IndianOil)', name: 'Indane Gas (IndianOil)' },
    { id: 'HP Gas', name: 'HP Gas' },
    { id: 'Bharat Gas', name: 'Bharat Gas' }
];

export default function Page() {
  return (
    <UtilityBillScreen
      title="Book LPG Cylinder"
      subtitle="Book and pay for your LPG cylinder."
      searchPlaceholder="Search LPG provider"
      myLabel="My Bookings"
      providers={PROVIDERS}
      fields={[
    { key: 'lpg', label: 'Registered Mobile / LPG ID', placeholder: 'Enter registered mobile or LPG ID' }
      ]}
      quickAmounts={[900,1100]}
    />
  );
}
