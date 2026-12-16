"use client";

import UtilityBillScreen from "~/components/utility/UtilityBillScreen";

const PROVIDERS = [
    { id: 'ICICI FASTag', name: 'ICICI FASTag' },
    { id: 'HDFC FASTag', name: 'HDFC FASTag' },
    { id: 'Paytm Payments Bank FASTag', name: 'Paytm Payments Bank FASTag' },
    { id: 'SBI FASTag', name: 'SBI FASTag' },
    { id: 'Axis Bank FASTag', name: 'Axis Bank FASTag' },
    { id: 'Kotak FASTag', name: 'Kotak FASTag' },
    { id: 'IDFC First FASTag', name: 'IDFC First FASTag' },
    { id: 'Airtel Payments Bank FASTag', name: 'Airtel Payments Bank FASTag' }
];

export default function Page() {
  return (
    <UtilityBillScreen
      title="FASTag Recharge"
      subtitle="Recharge FASTag for any issuing bank in India."
      searchPlaceholder="Search issuing bank"
      myLabel="My Vehicles"
      providers={PROVIDERS}
      fields={[
    { key: 'veh', label: 'Vehicle Registration Number', placeholder: 'e.g. TS09AB1234' }
      ]}
      quickAmounts={[200,500,1000,2000]}
    />
  );
}
