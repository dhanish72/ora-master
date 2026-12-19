import { Navigate, Route, Routes } from "react-router-dom";

import { AdminShell, type AdminNavGroup } from "@/components/layout/AdminShell";
import { AppShell, type NavItem } from "@/components/layout/AppShell";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { RequireClient, RequireStaff } from "@/features/auth/guards";
import { AboutPage } from "@/pages/AboutPage";
import { ApproachPage } from "@/pages/ApproachPage";
import { ContactPage } from "@/pages/ContactPage";
import { HomePage } from "@/pages/HomePage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { ServicesPage } from "@/pages/ServicesPage";
import { SharedReportPage } from "@/pages/SharedReportPage";
import { SignInPage } from "@/pages/SignInPage";
import { AdminOrganisations, AdminUsers } from "@/pages/admin/AdminAccounts";
import {
  AdminPracticeAreas,
  AdminServiceMilestones,
  AdminServices,
} from "@/pages/admin/AdminCatalog";
import {
  AdminContracts,
  AdminEngagements,
  AdminInvoices,
  AdminMilestones,
} from "@/pages/admin/AdminDelivery";
import { AdminOverview } from "@/pages/admin/AdminOverview";
import { AdminPartners } from "@/pages/admin/AdminPartners";
import { AdminConsultations, AdminLeads, AdminProposals } from "@/pages/admin/AdminPipeline";
import { AdminReports } from "@/pages/admin/AdminReports";
import { OpsClients } from "@/pages/ops/OpsClients";
import { OpsDelivery } from "@/pages/ops/OpsDelivery";
import { OpsLeads } from "@/pages/ops/OpsLeads";
import { OpsOverview } from "@/pages/ops/OpsOverview";
import { OpsPipeline } from "@/pages/ops/OpsPipeline";
import { OpsReports } from "@/pages/ops/OpsReports";
import { OpsServices } from "@/pages/ops/OpsServices";
import { PortalConsultations } from "@/pages/portal/PortalConsultations";
import { PortalContracts } from "@/pages/portal/PortalContracts";
import { PortalDashboard } from "@/pages/portal/PortalDashboard";
import { PortalEngagements } from "@/pages/portal/PortalEngagements";
import { PortalInvoices } from "@/pages/portal/PortalInvoices";
import { PortalProposals } from "@/pages/portal/PortalProposals";
import { PortalReports } from "@/pages/portal/PortalReports";

const PORTAL_NAV: NavItem[] = [
  { to: "/portal", label: "Overview", end: true },
  { to: "/portal/consultations", label: "Consultations" },
  { to: "/portal/proposals", label: "Proposals" },
  { to: "/portal/contracts", label: "Contracts" },
  { to: "/portal/engagements", label: "Engagements" },
  { to: "/portal/payments", label: "Payments" },
  { to: "/portal/reports", label: "Reports" },
];

const OPS_NAV: NavItem[] = [
  { to: "/ops", label: "Overview", end: true },
  { to: "/ops/services", label: "Service Setup" },
  { to: "/ops/leads", label: "Leads" },
  { to: "/ops/pipeline", label: "Consultations & Proposals" },
  { to: "/ops/engagements", label: "Engagements" },
  { to: "/ops/reports", label: "Reports" },
  { to: "/ops/clients", label: "Clients" },
];

