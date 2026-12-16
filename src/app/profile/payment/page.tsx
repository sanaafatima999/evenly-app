import ProfileShell from "~/components/profile/ProfileShell";
import PaymentMethodForm from "~/components/profile/PaymentMethodForm";

export default function PaymentMethodPage() {
  return (
    <ProfileShell title="Payment method">
      <PaymentMethodForm />
    </ProfileShell>
  );
}
