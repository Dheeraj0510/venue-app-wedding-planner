import VenueWizard from "../../../../components/owner/VenueWizard";

export default async function EditVenuePage({ params }) {
  const { id } = await params;
  return <VenueWizard initialVenueId={id} />;
}
