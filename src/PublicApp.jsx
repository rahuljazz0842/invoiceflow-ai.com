import {
  BellRinging, Briefcase, ChartBar, DeviceMobile, Envelope, FilePdf, GooglePlayLogo, House,
  Question, Receipt, ShieldCheck, DownloadSimple, SquaresFour, Users, Wallet, CaretUpDown,
} from "@phosphor-icons/react";
import { Screenshot } from "./Navigation";
import { Button } from "./components/ui/button";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "./components/ui/accordion";
import { guides } from "./guides";
import { links } from "./links";


const features = [
  { icon: FilePdf, title: "PDF invoices", detail: "Create and share PDF invoices with your clients." },
  { icon: Wallet, title: "Payment tracking", detail: "Record payments and see what’s still outstanding." },
  { icon: BellRinging, title: "Overdue reminders", detail: "Follow up on invoices that are past their due date." },
  { icon: Users, title: "Client management", detail: "Keep client details and invoice history together." },
  { icon: Receipt, title: "Expense tracking", detail: "Log business expenses and attach receipts." },
  { icon: ChartBar, title: "Business analytics", detail: "Compare income and expenses, review collection performance, and find your top clients." },
];

const destinations = {
  "PDF invoices": "invoices", "Payment tracking": "payments", "Overdue reminders": "recovery",
  "Client management": "clients", "Expense tracking": "expenses", "Business analytics": "analytics",
};

const screens = [
  ["dashboard", "Dashboard", "See revenue and outstanding balances at a glance."],
  ["invoices", "Invoice list", "Find invoices and filter by payment status."],
  ["invoice-detail", "Invoice details", "Review amounts due and record payments."],
  ["analytics", "Analytics", "Compare revenue and expenses over time."],
];

const pages = {
  "/": { title: "Invoice maker and payment tracker", crumb: "Overview" },
  "/features": { title: "Workspace features", crumb: "Features" },
  "/screenshots": { title: "InvoiceFlow for Android", crumb: "Screenshots" },
  "/uk": { title: "Invoicing for UK freelancers and agencies", crumb: "UK invoicing" },
  "/faq": { title: "Frequently asked questions", crumb: "FAQ" },
};

const rail = [
  ["/", "Home", House],
  ["/features", "Features", SquaresFour],
  ["/screenshots", "Screenshots", DeviceMobile],
  ["/faq", "FAQ", Question],
];

function Brand() {
  return <a href="/" className="brand"><img src="/images/brand-64.png" alt="" width="30" height="30" />InvoiceFlow</a>;
}



function Home() {
  const quick = [
    ...features.slice(0, 3).map(({ icon, title, detail }) => ({ icon, title, detail, href: `/app/${destinations[title]}` })),
    { icon: GooglePlayLogo, title: "Android app", detail: "Install from Google Play", href: links.androidApp },
  ];
  return <>
    <div className="home-grid">
      <section>
        <h2 className="block-title">Get started</h2>
        <div className="ui-card hero-card">
          <div>
            <h3>Online invoice maker for freelancers and small businesses</h3>
            <p>Create and share PDF invoices, track partial payments, and follow up on overdue balances. Use InvoiceFlow in your browser or on Android.</p>
          </div>
          <div className="hero-art" aria-hidden="true">
            <i className="dot a" /><i className="dot b" />
            <img fetchPriority="high" src="/images/dashboard-preview.jpg" alt="" />
          </div>
          <div className="hero-buttons">
            <Button asChild><a href="/app"><Briefcase size={17} aria-hidden="true" />Open workspace</a></Button>
            <Button asChild variant="lime"><a href={links.androidApp}><DownloadSimple size={17} aria-hidden="true" />Download app</a></Button>
          </div>
        </div>
      </section>
      <section>
        <h2 className="block-title">Quick actions</h2>
        <div className="qa-list">
          {quick.map(({ icon: Icon, title, detail, href, badge }) => <a key={title} href={href} className="ui-card qa-row">
            <span className="tile"><Icon size={22} aria-hidden="true" /></span>
            <span><strong>{title}</strong><span>{detail}</span></span>
            {badge ? <em className="badge">{badge}</em> : <i />}
          </a>)}
        </div>
      </section>
    </div>
    <section className="more-section">
      <h2 className="block-title">More in the workspace</h2>
      <FeatureGrid items={features.slice(3)} />
    </section>
  </>;
}

function FeatureGrid({ items }) {
  return <div className="feature-grid">
    {items.map(({ icon: Icon, title, detail }) => (
      <article key={title} className="ui-card feature-card">
        <div className="icon-tile"><Icon size={22} aria-hidden="true" /></div>
        <h3><a href={`/app/${destinations[title]}`}>{title}</a></h3><p>{detail}</p>
      </article>
    ))}
  </div>;
}

