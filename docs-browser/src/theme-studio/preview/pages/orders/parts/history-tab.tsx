import { ActivityCard } from "@tailor-platform/app-shell";
import { HISTORY } from "../data";

// The audit trail, newest first. AppShell's own Timeline is a schedule chart,
// so the vertical history list is ActivityCard.
export const HistoryTab = () => (
  <ActivityCard title="Order history" items={HISTORY} groupBy="day" maxVisible={8} />
);
