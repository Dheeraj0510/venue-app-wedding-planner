import OwnerShell from "../../../components/owner/OwnerShell";
import EnquiriesInbox from "../../../components/owner/EnquiriesInbox";

export default function OwnerEnquiriesPage() {
  return (
    <OwnerShell backHref="/owner" backLabel="Owner Studio">
      <EnquiriesInbox />
    </OwnerShell>
  );
}
