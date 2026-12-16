"use client";

import UtilityBillScreen from "~/components/utility/UtilityBillScreen";

const PROVIDERS = [
    { id: 'HMWSSB (Hyderabad)', name: 'HMWSSB (Hyderabad)' },
    { id: 'BWSSB (Bangalore)', name: 'BWSSB (Bangalore)' },
    { id: 'Delhi Jal Board (DJB)', name: 'Delhi Jal Board (DJB)' },
    { id: 'MCGM / BMC (Mumbai)', name: 'MCGM / BMC (Mumbai)' },
    { id: 'CMWSSB (Chennai)', name: 'CMWSSB (Chennai)' },
    { id: 'Pune Municipal Corporation (PMC)', name: 'Pune Municipal Corporation (PMC)' },
    { id: 'PCMC (Pimpri-Chinchwad)', name: 'PCMC (Pimpri-Chinchwad)' },
    { id: 'GHMC (Hyderabad)', name: 'GHMC (Hyderabad)' },
    { id: 'Indore Municipal Corporation', name: 'Indore Municipal Corporation' },
    { id: 'Kolkata Municipal Corporation', name: 'Kolkata Municipal Corporation' }
];

export default function Page() {
  return (
    <UtilityBillScreen
      title="Water Bill Payment"
      subtitle="Pay water bills to municipal boards across India."
      searchPlaceholder="Search by city, state, or water board"
      myLabel="My Water Bills"
      providers={PROVIDERS}
      fields={[
    { key: 'can', label: 'CAN / Consumer / K Number', placeholder: 'Enter CAN or consumer number' }
      ]}
      quickAmounts={[300,640,1000,2000]}
    />
  );
}