const ADMIN_NAV: AdminNavGroup[] = [
  { label: "Console", items: [{ to: "/admin", label: "Overview", end: true }] },
  {
    label: "Catalogue",
    items: [
      { to: "/admin/practice-areas", label: "Practice areas", managerOnly: true },
      { to: "/admin/services", label: "Services", managerOnly: true },
      { to: "/admin/service-milestones", label: "Template milestones", managerOnly: true },
    ],
  },
  {
    label: "Pipeline",
    items: [
      { to: "/admin/leads", label: "Leads" },
      { to: "/admin/consultations", label: "Consultations" },
      { to: "/admin/proposals", label: "Proposals" },
    ],
  },
  {
    label: "Delivery",
    items: [
      { to: "/admin/contracts", label: "Contracts" },
      { to: "/admin/engagements", label: "Engagements" },
      { to: "/admin/milestones", label: "Milestones" },
      { to: "/admin/invoices", label: "Invoices" },
    ],
  },
  { label: "Knowledge", items: [{ to: "/admin/reports", label: "Reports" }] },
  {
    label: "Marketing",
    items: [{ to: "/admin/partners", label: "Partners", managerOnly: true }],
  },
  {
    label: "Accounts",
    items: [
      { to: "/admin/organisations", label: "Organisations", managerOnly: true },
      { to: "/admin/users", label: "Users", managerOnly: true },
    ],
  },
];

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="services" element={<ServicesPage />} />
        <Route path="approach" element={<ApproachPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route path="/sign-in" element={<SignInPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/shared-report/:token" element={<SharedReportPage />} />

      <Route element={<RequireClient />}>
        <Route
          path="/portal"
          element={
            <AppShell
              navItems={PORTAL_NAV}
              workspaceLabel="Client Company Workspace"
              workspaceNote="Visible only to your organisation"
            />
          }
        >
          <Route index element={<PortalDashboard />} />
          <Route path="consultations" element={<PortalConsultations />} />
          <Route path="proposals" element={<PortalProposals />} />
          <Route path="contracts" element={<PortalContracts />} />
          <Route path="engagements" element={<PortalEngagements />} />
          <Route path="payments" element={<PortalInvoices />} />
          <Route path="reports" element={<PortalReports />} />
          <Route path="*" element={<Navigate to="/portal" replace />} />
        </Route>
      </Route>

      <Route element={<RequireStaff />}>
        <Route
          path="/ops"
          element={
            <AppShell
              navItems={OPS_NAV}
              workspaceLabel="ORA Internal Operations Console"
              workspaceNote="For ORA managers and consultants"
            />
          }
        >
          <Route index element={<OpsOverview />} />
          <Route path="services" element={<OpsServices />} />
          <Route path="leads" element={<OpsLeads />} />
          <Route path="pipeline" element={<OpsPipeline />} />
          <Route path="engagements" element={<OpsDelivery />} />
          <Route path="reports" element={<OpsReports />} />
          <Route path="clients" element={<OpsClients />} />
          <Route path="*" element={<Navigate to="/ops" replace />} />
        </Route>

        <Route path="/admin" element={<AdminShell groups={ADMIN_NAV} />}>
          <Route index element={<AdminOverview />} />
          <Route path="practice-areas" element={<AdminPracticeAreas />} />
          <Route path="services" element={<AdminServices />} />
          <Route path="service-milestones" element={<AdminServiceMilestones />} />
          <Route path="leads" element={<AdminLeads />} />
          <Route path="consultations" element={<AdminConsultations />} />
          <Route path="proposals" element={<AdminProposals />} />
          <Route path="contracts" element={<AdminContracts />} />
          <Route path="engagements" element={<AdminEngagements />} />
          <Route path="milestones" element={<AdminMilestones />} />
          <Route path="invoices" element={<AdminInvoices />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="partners" element={<AdminPartners />} />
          <Route path="organisations" element={<AdminOrganisations />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Route>
    </Routes>
  );
}



// import { useEffect, useState } from "react";
// import Header from "@components//Header";
// import FooterBrand from "@/components/layout/FooterBrand";
// import logo from "./assets/ora-logo.jpeg";
// const API = "http://127.0.0.1:8000/api/site/";

// export default function App() {
//   const [info, setInfo] = useState(null);

//   useEffect(() => {
//     fetch(API).then((r) => r.json()).then(setInfo).catch(console.error);
//   }, []);

//   return (
//     <>
//       <Header name={info?.name || "Omni Risk Advisory"} />
//       <section className="logo-hero">
//         <img src={logo} alt="Omni Risk Advisory – Data, Insights, Wisdom, Protection." />
//       </section>
//       {info && <FooterBrand info={info} />}
//     </>
//   );
// }



