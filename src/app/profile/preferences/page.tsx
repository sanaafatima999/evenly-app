import ProfileShell from "~/components/profile/ProfileShell";

const PREFERENCES = [
  "Biometrics and screen lock",
  "App passcode",
  "Blocked accounts",
  "Languages",
  "Bills and notifications",
  "Permissions",
  "Reminders",
  "Theme",
];

export default function PreferencesPage() {
  return (
    <ProfileShell title="Preferences">
      <div className="profile-panel">
        <h2 className="profile-section-title">Device-level preferences</h2>
        <p className="profile-copy">
          These follow your device settings today.
        </p>
        <div className="preference-tabs">
          {PREFERENCES.map((label) => (
            <span key={label} className="pref-tab">
              {label}
            </span>
          ))}
        </div>
        <p className="profile-fineprint">
          In-app toggles for these aren&apos;t connected yet — manage them from
          your device settings until they are.
        </p>
      </div>
    </ProfileShell>
  );
}
