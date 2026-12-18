// Development-only preview of the Phase 8B design system. Served at /design-system
// and excluded from production builds (see App.jsx). Shows only static sample content.
import { useState } from "react";
import {
  Avatar,
  Badge,
  BrandLoader,
  Button,
  ChipGroup,
  EmptyState,
  ExpiryPill,
  GlassCard,
  ICON_NAMES,
  Icon,
  Logo,
  LogoMark,
  Modal,
  ProduceIllustration,
  SearchField,
  SectionHeader,
  Skeleton,
  StatTile,
  TextField,
} from "../components/ui";
import { BREAKPOINTS } from "../styles/breakpoints";
import "./DesignSystemPreview.css";

const SWATCHES = [
  ["Primary green", "--sl-green-600", "#388E3C"],
  ["Action green", "--sl-green-700", "#2E7D32"],
  ["Forest green", "--sl-forest", "#183D2B"],
  ["Fresh green", "--sl-green-300", "#81C784"],
  ["Soft sage", "--sl-sage", "#DDEBD5"],
  ["Cream green", "--sl-cream", "#F5F8F0"],
  ["White", "--sl-white", "#FFFFFF"],
  ["Warning amber", "--sl-amber", "#F5B942"],
  ["Expired red", "--sl-red", "#E45858"],
];

const CATEGORIES = [
  { value: "all", label: "All items", count: 24 },
  { value: "veg", label: "Vegetables", count: 6 },
  { value: "fruit", label: "Fruits", count: 5 },
  { value: "dairy", label: "Dairy", count: 3 },
];

const PERIODS = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

function Section({ id, title, children }) {
  return (
    <section className="ds-section" aria-labelledby={id}>
      <h2 id={id} className="ds-section__title">
        {title}
      </h2>
      {children}
    </section>
  );
}

