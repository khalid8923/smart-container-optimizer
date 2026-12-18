import { OptimizationProvider } from "@/components/providers/OptimizationProvider";
import { AppShell } from "@/components/layout/AppShell";

export default function HomePage() {
  return (
    <OptimizationProvider>
      <AppShell />
    </OptimizationProvider>
  );
}
