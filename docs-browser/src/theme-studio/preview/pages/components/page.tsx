import { Layout } from "@tailor-platform/app-shell";
import { AlertsSection, BadgesSection, ButtonsSection } from "./actions-section.tsx";
import { TextFieldsSection } from "./forms-section.tsx";
import { DatesSection, NavigationSection } from "./misc-section.tsx";
import { OverlaysSection } from "./overlays-section.tsx";
import { SelectsSection } from "./selects-section.tsx";

const ComponentsPage = () => (
  <Layout>
    <Layout.Header title="Components" />
    <Layout.Column>
      <div className="grid grid-cols-1 items-start gap-4 min-[1100px]:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-4">
          <ButtonsSection />
          <TextFieldsSection />
          <DatesSection />
          <OverlaysSection />
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <BadgesSection />
          <AlertsSection />
          <SelectsSection />
          <NavigationSection />
        </div>
      </div>
    </Layout.Column>
  </Layout>
);

export default ComponentsPage;
