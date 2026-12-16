import ProfileShell from "~/components/profile/ProfileShell";

export default function SecurityPage() {
  return (
    <ProfileShell title="Security">
      <div className="profile-panel">
        <h2 className="profile-section-title">Account protection</h2>
        <p className="profile-copy">
          Your Evenly account is protected by your email and password sign-in.
          Password changes and two-factor setup aren&apos;t available in the app
          yet.
        </p>
        <p className="profile-fineprint">
          Never share your Evenly password or one-time codes with anyone.
        </p>
      </div>
    </ProfileShell>
  );
}
