import { ErrorView } from "@/components/layout/error-view";

// Root 404: ErrorView localizes itself from the requested URL.
export default function NotFound() {
  return <ErrorView status={404} />;
}
