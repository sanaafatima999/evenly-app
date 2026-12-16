"use client";

import UtilityBillScreen from "~/components/utility/UtilityBillScreen";

const PROVIDERS = [
    { id: 'Tata Play', name: 'Tata Play' },
    { id: 'Airtel Digital TV', name: 'Airtel Digital TV' },
    { id: 'Dish TV', name: 'Dish TV' },
    { id: 'Sun Direct', name: 'Sun Direct' },
    { id: 'd2h', name: 'd2h' }
];

export default function Page() {
  return (
    <UtilityBillScreen
      title="DTH Recharge"
      subtitle="Recharge your DTH connection across India."
      searchPlaceholder="Search DTH operator or enter Subscriber ID"
      myLabel="My DTH"
      providers={PROVIDERS}
      fields={[
    { key: 'sub', label: 'Subscriber ID / Registered Mobile', placeholder: 'Enter Subscriber ID' }
      ]}
      quickAmounts={[200,380,500,1000]}
    />
  );
}
