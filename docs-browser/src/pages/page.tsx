import { Layout } from "@tailor-platform/app-shell";

const HomePage = () => {
  return (
    <Layout className="px-4 md:px-8">
      <Layout.Header title="app-shell docs" />
      <Layout.Column>
        <p className="max-w-2xl leading-relaxed">
          Browse components, patterns, and concepts from the sidebar. Try live examples and read
          their code right where they appear in the documentation.
        </p>
      </Layout.Column>
    </Layout>
  );
};

export default HomePage;
