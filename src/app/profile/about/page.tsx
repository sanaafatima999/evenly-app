import ProfileShell from "~/components/profile/ProfileShell";

export default function AboutPage() {
  return (
    <ProfileShell title="About">
      <div className="profile-panel">
        <h2 className="profile-section-title">
          Shared expenses, settled fairly
        </h2>
        <p className="profile-copy">
          Evenly keeps shared expenses fair — split bills, track who owes whom,
          and settle with a verified UPI payment when a provider confirms it.
        </p>
        <p className="profile-fineprint">
          No balances are invented and no payment is marked complete until a
          provider or webhook confirms it.
        </p>
      </div>
    </ProfileShell>
  );
}
