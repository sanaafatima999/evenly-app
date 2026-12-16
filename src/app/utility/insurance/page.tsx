"use client";

import UtilityBillScreen from "~/components/utility/UtilityBillScreen";

const PROVIDERS = [
    { id: 'LIC (Life Insurance Corporation)', name: 'LIC (Life Insurance Corporation)' },
    { id: 'SBI Life', name: 'SBI Life' },
    { id: 'HDFC Life', name: 'HDFC Life' },
    { id: 'ICICI Prudential', name: 'ICICI Prudential' },
    { id: 'Max Life', name: 'Max Life' },
    { id: 'Tata AIA', name: 'Tata AIA' },
    { id: 'Star Health', name: 'Star Health' },
    { id: 'HDFC ERGO', name: 'HDFC ERGO' },
    { id: 'Niva Bupa', name: 'Niva Bupa' },
    { id: 'ACKO', name: 'ACKO' },
    { id: 'Digit Insurance', name: 'Digit Insurance' },
    { id: 'Bajaj Allianz', name: 'Bajaj Allianz' }
];

export default function Page() {
  return (
    <UtilityBillScreen
      title="Insurance Premium"
      subtitle="Pay life, health, or motor insurance premiums."
      searchPlaceholder="Search insurer name"
      myLabel="My Policies"
      providers={PROVIDERS}
      fields={[
    { key: 'policy', label: 'Policy Number', placeholder: 'Enter policy number' },
    { key: 'dob', label: 'Date of Birth (DD/MM/YYYY)', placeholder: 'DD/MM/YYYY' }
      ]}
      quickAmounts={[2000,5000,10000,15200]}
    />
  );
}
