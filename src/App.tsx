import { Suspense, lazy, type ComponentType } from "react";
import { HashRouter, Route, Routes } from "react-router-dom";
import { RequireAuth } from "@/context/AuthContext";
import { ErrorBoundary } from "@/components/shell/ErrorBoundary";
import { MarketingLayout } from "@/layouts/MarketingLayout";
import { AppLayout } from "@/layouts/AppLayout";
import { Skeleton } from "@/components/ui/misc";

/** Lazy-load a named export so every route is code-split. */
const lz = <K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) => lazy(() => load().then((m) => ({ default: m[name] })));

const Home = lazy(() => import("@/pages/marketing/Home"));
const Pricing = lazy(() => import("@/pages/marketing/Pricing"));
const DesignSystem = lazy(() => import("@/pages/marketing/DesignSystem"));
const Features = lz(() => import("@/pages/marketing/Features"), "Features");
const FeatureDetail = lz(() => import("@/pages/marketing/Features"), "FeatureDetail");
const Templates = lz(() => import("@/pages/marketing/Templates"), "Templates");
const TemplateDetail = lz(() => import("@/pages/marketing/Templates"), "TemplateDetail");
const Blog = lz(() => import("@/pages/marketing/Blog"), "Blog");
const BlogArticle = lz(() => import("@/pages/marketing/Blog"), "BlogArticle");
const About = lz(() => import("@/pages/marketing/Company"), "About");
const Careers = lz(() => import("@/pages/marketing/Company"), "Careers");
const Press = lz(() => import("@/pages/marketing/Company"), "Press");
const Contact = lz(() => import("@/pages/marketing/Company"), "Contact");
const HelpHome = lz(() => import("@/pages/marketing/Help"), "HelpHome");
const HelpCategoryPage = lz(() => import("@/pages/marketing/Help"), "HelpCategoryPage");
const HelpArticlePage = lz(() => import("@/pages/marketing/Help"), "HelpArticlePage");
const Faq = lz(() => import("@/pages/marketing/Help"), "Faq");
const Changelog = lz(() => import("@/pages/marketing/Updates"), "Changelog");
const Roadmap = lz(() => import("@/pages/marketing/Updates"), "Roadmap");
const Status = lz(() => import("@/pages/marketing/Updates"), "Status");
const Community = lz(() => import("@/pages/marketing/Updates"), "Community");
const Creators = lz(() => import("@/pages/marketing/Programs"), "Creators");
const Affiliates = lz(() => import("@/pages/marketing/Programs"), "Affiliates");
const Enterprise = lz(() => import("@/pages/marketing/Programs"), "Enterprise");
const Legal = lz(() => import("@/pages/marketing/Misc"), "Legal");
const DownloadPage = lz(() => import("@/pages/marketing/Misc"), "DownloadPage");
const SharePage = lz(() => import("@/pages/marketing/Misc"), "SharePage");
const NotFound = lz(() => import("@/pages/Errors"), "NotFound");
const ServerError = lz(() => import("@/pages/Errors"), "ServerError");
const Maintenance = lz(() => import("@/pages/Errors"), "Maintenance");

const Login = lz(() => import("@/pages/auth/Auth"), "Login");
const Signup = lz(() => import("@/pages/auth/Auth"), "Signup");
const ForgotPassword = lz(() => import("@/pages/auth/Auth"), "ForgotPassword");
const ResetPassword = lz(() => import("@/pages/auth/Auth"), "ResetPassword");
const VerifyEmail = lz(() => import("@/pages/auth/Auth"), "VerifyEmail");
const Onboarding = lazy(() => import("@/pages/auth/Onboarding"));

const Dashboard = lazy(() => import("@/pages/app/Dashboard"));
const Projects = lazy(() => import("@/pages/app/Projects"));
const Assets = lz(() => import("@/pages/app/Library"), "Assets");
const BrandKitPage = lz(() => import("@/pages/app/Library"), "BrandKitPage");
const SavedTemplates = lz(() => import("@/pages/app/Library"), "SavedTemplates");
const Schedule = lz(() => import("@/pages/app/Planning"), "Schedule");
const Analytics = lz(() => import("@/pages/app/Planning"), "Analytics");
const Team = lz(() => import("@/pages/app/Planning"), "Team");
const SettingsLayout = lz(() => import("@/pages/app/Settings"), "SettingsLayout");
const ProfileSettings = lz(() => import("@/pages/app/Settings"), "ProfileSettings");
const AccountSettings = lz(() => import("@/pages/app/Settings"), "AccountSettings");
const BillingSettings = lz(() => import("@/pages/app/Settings"), "BillingSettings");
const NotificationSettings = lz(() => import("@/pages/app/Settings"), "NotificationSettings");
const IntegrationSettings = lz(() => import("@/pages/app/Settings"), "IntegrationSettings");
const ApiKeySettings = lz(() => import("@/pages/app/Settings"), "ApiKeySettings");
const EditorPage = lazy(() => import("@/pages/app/EditorPage"));