export default function App({ page }) {
  const guide = guides.find(item => page === "/guides/" + item.slug);
  const meta = (guide && { title: guide.title, crumb: guide.section }) || pages[page] || { title: "Page not found", crumb: "Not found" };
  return (
    <div className="site">
      <header className="site-topbar">
        <Brand />
        <a className="topbar-workspace" href="/app">
          <span className="tile"><Briefcase size={20} aria-hidden="true" /></span>
          <span>Workspace</span><small>Sign in</small>
          <CaretUpDown size={16} aria-hidden="true" />
        </a>
        <a className="topbar-icon" href={"mailto:" + links.supportEmail} aria-label="Contact support"><Envelope size={21} /></a>
        <Button asChild className="beta-cta"><a href={links.androidApp}><GooglePlayLogo weight="fill" size={16} aria-hidden="true" /><span>Download app</span></a></Button>
      </header>

      <aside className="site-rail">
        <nav aria-label="Main navigation">
          {rail.map(([href, label, Icon]) => <a key={href} href={href} title={label} aria-label={label}
            aria-current={page === href ? "page" : undefined}><Icon size={22} aria-hidden="true" /></a>)}
        </nav>
        <div className="rail-bottom">
          <a href={links.privacy} title="Privacy Policy" aria-label="Privacy Policy"><ShieldCheck size={22} aria-hidden="true" /></a>
          <a href={"mailto:" + links.supportEmail} title="Contact Support" aria-label="Contact Support"><Envelope size={22} aria-hidden="true" /></a>
        </div>
      </aside>

      <main className="site-panel">
        <div className="page-head">
          <div>
            <h1>{meta.title}</h1>
            <div className="crumbs"><a href="/">Home</a><span aria-hidden="true">/</span><span>{meta.crumb}</span></div>
          </div>
          {page !== "/" && <div className="head-actions"><Button asChild variant="outline"><a href="/app"><Briefcase size={16} aria-hidden="true" />Open workspace</a></Button></div>}
        </div>

        {page === "/" && <Home />}

        {page === "/features" && <section id="features"><FeatureGrid items={features} /></section>}

        {page === "/screenshots" && <section id="screenshots" className="gallery">
          {screens.map(([image, title, detail]) => (
            <figure key={image} className="ui-card shot">
              <Screenshot image={image} title={title} />
              <figcaption><h3>{title}</h3><p>{detail}</p></figcaption>
            </figure>
          ))}
        </section>}

        {page === "/uk" && <section className="home-grid">
          <article className="ui-card guide-article">
            <h2>Keep track of what clients owe you</h2>
            <p>Create itemised PDF invoices, record full or partial payments, and follow up on overdue balances from one workspace.</p>
            <h2>See your outstanding balance at a glance</h2>
            <p>If a client pays £200 towards a £500 invoice, record the payment against that invoice and see the remaining £300 balance.</p>
          </article>
          <article className="ui-card guide-article">
            <h2>UK pilot plan</h2>
            <p className="uk-price"><strong>£9</strong> per month</p>
            <p>Get a 15-minute walkthrough and help setting up your first invoice. Request a demo by email to arrange a time and confirm the plan details.</p>
            <div className="demo-request">
              <Button asChild><a href={"https://mail.google.com/mail/?view=cm&fs=1&to=" + encodeURIComponent(links.supportEmail) + "&su=" + encodeURIComponent("InvoiceFlow UK demo request") + "&body=" + encodeURIComponent("Hi InvoiceFlow,\n\nI'd like to book a demo.\n\nBusiness name:\nPreferred times and time zone:")} target="_blank" rel="noopener noreferrer">Book a demo</a></Button>
              <p>Opens a prefilled request in Gmail. You can also email <a href={"mailto:" + links.supportEmail}>{links.supportEmail}</a> with your business name and preferred times.</p>
            </div>
          </article>
        </section>}

        {page === "/faq" && <section id="faq">
          <Accordion type="single" collapsible className="ui-card faq-accordion">
            <AccordionItem value="android-download">
              <AccordionTrigger>How do I download the Android app?</AccordionTrigger>
              <AccordionContent>Open <a href={links.androidApp}>InvoiceFlow on Google Play</a> and select Install.</AccordionContent>
            </AccordionItem>
            <AccordionItem value="google">
              <AccordionTrigger>How do I sign in with Google?</AccordionTrigger>
              <AccordionContent>Open InvoiceFlow in your browser or the Android app, select <strong>Continue with Google</strong> on the sign-in screen, and choose your Google account.</AccordionContent>
            </AccordionItem>
            <AccordionItem value="support">
              <AccordionTrigger>How do I contact support?</AccordionTrigger>
              <AccordionContent><a href={"mailto:" + links.supportEmail}>Open InvoiceFlow support</a>. For an app issue, include your Android version and a brief description.</AccordionContent>
            </AccordionItem>
          </Accordion>
        </section>}

        {(page === "/" || page === "/features" || guide) && <section className="more-section">
          {guide && <article className="ui-card guide-article">
            <p>{guide.description}</p>
            {guide.steps.map(([heading, body]) => <section key={heading}><h2>{heading}</h2><p>{body}</p></section>)}
            <Button asChild><a href={"/app/" + guide.path}>Open {guide.section}</a></Button>
          </article>}
          <h2 className="block-title">Invoicing guides</h2>
          <div className="feature-grid">{guides.filter(item => item !== guide).map(item =>
            <article key={item.slug} className="ui-card feature-card"><h3><a href={"/guides/" + item.slug}>{item.title}</a></h3><p>{item.description}</p></article>
          )}</div>
        </section>}
        {!guide && !pages[page] && <p className="ui-card" style={{ padding: 24 }}>This page doesn’t exist. <a href="/" style={{ color: "var(--ui-primary)" }}>Go to the home page</a>.</p>}
      </main>

      <footer className="site-footer">
        <nav aria-label="Footer navigation"><a href="/">InvoiceFlow · invoiceflowx.com</a><a href="/uk">UK invoicing</a><a href={links.privacy}>Privacy Policy</a><a href={links.deletion}>Account Deletion</a><a href={"mailto:" + links.supportEmail}>Contact Support</a></nav>
      </footer>
    </div>
  );
}
