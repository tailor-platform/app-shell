import { Layout } from "@tailor-platform/app-shell";

const HomePage = () => {
  return (
    <Layout className="px-4 md:px-8">
      <Layout.Header title="app-shell docs" />
      <Layout.Column>
        <p className="max-w-2xl leading-relaxed">
          Browse components, patterns, and concepts from the sidebar. On pages with live examples,
          use the Example pane to try them and read their code.
        </p>
      </Layout.Column>
    </Layout>
  );
};

export default HomePage;
