"use client";

import UtilityBillScreen from "~/components/utility/UtilityBillScreen";

const PROVIDERS = [
    { id: 'JioFiber', name: 'JioFiber' },
    { id: 'Airtel Xstream Fiber', name: 'Airtel Xstream Fiber' },
    { id: 'ACT Fibernet', name: 'ACT Fibernet' },
    { id: 'BSNL Broadband / FTTH', name: 'BSNL Broadband / FTTH' },
    { id: 'Hathway Broadband', name: 'Hathway Broadband' },
    { id: 'Excitel', name: 'Excitel' },
    { id: 'Tata Play Fiber', name: 'Tata Play Fiber' },
    { id: 'You Broadband', name: 'You Broadband' }
];

export default function Page() {
  return (
    <UtilityBillScreen
      title="Broadband & Landline"
      subtitle="Pay broadband or landline bills for Indian ISPs."
      searchPlaceholder="Search ISP or provider name"
      myLabel="My Connections"
      providers={PROVIDERS}
      fields={[
    { key: 'acc', label: 'Account ID / Landline Number (with STD)', placeholder: 'Enter account ID or landline number' }
      ]}
      quickAmounts={[499,799,999,1499]}
    />
  );
}
