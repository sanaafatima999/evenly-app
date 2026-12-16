import ProfileShell from "~/components/profile/ProfileShell";

export default function HelpPage() {
  return (
    <ProfileShell title="Help & support">
      <div className="profile-panel">
        <h2 className="profile-section-title">Getting help</h2>
        <p className="profile-copy">
          Support chat isn&apos;t connected yet. Each expense page includes the
          breakdown, reminders, and settlement details for that bill.
        </p>
        <p className="profile-fineprint">
          From a bill page you can send reminders to unsettled friends and copy
          your UPI payment link once the owner has added a UPI ID.
        </p>
      </div>
    </ProfileShell>
  );
}
