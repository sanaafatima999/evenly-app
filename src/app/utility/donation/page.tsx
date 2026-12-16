"use client";

import UtilityBillScreen from "~/components/utility/UtilityBillScreen";

const PROVIDERS = [
    { id: 'PM CARES Fund', name: 'PM CARES Fund' },
    { id: 'TTD (Tirumala Tirupati Devasthanams)', name: 'TTD (Tirumala Tirupati Devasthanams)' },
    { id: 'Akshaya Patra Foundation', name: 'Akshaya Patra Foundation' },
    { id: 'CRY (Child Rights and You)', name: 'CRY (Child Rights and You)' },
    { id: 'Goonj', name: 'Goonj' },
    { id: 'Ram Mandir Trust', name: 'Ram Mandir Trust' },
    { id: 'HelpAge India', name: 'HelpAge India' }
];

export default function Page() {
  return (
    <UtilityBillScreen
      title="Donation"
      subtitle="Donate to verified causes and trusts in India."
      searchPlaceholder="Search charity, temple, or trust"
      myLabel="My Donations"
      providers={PROVIDERS}
      fields={[
    { key: 'pan', label: 'PAN (optional, for 80G receipt)', placeholder: 'ABCDE1234F' }
      ]}
      quickAmounts={[250,500,1000,2500]}
    />
  );
}
