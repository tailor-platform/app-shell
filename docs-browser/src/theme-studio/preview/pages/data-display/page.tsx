import { Grid, Layout, Text, type AppShellPageProps } from "@tailor-platform/app-shell";
import { LayoutGrid } from "lucide-react";
import type { ReactNode } from "react";
import { ActivitySection, CardsSection, DetailSection, MetricsSection } from "./cards.tsx";
import { BadgeListCard, ItemListCard, TimelineCard, ToolbarCard, TreeCard } from "./lists.tsx";
import { StatusRolesSection, SurfacesSection } from "./surfaces.tsx";
import { OrdersTable } from "./table.tsx";
import { TypographySection } from "./typography.tsx";

const Section = ({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: ReactNode;
}) => (
  <section className="flex flex-col gap-3">
    <div>
      <Text.h2 variant="heading-md">{title}</Text.h2>
      {note ? (
        <Text.p variant="body-sm" className="text-muted-foreground">
          {note}
        </Text.p>
      ) : null}
    </div>
    {children}
  </section>
);

const DataDisplayPage = () => (
  <Layout>
    <Layout.Header title="Data display" />
    <Layout.Column className="gap-8">
      <Section
        title="Typography"
        note="All Text roles, plus text on card, muted and primary surfaces."
      >
        <TypographySection />
      </Section>
      <Section title="Cards" note="Card, header, divider and nested muted block.">
        <CardsSection />
      </Section>
      <Section title="Metrics" note="MetricCard with up, down, neutral and no trend.">
        <MetricsSection />
      </Section>
      <Section
        title="Detail and progress"
        note="DescriptionCard field types and DocumentProgressCard colours."
      >
        <DetailSection />
      </Section>
      <Section title="Activity">
        <ActivitySection />
      </Section>
      <Section title="Table">
        <OrdersTable />
      </Section>
      <Section title="Lists and structure" note="ItemList, Badge set, Tree, Toolbar and Timeline.">
        <div className="flex flex-col gap-4">
          <Grid columns={{ initial: 1, lg: 2 }} gap={4}>
            <div className="flex flex-col gap-4">
              <ItemListCard />
              <BadgeListCard />
            </div>
            <TreeCard />
          </Grid>
          <ToolbarCard />
          <TimelineCard />
        </div>
      </Section>
      <Section
        title="Surfaces"
        note="Token surfaces with foreground and muted-foreground text on a 1px border."
      >
        <SurfacesSection />
      </Section>
      <Section
        title="Status roles"
        note="Eight roles per status. Text on surface, contrast on solid."
      >
        <StatusRolesSection />
      </Section>
    </Layout.Column>
  </Layout>
);

DataDisplayPage.appShellPageProps = {
  meta: { title: "Data display", icon: <LayoutGrid size={16} /> },
} satisfies AppShellPageProps;

export default DataDisplayPage;
