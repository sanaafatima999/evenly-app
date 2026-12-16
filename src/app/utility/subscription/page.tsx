"use client";

import UtilityBillScreen from "~/components/utility/UtilityBillScreen";

const PROVIDERS = [
    { id: 'Netflix', name: 'Netflix' },
    { id: 'JioHotstar', name: 'JioHotstar' },
    { id: 'SonyLIV', name: 'SonyLIV' },
    { id: 'ZEE5', name: 'ZEE5' },
    { id: 'Amazon Prime Video', name: 'Amazon Prime Video' },
    { id: 'Spotify', name: 'Spotify' },
    { id: 'Apple Music', name: 'Apple Music' },
    { id: 'JioSaavn', name: 'JioSaavn' },
    { id: 'YouTube Premium', name: 'YouTube Premium' },
    { id: 'The Hindu', name: 'The Hindu' },
    { id: 'Mint', name: 'Mint' }
];

export default function Page() {
  return (
    <UtilityBillScreen
      title="Subscription"
      subtitle="Pay for OTT, music, news, and app subscriptions."
      searchPlaceholder="Search OTT, music, news, or app"
      myLabel="My Subscriptions"
      providers={PROVIDERS}
      fields={[
    { key: 'subid', label: 'Mobile / Subscriber ID / Email', placeholder: 'Enter subscriber ID' }
      ]}
      quickAmounts={[149,299,499,1499]}
    />
  );
}
