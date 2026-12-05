import { Construction } from "lucide-react";
import { EmptyState } from "../components/ui/states";

/**
 * Placeholder for admin sections linked from the sidebar whose page has not
 * been built yet, so the owner never lands on a blank screen.
 */
export default function NotBuilt() {
  return (
    <EmptyState
      icon={Construction}
      title="This section is coming soon"
      description="The API for it is ready; the admin page has not been built yet."
    />
  );
}
