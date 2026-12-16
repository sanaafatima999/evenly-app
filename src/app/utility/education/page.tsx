"use client";

import UtilityBillScreen from "~/components/utility/UtilityBillScreen";

const PROVIDERS = [
    { id: 'School Fees', name: 'School Fees' },
    { id: 'College / University Fees', name: 'College / University Fees' },
    { id: 'Coaching / Institute Fees', name: 'Coaching / Institute Fees' },
    { id: 'Exam Fees', name: 'Exam Fees' },
    { id: 'Hostel Fees', name: 'Hostel Fees' }
];

export default function Page() {
  return (
    <UtilityBillScreen
      title="Education Fees"
      subtitle="Pay school, college, or university fees."
      searchPlaceholder="Search school, college, or university"
      myLabel="My Institutions"
      providers={PROVIDERS}
      fields={[
    { key: 'enroll', label: 'Enrollment / Roll Number', placeholder: 'Enter enrollment number' },
    { key: 'dob', label: 'Date of Birth (DD/MM/YYYY)', placeholder: 'DD/MM/YYYY' }
      ]}
      quickAmounts={[5000,10000,25000,50000]}
    />
  );
}
