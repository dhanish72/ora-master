// import { Link } from "react-router-dom";

// import { OraMark } from "@/components/ui/Brand";

// const CAPABILITIES = [
//   { to: "/services?area=risk-analysis-assessment", label: "Risk Analysis & Assessment" },
//   { to: "/services?area=risk-management-mitigation", label: "Risk Management & Mitigation" },
//   { to: "/services?area=business-strategic-advisory", label: "Business & Strategic Advisory" },
//   { to: "/services?area=templates-frameworks-sops", label: "Templates, Frameworks & SOPs" },
// ];

// const ACCESS = [
//   { to: "/sign-in", label: "Client Portal Sign In" },
//   { to: "/services", label: "Advisory Services" },
//   { to: "/approach", label: "Engagement Approach" },
//   { to: "/contact", label: "Request a Consultation" },
// ];

// export function PublicFooter() {
//   return (
//     <footer className="bg-navy-900 text-navy-100">
//       <div className="ora-container grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-4">
//         <div className="lg:col-span-2">
//           <div className="flex items-center gap-3">
//             {/* <OraMark className="bg-white/10 size-11 text-xs" /> */}
//             <div>
//               <p className="text-base font-semibold tracking-tight text-white">
//                 Omni Risk Advisory
//               </p>
//               <p className="text-xs text-steel-300">
//                 Independent Insight. Unbiased Protection.
//               </p>
//             </div>
//           </div>
//           <p className="mt-5 max-w-sm text-sm leading-relaxed text-navy-200">
//             End-to-end Risk Management, Strategic Advisory, Governance Frameworks and
//             Consulting Operations — independent, unbiased and built around each client.
//           </p>
//           <p className="mt-4 text-sm text-navy-300">
//             <a href="mailto:omniriskadvisory@gmail.com" className="hover:text-white">
//               omniriskadvisory@gmail.com
//             </a>
//             <span className="mx-2 text-navy-500">·</span>
//             <a href="tel:+919967716982" className="hover:text-white">
//               +91 99677 16982
//             </a>
//           </p>
//         </div>

         
     
//           {/* Instagram */}
//           <div className="mt-5">
//             <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-white">
//               Follow Us
//             </h2>

//             <a
//               href="https://www.instagram.com/omniriskadvisory_official?fqnt=MTV1NXVpZmlpamR0OQ=="
//               target="_blank"
//               rel="noopener noreferrer"
//               aria-label="Follow Omni Risk Advisory on Instagram"
//               className="mt-3 inline-flex items-center gap-2 text-sm text-navy-200 transition-colors hover:text-pink-400"
//             >
//               <svg
//                 xmlns="http://www.w3.org/2000/svg"
//                 width="20"
//                 height="20"
//                 viewBox="0 0 24 24"
//                 fill="none"
//                 stroke="currentColor"
//                 strokeWidth="1.8"
//                 strokeLinecap="round"
//                 strokeLinejoin="round"
//                 aria-hidden="true"
//               >
//                 <rect x="2" y="2" width="20" height="20" rx="5" />
//                 <circle cx="12" cy="12" r="4" />
//                 <circle cx="18" cy="6" r="1" fill="currentColor" stroke="none" />
//               </svg>

//               <span>@omniriskadvisory_official</span>
//             </a>
//           </div>
//         </div>
        


//         <FooterColumn title="Capabilities" links={CAPABILITIES} />
//         <FooterColumn title="Client Access" links={ACCESS} />
//       <div>
//       </div>
//       <div className="border-t border-white/10">
//         <div className="ora-container flex flex-col gap-3 py-6 text-xs text-navy-300 sm:flex-row sm:items-center sm:justify-between">
//           <p>© {new Date().getFullYear()} Omni Risk Advisory. All rights reserved.</p>
//           <p>Risk Management · Consulting · Advisory · India</p>
//         </div>
//       </div>
    
      
//     </footer>

