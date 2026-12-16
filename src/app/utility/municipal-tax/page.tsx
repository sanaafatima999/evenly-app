"use client";

import UtilityBillScreen from "~/components/utility/UtilityBillScreen";

const PROVIDERS = [
    { id: 'GHMC (Greater Hyderabad)', name: 'GHMC (Greater Hyderabad)' },
    { id: 'BBMP (Bengaluru)', name: 'BBMP (Bengaluru)' },
    { id: 'MCGM / BMC (Mumbai)', name: 'MCGM / BMC (Mumbai)' },
    { id: 'MCD (Delhi)', name: 'MCD (Delhi)' },
    { id: 'Greater Chennai Corporation', name: 'Greater Chennai Corporation' },
    { id: 'PMC (Pune)', name: 'PMC (Pune)' },
    { id: 'AMC (Ahmedabad)', name: 'AMC (Ahmedabad)' },
    { id: 'KMC (Kolkata)', name: 'KMC (Kolkata)' },
    { id: 'Indore Municipal Corporation', name: 'Indore Municipal Corporation' },
    { id: 'Jaipur Nagar Nigam', name: 'Jaipur Nagar Nigam' }
];

export default function Page() {
  return (
    <UtilityBillScreen
      title="Municipal & Property Tax"
      subtitle="Pay property or municipal tax to your local corporation."
      searchPlaceholder="Search by city or municipality"
      myLabel="My Properties"
      providers={PROVIDERS}
      fields={[
    { key: 'ptin', label: 'PTIN / Property ID / Assessment Number', placeholder: 'Enter property ID' }
      ]}
      quickAmounts={[1000,3420,5000,10000]}
    />
  );
}
