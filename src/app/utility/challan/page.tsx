"use client";

import UtilityBillScreen from "~/components/utility/UtilityBillScreen";

const PROVIDERS = [
    { id: 'Parivahan e-Challan', name: 'Parivahan e-Challan' },
    { id: 'Hyderabad / Telangana Traffic Police', name: 'Hyderabad / Telangana Traffic Police' },
    { id: 'Cyberabad Traffic Police', name: 'Cyberabad Traffic Police' },
    { id: 'Rachakonda Traffic Police', name: 'Rachakonda Traffic Police' },
    { id: 'Bengaluru Traffic Police', name: 'Bengaluru Traffic Police' },
    { id: 'Mumbai Traffic Police', name: 'Mumbai Traffic Police' },
    { id: 'Delhi Traffic Police', name: 'Delhi Traffic Police' },
    { id: 'Chennai Traffic Police', name: 'Chennai Traffic Police' }
];

export default function Page() {
  return (
    <UtilityBillScreen
      title="Traffic Challan"
      subtitle="Check and pay traffic e-challans across India."
      searchPlaceholder="Enter vehicle number or challan ID"
      myLabel="My Vehicles"
      providers={PROVIDERS}
      fields={[
    { key: 'veh', label: 'Vehicle Number', placeholder: 'e.g. TS09AB1234' }
      ]}
      quickAmounts={[500,1000,2000]}
    />
  );
}