function DesignSystemPreview() {
  const [category, setCategory] = useState("all");
  const [period, setPeriod] = useState("week");
  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [email, setEmail] = useState("");

  return (
    <main className="ds-page ui-container">
      <header className="ds-hero">
        <Logo size={52} tagline="Smart Food Management" />
        <h1>Design system preview</h1>
        <p className="ds-lead">
          Phase 8B tokens and reusable components. Development only: this page is not part of the production build and
          shows sample content, not your pantry.
        </p>
      </header>

      <Section id="ds-colour" title="Colour palette">
        <ul className="ds-swatches">
          {SWATCHES.map(([name, token, hex]) => (
            <li key={token} className="ds-swatch">
              <span className="ds-swatch__chip" style={{ background: `var(${token})` }} />
              <strong>{name}</strong>
              <code>{token}</code>
              <span>{hex}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="ds-glass" title="Glass surfaces">
        <p className="ds-note">The leaves and colour blobs behind each card show the transparency and blur.</p>
        <div className="ds-glass-stage">
          <span className="ds-blob ds-blob--a" aria-hidden="true" />
          <span className="ds-blob ds-blob--b" aria-hidden="true" />
          <div className="ui-grid" style={{ "--ui-min": "13rem" }}>
            <GlassCard variant="subtle">
              <h3>Subtle</h3>
              <p>66% white, 12px blur.</p>
            </GlassCard>
            <GlassCard>
              <h3>Default</h3>
              <p>72% white, 16px blur.</p>
            </GlassCard>
            <GlassCard variant="strong">
              <h3>Strong</h3>
              <p>86% white, 24px blur.</p>
            </GlassCard>
            <GlassCard variant="flat">
              <h3>Flat</h3>
              <p>No blur, for use over live video.</p>
            </GlassCard>
            <GlassCard interactive tabIndex={0}>
              <h3>Interactive</h3>
              <p>Lifts on hover.</p>
            </GlassCard>
          </div>
        </div>
      </Section>

      <Section id="ds-type" title="Typography">
        <GlassCard className="ds-type">
          <p className="ds-type__meta">Plus Jakarta Sans, self-hosted (SIL OFL 1.1)</p>
          <h1>Heading 1 - Eat well, waste less</h1>
          <h2>Heading 2 - Your pantry at a glance</h2>
          <h3>Heading 3 - Expiring soon</h3>
          <h4>Heading 4 - Quick actions</h4>
          <p>
            Body text. Track your food, reduce waste and make the most of what you have. <a href="#ds-type">A link</a> and{" "}
            <strong>bold text</strong> and <code>inline code</code>.
          </p>
          <p className="ds-muted">Muted text for secondary information and captions.</p>
        </GlassCard>
      </Section>

      <Section id="ds-buttons" title="Buttons">
        <GlassCard>
          <div className="ds-row">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Danger</Button>
            <Button variant="icon" icon="plus" aria-label="Add item" />
            <Button variant="icon" icon="bell" aria-label="Notifications" />
          </div>
          <div className="ds-row">
            <Button icon="scan">With icon</Button>
            <Button iconEnd="arrow-right">Get started</Button>
            <Button size="sm">Small</Button>
            <Button size="lg">Large</Button>
            <Button loading>Saving</Button>
            <Button disabled>Disabled</Button>
          </div>
          <Button fullWidth icon="plus">
            Add to My Pantry (full width)
          </Button>
        </GlassCard>
      </Section>

      <Section id="ds-status" title="Badges and expiry pills">
        <GlassCard>
          <div className="ds-row">
            <Badge>Neutral</Badge>
            <Badge tone="success" icon="check">
              Success
            </Badge>
            <Badge tone="warning" icon="alert">
              Warning
            </Badge>
            <Badge tone="danger" icon="x">
              Danger
            </Badge>
            <Badge tone="info" icon="info">
              Info
            </Badge>
          </div>
          <div className="ds-row">
            <ExpiryPill status="Safe" />
            <ExpiryPill status="Watch" />
            <ExpiryPill status="Expiring Soon" />
            <ExpiryPill status="Use Soon">Expires tomorrow</ExpiryPill>
            <ExpiryPill status="Expired" />
            <ExpiryPill status="Not specified" />
          </div>
        </GlassCard>
      </Section>

      <Section id="ds-stats" title="Stat tiles and section headers">
        <div className="ui-grid" style={{ "--ui-min": "14rem" }}>
          <StatTile icon="pantry" label="Total items" value={36} />
          <StatTile icon="hourglass" label="Use first" value={5} unit="items" tone="warning" hint={<ExpiryPill status="Use Soon">Expiring soon</ExpiryPill>} />
          <StatTile icon="alert" label="Expired" value={2} unit="items" tone="danger" hint={<ExpiryPill status="Expired">Need attention</ExpiryPill>} />
          <StatTile icon="leaf" label="Waste this month" value="0.8" unit="kg" />
        </div>
        <GlassCard className="ds-spaced">
          <SectionHeader icon="calendar" title="Expiry overview" subtitle="Next 7 days" action={<Button variant="ghost" size="sm" iconEnd="arrow-right">View all</Button>} />
        </GlassCard>
      </Section>

      <Section id="ds-forms" title="Inputs, search and chips">
        <GlassCard className="ds-forms">
          <SearchField label="Search the sample pantry" value={query} onChange={(event) => setQuery(event.target.value)} onClear={() => setQuery("")} placeholder="Search your pantry..." />
          <div className="ui-grid" style={{ "--ui-min": "16rem" }}>
            <TextField label="Email address" type="email" icon="mail" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} hint="Hint text appears here." />
            <TextField label="Password" type="password" icon="lock" defaultValue="secret" error="Error text appears here." />
          </div>
          <ChipGroup label="Category filter" options={CATEGORIES} value={category} onChange={setCategory} />
          <ChipGroup label="Period" variant="segmented" options={PERIODS} value={period} onChange={setPeriod} />
        </GlassCard>
      </Section>

      <Section id="ds-feedback" title="Modal, skeleton, empty state and avatar">
        <div className="ui-grid" style={{ "--ui-min": "18rem" }}>
          <GlassCard>
            <h3>Modal</h3>
            <p className="ds-muted">Native dialog: focus trap, Escape and focus return built in.</p>
            <Button variant="secondary" onClick={() => setModalOpen(true)}>
              Open modal
            </Button>
          </GlassCard>
          <GlassCard>
            <h3>Skeleton</h3>
            <Skeleton lines={3} height="0.9rem" label="Loading sample content" />
          </GlassCard>
          <GlassCard>
            <h3>Avatar</h3>
            <div className="ds-row">
              <Avatar name="Olivia Green" size="sm" />
              <Avatar name="Olivia Green" />
              <Avatar name="Sam" size="lg" />
            </div>
          </GlassCard>
          <GlassCard>
            <EmptyState icon="pantry" title="Your pantry is empty" description="Scan a barcode or add food manually to get started." action={<Button icon="scan">Scan food</Button>} />
          </GlassCard>
        </div>
      </Section>

      <Section id="ds-brand" title="Brand, loading and illustration">
        <div className="ui-grid" style={{ "--ui-min": "18rem" }}>
          <GlassCard>
            <h3>Logo</h3>
            <div className="ds-row">
              <Logo size={48} tagline="Smart Food Management" />
              <LogoMark size={40} title="ShelfLife" />
            </div>
          </GlassCard>
          <GlassCard>
            <h3>Branded loader</h3>
            <BrandLoader label="Loading your pantry" />
          </GlassCard>
          <GlassCard>
            <h3>Produce illustration</h3>
            <ProduceIllustration className="ds-illustration" />
          </GlassCard>
        </div>
      </Section>

      <Section id="ds-icons" title="Icons">
        <GlassCard>
          <ul className="ds-icons">
            {ICON_NAMES.map((name) => (
              <li key={name}>
                <Icon name={name} size={24} />
                <span>{name}</span>
              </li>
            ))}
          </ul>
        </GlassCard>
      </Section>

      <Section id="ds-tokens" title="Spacing, radius, shadow, motion and breakpoints">
        <GlassCard className="ds-tokens">
          <div>
            <h3>Radius</h3>
            <div className="ds-row">
              {["sm", "md", "lg", "xl", "pill"].map((name) => (
                <span key={name} className="ds-radius" style={{ borderRadius: `var(--sl-radius-${name})` }}>
                  {name}
                </span>
              ))}
            </div>
          </div>
          <div>
            <h3>Shadow</h3>
            <div className="ds-row">
              {["sm", "md", "lg"].map((name) => (
                <span key={name} className="ds-shadow" style={{ boxShadow: `var(--sl-shadow-${name})` }}>
                  {name}
                </span>
              ))}
            </div>
          </div>
          <div>
            <h3>Spacing</h3>
            <div className="ds-row ds-row--end">
              {[1, 2, 3, 4, 6, 8, 12].map((n) => (
                <span key={n} className="ds-space" style={{ width: `var(--sl-space-${n})`, height: `var(--sl-space-${n})` }} title={`--sl-space-${n}`} />
              ))}
            </div>
          </div>
          <div>
            <h3>Motion</h3>
            <p className="ds-muted">Hover the card for the 250ms lift. All motion is disabled when the system requests reduced motion.</p>
            <GlassCard interactive padding="sm" tabIndex={0}>
              Hover or focus me
            </GlassCard>
          </div>
          <div>
            <h3>Breakpoints</h3>
            <p className="ds-muted">
              {Object.entries(BREAKPOINTS).map(([name, px]) => `${name} ${px}px`).join(" / ")}
            </p>
          </div>
        </GlassCard>
      </Section>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Mark as consumed"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button icon="check" onClick={() => setModalOpen(false)}>
              Confirm
            </Button>
          </>
        }
      >
        <p>Sample dialog content. Press Escape, click the backdrop or use the buttons to close it.</p>
      </Modal>
    </main>
  );
}

export default DesignSystemPreview;
