"use client";

import UtilityBillScreen from "~/components/utility/UtilityBillScreen";

const PROVIDERS = [
    { id: 'Bhagyanagar Gas (BGL)', name: 'Bhagyanagar Gas (BGL)' },
    { id: 'IGL (Indraprastha Gas)', name: 'IGL (Indraprastha Gas)' },
    { id: 'MGL (Mahanagar Gas)', name: 'MGL (Mahanagar Gas)' },
    { id: 'Adani Total Gas', name: 'Adani Total Gas' },
    { id: 'Gujarat Gas', name: 'Gujarat Gas' },
    { id: 'GAIL Gas', name: 'GAIL Gas' }
];

export default function Page() {
  return (
    <UtilityBillScreen
      title="Piped Gas (PNG)"
      subtitle="Pay your piped natural gas bill."
      searchPlaceholder="Search gas provider"
      myLabel="My Connections"
      providers={PROVIDERS}
      fields={[
    { key: 'bp', label: 'Customer BP / CRN Number', placeholder: 'Enter customer number' }
      ]}
      quickAmounts={[500,800,1200,2000]}
    />
  );
}
