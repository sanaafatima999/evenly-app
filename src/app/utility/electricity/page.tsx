"use client";

import UtilityBillScreen from "~/components/utility/UtilityBillScreen";

const PROVIDERS = [
    { id: 'TGSPDCL (Telangana)', name: 'TGSPDCL (Telangana)' },
    { id: 'TGNPDCL (Telangana)', name: 'TGNPDCL (Telangana)' },
    { id: 'APSPDCL (Andhra Pradesh)', name: 'APSPDCL (Andhra Pradesh)' },
    { id: 'APEPDCL (Andhra Pradesh)', name: 'APEPDCL (Andhra Pradesh)' },
    { id: 'BESCOM (Karnataka)', name: 'BESCOM (Karnataka)' },
    { id: 'MSEDCL / Mahavitaran (Maharashtra)', name: 'MSEDCL / Mahavitaran (Maharashtra)' },
    { id: 'Tata Power (Mumbai)', name: 'Tata Power (Mumbai)' },
    { id: 'Adani Electricity (Mumbai)', name: 'Adani Electricity (Mumbai)' },
    { id: 'BSES Rajdhani (Delhi)', name: 'BSES Rajdhani (Delhi)' },
    { id: 'BSES Yamuna (Delhi)', name: 'BSES Yamuna (Delhi)' },
    { id: 'Tata Power DDL (Delhi)', name: 'Tata Power DDL (Delhi)' },
    { id: 'TANGEDCO (Tamil Nadu)', name: 'TANGEDCO (Tamil Nadu)' },
    { id: 'CESC (West Bengal)', name: 'CESC (West Bengal)' },
    { id: 'UPPCL (Uttar Pradesh)', name: 'UPPCL (Uttar Pradesh)' }
];

export default function Page() {
  return (
    <UtilityBillScreen
      title="Electricity Bill"
      subtitle="Pay electricity bills for any state board in India."
      searchPlaceholder="Search by state or electricity board"
      myLabel="My Bills"
      providers={PROVIDERS}
      fields={[
    { key: 'consumer', label: 'Consumer / Service / CA Number', placeholder: 'Enter consumer number' }
      ]}
      quickAmounts={[500,1000,1850,3000]}
    />
  );
}