//   );
// }

// function FooterColumn({
//   title,
//   links,
// }: {
//   title: string;
//   links: Array<{ to: string; label: string }>;
// }) {
//   return (
//     <div>
//       <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-white">{title}</h2>
//       <ul className="mt-5 space-y-3">
//         {links.map((link) => (
//           <li key={link.label}>
//             <Link to={link.to} className="text-sm text-navy-200 transition-colors hover:text-white">
//               {link.label}
//             </Link>
//           </li>
//         ))}
//       </ul>
//     </div>
//   );
// }








import { Link } from "react-router-dom";

const CAPABILITIES = [
  { to: "/services?area=risk-analysis-assessment", label: "Risk Analysis & Assessment" },
  { to: "/services?area=risk-management-mitigation", label: "Risk Management & Mitigation" },
  { to: "/services?area=business-strategic-advisory", label: "Business & Strategic Advisory" },
  { to: "/services?area=templates-frameworks-sops", label: "Templates, Frameworks & SOPs" },
];

const ACCESS = [
  { to: "/sign-in", label: "Client Portal Sign In" },
  { to: "/services", label: "Advisory Services" },
  { to: "/approach", label: "Engagement Approach" },
  { to: "/contact", label: "Request a Consultation" },
];

export function PublicFooter() {
  return (
    <footer className="bg-navy-900 text-navy-100">
      <div className="ora-container grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-4">

        {/* Company Information */}
        <div className="lg:col-span-2">
          <div className="flex items-center gap-3">
            <div>
              <p className="text-base font-semibold tracking-tight text-white">
                Omni Risk Advisory
              </p>
              <p className="text-xs text-steel-300">
                Independent Insight. Unbiased Protection.
              </p>
            </div>
          </div>

          <p className="mt-5 max-w-sm text-sm leading-relaxed text-navy-200">
            End-to-end Risk Management, Strategic Advisory, Governance
            Frameworks and Consulting Operations — independent, unbiased
            and built around each client.
          </p>

          {/* Contact Information */}
          <p className="mt-4 text-sm text-navy-300">
            <a
              href="mailto:omniriskadvisory@gmail.com"
              className="transition-colors hover:text-white"
            >
              omniriskadvisory@gmail.com
            </a>

            <span className="mx-2 text-navy-500">·</span>

            <a
              href="tel:+919967716982"
              className="transition-colors hover:text-white"
            >
              +91 99677 16982
            </a>
          </p>

          {/* Instagram */}
          <div className="mt-5">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-white">
              Follow Us
            </h2>

            <a
              href="https://www.instagram.com/omniriskadvisory_official?fqnt=MTV1NXVpZmlpamR0OQ=="
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Follow Omni Risk Advisory on Instagram"
              className="mt-3 inline-flex items-center gap-2 text-sm text-navy-200 transition-colors hover:text-pink-400"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="2" y="2" width="20" height="20" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="18" cy="6" r="1" fill="currentColor" stroke="none" />
              </svg>

              <span>@omniriskadvisory_official</span>
            </a>
          </div>
        </div>

        {/* Capabilities */}
        <FooterColumn
          title="Capabilities"
          links={CAPABILITIES}
        />

        {/* Client Access */}
        <FooterColumn
          title="Client Access"
          links={ACCESS}
        />

      </div>

      {/* Copyright */}
      <div className="border-t border-white/10">
        <div className="ora-container flex flex-col gap-3 py-6 text-xs text-navy-300 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} Omni Risk Advisory. All rights reserved.
          </p>

          <p>
            Risk Management · Consulting · Advisory · India
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: Array<{ to: string; label: string }>;
}) {
  return (
    <div>
      <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-white">
        {title}
      </h2>

      <ul className="mt-5 space-y-3">
        {links.map((link) => (
          <li key={link.label}>
            <Link
              to={link.to}
              className="text-sm text-navy-200 transition-colors hover:text-white"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}








