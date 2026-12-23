import { Layout, Text, type AppShellPageProps } from "@tailor-platform/app-shell";

const HomePage = () => (
  <Layout>
    <Layout.Header title="Home" />
    <Layout.Column>
      <Text.p>Preview home. Scenes are in the sidebar.</Text.p>
    </Layout.Column>
  </Layout>
);

HomePage.appShellPageProps = { meta: { title: "Home" } } satisfies AppShellPageProps;

export default HomePage;
