"use client";

import UtilityBillScreen from "~/components/utility/UtilityBillScreen";

const PROVIDERS = [
    { id: 'MyHome Society', name: 'MyHome Society' },
    { id: 'Prestige Group Society', name: 'Prestige Group Society' },
    { id: 'Aparna Constructions', name: 'Aparna Constructions' },
    { id: 'Brigade Group', name: 'Brigade Group' },
    { id: 'DLF Communities', name: 'DLF Communities' },
    { id: 'Sobha Limited', name: 'Sobha Limited' },
    { id: 'Godrej Properties Society', name: 'Godrej Properties Society' },
    { id: 'Local RWA', name: 'Local RWA' }
];

export default function Page() {
  return (
    <UtilityBillScreen
      title="Housing Society"
      subtitle="Pay society maintenance and dues."
      searchPlaceholder="Search society name, city, or flat number"
      myLabel="My Society"
      providers={PROVIDERS}
      fields={[
    { key: 'flat', label: 'Flat / Wing / Unit Number', placeholder: 'e.g. B-402' }
      ]}
      quickAmounts={[2000,3850,5000,10000]}
    />
  );
}
