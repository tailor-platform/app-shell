import { Navigate, type AppShellPageProps } from "@tailor-platform/app-shell";
import { labels } from "../i18n-labels";
import { paths } from "../routes.generated";

const HomePage = () => <Navigate to={paths.for("/dashboard")} replace />;

HomePage.appShellPageProps = {
  meta: { title: labels.t("navRoot") },
} satisfies AppShellPageProps;

export default HomePage;