const AdminLayout = lz(() => import("@/pages/admin/Admin"), "AdminLayout");
const AdminOverview = lz(() => import("@/pages/admin/Admin"), "AdminOverview");
const AdminUsers = lz(() => import("@/pages/admin/Admin"), "AdminUsers");
const AdminTemplates = lz(() => import("@/pages/admin/Admin"), "AdminTemplates");
const AdminBlog = lz(() => import("@/pages/admin/Admin"), "AdminBlog");
const AdminSupport = lz(() => import("@/pages/admin/Admin"), "AdminSupport");

const Fallback = () => (
  <div className="mx-auto max-w-5xl space-y-4 p-10" role="status" aria-label="Loading">
    <Skeleton className="h-10 w-72" />
    <Skeleton className="h-72 w-full" />
  </div>
);

export default function App() {
  return (
    <HashRouter>
      <ErrorBoundary>
        <Suspense fallback={<Fallback />}>
          <Routes>
            <Route element={<MarketingLayout />}>
              <Route index element={<Home />} />
              <Route path="features" element={<Features />} />
              <Route path="features/:slug" element={<FeatureDetail />} />
              <Route path="templates" element={<Templates />} />
              <Route path="templates/:slug" element={<TemplateDetail />} />
              <Route path="pricing" element={<Pricing />} />
              <Route path="download" element={<DownloadPage />} />
              <Route path="blog" element={<Blog />} />
              <Route path="blog/:slug" element={<BlogArticle />} />
              <Route path="about" element={<About />} />
              <Route path="careers" element={<Careers />} />
              <Route path="press" element={<Press />} />
              <Route path="contact" element={<Contact />} />
              <Route path="help" element={<HelpHome />} />
              <Route path="help/:category" element={<HelpCategoryPage />} />
              <Route path="help/:category/:article" element={<HelpArticlePage />} />
              <Route path="faq" element={<Faq />} />
              <Route path="changelog" element={<Changelog />} />
              <Route path="roadmap" element={<Roadmap />} />
              <Route path="community" element={<Community />} />
              <Route path="creators" element={<Creators />} />
              <Route path="affiliates" element={<Affiliates />} />
              <Route path="enterprise" element={<Enterprise />} />
              <Route path="status" element={<Status />} />
              <Route path="legal/:slug" element={<Legal />} />
              <Route path="design-system" element={<DesignSystem />} />
              <Route path="s/:id" element={<SharePage />} />
              <Route path="500" element={<ServerError />} />
              <Route path="maintenance" element={<Maintenance />} />
              <Route path="*" element={<NotFound />} />
            </Route>

            <Route path="login" element={<Login />} />
            <Route path="signup" element={<Signup />} />
            <Route path="forgot-password" element={<ForgotPassword />} />
            <Route path="reset-password" element={<ResetPassword />} />
            <Route path="verify-email" element={<VerifyEmail />} />
            <Route path="onboarding" element={<RequireAuth><Onboarding /></RequireAuth>} />

            <Route path="app/editor/:projectId" element={<RequireAuth><EditorPage /></RequireAuth>} />
            <Route path="app" element={<RequireAuth><AppLayout /></RequireAuth>}>
              <Route index element={<Dashboard />} />
              <Route path="projects" element={<Projects />} />
              <Route path="assets" element={<Assets />} />
              <Route path="brand-kit" element={<BrandKitPage />} />
              <Route path="templates/saved" element={<SavedTemplates />} />
              <Route path="schedule" element={<Schedule />} />
              <Route path="analytics" element={<Analytics />} />
              <Route path="team" element={<Team />} />
              <Route path="settings" element={<SettingsLayout />}>
                <Route index element={<ProfileSettings />} />
                <Route path="profile" element={<ProfileSettings />} />
                <Route path="account" element={<AccountSettings />} />
                <Route path="billing" element={<BillingSettings />} />
                <Route path="notifications" element={<NotificationSettings />} />
                <Route path="integrations" element={<IntegrationSettings />} />
                <Route path="api-keys" element={<ApiKeySettings />} />
              </Route>
            </Route>

            <Route path="admin" element={<RequireAuth admin><AdminLayout /></RequireAuth>}>
              <Route index element={<AdminOverview />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="templates" element={<AdminTemplates />} />
              <Route path="blog" element={<AdminBlog />} />
              <Route path="support" element={<AdminSupport />} />
            </Route>
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </HashRouter>
  );
}
