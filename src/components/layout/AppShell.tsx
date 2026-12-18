import { Header } from "./Header";
import { Footer } from "./Footer";
import { Hero } from "@/components/hero/Hero";
import { OptimizerSection } from "@/components/calculator/OptimizerSection";
import { ResultsSection } from "@/components/optimization/ResultsSection";
import { ComparisonSection } from "@/components/charts/ComparisonSection";
import { MathematicsSection } from "@/components/mathematics/MathematicsSection";
import { ConclusionSection } from "@/components/conclusion/ConclusionSection";
import { PrintReport } from "@/components/print/PrintReport";
import { Toast } from "@/components/ui/Toast";

export function AppShell() {
  return (
    <>
      <a href="#optimizer" className="skip-link">
        Skip to optimizer
      </a>
      <div className="app-shell">
        <Header />
        <main id="main-content">
          <Hero />
          <OptimizerSection />
          <ResultsSection />
          <ComparisonSection />
          <MathematicsSection />
          <ConclusionSection />
        </main>
        <Footer />
      </div>
      <PrintReport />
      <Toast />
    </>
  );
}
