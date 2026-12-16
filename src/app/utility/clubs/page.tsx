"use client";

import UtilityBillScreen from "~/components/utility/UtilityBillScreen";

const PROVIDERS = [
    { id: 'Gymkhana Club', name: 'Gymkhana Club' },
    { id: 'Sports & Recreation Club', name: 'Sports & Recreation Club' },
    { id: 'Resident Welfare Association (RWA)', name: 'Resident Welfare Association (RWA)' },
    { id: 'Rotary Club', name: 'Rotary Club' },
    { id: 'Lions Club', name: 'Lions Club' },
    { id: 'Alumni Association', name: 'Alumni Association' },
    { id: 'Professional Guild', name: 'Professional Guild' }
];

export default function Page() {
  return (
    <UtilityBillScreen
      title="Clubs & Associations"
      subtitle="Pay membership dues for clubs and associations."
      searchPlaceholder="Search club, RWA, gym, or membership ID"
      myLabel="My Memberships"
      providers={PROVIDERS}
      fields={[
    { key: 'member', label: 'Member ID / Mobile Number', placeholder: 'Enter member ID' }
      ]}
      quickAmounts={[1000,2200,5000,10000]}
    />
  );
}
