"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { useAppSelector } from "@/store/hooks";
import { useSavedCompanyDetails } from "../company-details/hooks/useCompanyDetails";
import type { GstinVerificationDetails } from "../company-details/types";

type Row = [string, unknown];
type Tone = "good" | "warn" | "plain";

const value = (...values: unknown[]) => values.find((v) => v !== undefined && v !== null && v !== "") ?? null;

function display(item: unknown): string {
  if (item === undefined || item === null || item === "") return "—";
  if (typeof item === "boolean") return item ? "Yes" : "No";
  if (Array.isArray(item)) return item.map(display).join(", ") || "—";
  if (typeof item === "object") return JSON.stringify(item);
  return String(item);
}

const text = (item: unknown) => String(item ?? "").trim();
const same = (a: unknown, b: string) => text(a).toUpperCase() === b;
const yes = (v: unknown) => v === true || /^(y|yes|true)$/i.test(text(v));
const no = (v: unknown) => v === false || /^(n|no|false)$/i.test(text(v));

function date(item: unknown) {
  const s = text(item);
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const dmy = s.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
  const parts = iso ? [iso[1], iso[2], iso[3]] : dmy ? [dmy[3], dmy[2], dmy[1]] : null;
  if (!parts) return display(item);
  const [y, m, d] = parts.map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function money(item: unknown) {
  const n = Number(text(item).replace(/,/g, ""));
  if (!text(item) || Number.isNaN(n)) return display(item);
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
}

const toneClass: Record<Tone, string> = {
  good: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700",
  warn: "border-amber-500/30 bg-amber-500/10 text-amber-700",
  plain: "border-border bg-muted text-foreground",
};

function Badge({ tone = "plain", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${toneClass[tone]}`}>{children}</span>;
}

function Card({ title, aside, className = "", children }: { title: string; aside?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={`min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6 ${className}`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-foreground">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Rows({ rows }: { rows: Row[] }) {
  return (
    <dl className="divide-y divide-border/70">
      {rows.map(([label, item]) => (
        <div key={label} className="flex items-start justify-between gap-4 py-3 text-sm">
          <dt className="shrink-0 text-muted-foreground">{label}</dt>
          <dd className="min-w-0 break-words text-right font-medium text-foreground">{display(item)}</dd>
        </div>
      ))}
    </dl>
  );
}

function Table({ head, rows, empty }: { head: string[]; rows: ReactNode[][]; empty: string }) {
  if (!rows.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full text-left text-sm">
        <thead className="bg-muted text-xs text-muted-foreground">
          <tr>{head.map((h) => <th key={h} className="whitespace-nowrap px-3 py-2.5 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row, i) => (
            <tr key={i}>{row.map((cell, j) => <td key={j} className="px-3 py-3 align-top">{cell}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function CompanyVerificationReport() {
  const routeReference = useSearchParams().get("onboardingReference");
  const currentReference = useAppSelector((state) => state.onboarding.onboardingReference);
  const reference = routeReference || currentReference;
  const query = useSavedCompanyDetails();

  if (!reference) return <StateCard title="Onboarding reference unavailable" description="Return to Company Details and open this report from an active onboarding session." />;
  if (routeReference && currentReference && routeReference !== currentReference) return <StateCard title="Verification report unavailable" description="This report reference does not match the active onboarding session." />;
  if (query.isLoading) return <StateCard title="Loading verification report" description="Retrieving persisted CIN and GSTIN information." />;
  if (query.isError) return <StateCard title="Unable to load verification report" description="The company-details request failed. Please try again from Step 3." />;
  if (!query.data) return <StateCard title="No verification data" description="No persisted company-details information was found." />;
  if (query.data.onboardingReference && query.data.onboardingReference !== reference) return <StateCard title="Verification report unavailable" description="The returned data belongs to a different onboarding reference." />;

  const details = query.data;
  const extra = details as unknown as Record<string, unknown>;
  const address = value(extra.registeredAddress, extra.registeredOfficeAddress, extra.companyAddress);
  const gstin: GstinVerificationDetails | null | undefined = details.gstinDetails;
  const g = (short: string, prefixed: string) => (gstin ? value(gstin[short], gstin[prefixed]) : null);

  const verified = details.registryVerificationStatus === "VERIFIED";
  const companyActive = same(details.companyStatus, "ACTIVE");
  const gstActive = same(g("gstinStatus", "gstinStatus"), "ACTIVE");
  const name = display(details.legalEntityName);
  const cin = text(details.cinNumber).toUpperCase();
  const gstNumber = text(g("gstin", "gstin")).toUpperCase();
  const parts = cin.match(/^([LU])(\d{5})([A-Z]{2})(\d{4})([A-Z]{3})(\d{6})$/);
  const directors = details.directors || [];

  const ownership: Record<string, string> = { PTC: "Private company", PLC: "Public company", OPC: "One person company", NPL: "Not for profit", GOI: "Union government", SGC: "State government", FTC: "Foreign subsidiary" };
  const segments = parts ? [
    [parts[1], "Listing", parts[1] === "L" ? "Listed" : "Unlisted"],
    [parts[2], "Industry code", display(details.industry)],
    [parts[3], "State", "RoC state code"],
    [parts[4], "Year", "Year of incorporation"],
    [parts[5], "Ownership", ownership[parts[5]] ?? display(details.classOfCompany)],
    [parts[6], "Registration no.", display(details.companyRegistrationNumber)],
  ] : [];

  // Missing data never counts as a pass.
  const checks: Array<[string, boolean, string]> = [
    ["CIN format", !!parts, parts ? "21 characters, every segment parses" : "CIN is missing or not in the expected format"],
    ["Company status", companyActive, display(details.companyStatus)],
    ["Director disqualification", directors.length > 0 && directors.every((d) => no(d.disqualified1642)),
      directors.some((d) => yes(d.disqualified1642)) ? "A director is disqualified under section 164(2)" : directors.length && directors.every((d) => no(d.disqualified1642)) ? "No director is disqualified under section 164(2)" : "Data not available"],
    ["DIN status", directors.length > 0 && directors.every((d) => no(d.dinDeactivated)),
      directors.some((d) => yes(d.dinDeactivated)) ? "A DIN is deactivated" : directors.length && directors.every((d) => no(d.dinDeactivated)) ? "No DIN is deactivated" : "Data not available"],
    ["GST registration", gstActive, display(g("gstinStatus", "gstinStatus"))],
    ["GSTIN matches company", !!gstNumber && gstNumber[5] === "C" && same(g("legalName", "gstinLegalName"), name.toUpperCase()), "Compares legal name and PAN type inside the GSTIN"],
  ];
  const passed = checks.filter((c) => c[1]).length;

  const list = (v: unknown) => (Array.isArray(v) ? v : []) as Array<Record<string, unknown>>;
  const services = list(g("serviceDetails", "gstinServiceDetails"));
  const goods = list(g("goodsDetails", "gstinGoodsDetails"));

  return (
    <main className="min-h-screen bg-background">
      <header className="relative overflow-hidden border-b border-border bg-primary/5">
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(currentColor_1px,transparent_1px),linear-gradient(90deg,currentColor_1px,transparent_1px)] bg-[size:36px_36px] text-primary/10" />
        <div className="relative mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link href="/onboarding" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary"><ArrowLeft className="size-4" /> Back to Step 3 / Company Details</Link>
            <p className="text-xs text-muted-foreground">Onboarding reference <span className="break-all font-mono">{reference}</span></p>
          </div>

          <div className="grid items-center gap-10 py-10 lg:grid-cols-[1fr_20rem]">
            <div className="min-w-0">
              <Badge tone={verified ? "good" : "warn"}>{verified ? "Verified record" : display(details.registryVerificationStatus)}</Badge>
              <h1 className="mt-4 break-words text-3xl font-extrabold uppercase tracking-tight text-foreground sm:text-5xl">{name}</h1>
              <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                <span className="rounded-md bg-primary/10 px-3 py-1.5 font-mono font-bold text-primary">{display(details.cinNumber)}</span>
                <span>Incorporated {date(details.incorporationDate)}</span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Badge tone={companyActive ? "good" : "warn"}>Company {display(details.companyStatus)}</Badge>
                <Badge tone={gstActive ? "good" : "warn"}>GST {display(g("gstinStatus", "gstinStatus"))}</Badge>
                <Badge>{display(details.classOfCompany)}</Badge>
                {passed < checks.length && <Badge tone="warn">{checks.length - passed} to review</Badge>}
              </div>
            </div>

            {/* Stacked 3D card */}
            <div className="mx-auto w-full max-w-xs [perspective:900px]">
              <div className="relative [transform:rotateY(-14deg)_rotateX(5deg)]">
                <div className="absolute inset-0 translate-x-6 translate-y-6 rounded-2xl bg-primary/25" />
                <div className="absolute inset-0 translate-x-3 translate-y-3 rounded-2xl bg-primary/50" />
                <div className="relative flex min-h-48 flex-col justify-between gap-4 rounded-2xl bg-primary p-5 text-primary-foreground shadow-2xl">
                  <div className="flex items-center gap-2 text-xs font-bold">
                    {verified && <span className="grid size-7 place-items-center rounded-full bg-emerald-500 text-white"><Check className="size-4" /></span>}
                    {verified ? "Verified" : "Not verified"}
                  </div>
                  <div>
                    <p className="break-words font-bold uppercase">{name}</p>
                    <p className="font-mono text-xs opacity-90">{display(details.cinNumber)}</p>
                  </div>
                  <div className="flex justify-between gap-3 text-xs">
                    <p><span className="block opacity-70">GSTIN</span><span className="font-mono">{gstNumber || "—"}</span></p>
                    <p className="text-right"><span className="block opacity-70">Status</span><b className="uppercase">{display(details.companyStatus)}</b></p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        {parts && (
          <section>
            <h2 className="mb-3 text-lg font-bold">CIN breakdown</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {segments.map(([code, label, note]) => (
                <div key={label} className="rounded-xl bg-primary p-4 text-primary-foreground shadow-[4px_5px_0_rgba(0,0,0,0.15)]">
                  <p className="font-mono text-xl font-bold">{code}</p>
                  <p className="mt-1 text-xs font-bold">{label}</p>
                  <p className="text-xs opacity-80">{note}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="grid gap-4 lg:grid-cols-5">
          <Card title="Company details" className={address || details.companyEmail ? "lg:col-span-3" : "lg:col-span-5"}>
            <Rows rows={[
              ["Category", details.companyCategory],
              ["Class", details.classOfCompany],
              ["Sub-category", details.companySubCategory],
              ["Industry", details.industry],
              ["Entity type", details.providerEntityType],
              ["Registration number", details.companyRegistrationNumber],
              ["Authorised capital", money(details.authorisedCapital)],
              ["Paid-up capital", money(details.paidUpCapital)],
              ["Verification status", details.registryVerificationStatus],
              ["Verified on", date(details.registryVerifiedAt)],
            ]} />
          </Card>
          {!!(address || details.companyEmail) && (
            <Card title="Registered office" className="lg:col-span-2">
              {!!address && <p className="mb-4 text-sm leading-6">{display(address)}</p>}

              <p className="mb-4 text-sm leading-6">
                {display(address)}
              </p>
              <p className="text-xs text-muted-foreground">Company email</p>
              <p className="break-all text-sm font-medium">{display(details.companyEmail)}</p>
            </Card>
          )}
        </div>

        <Card title="GST registration" aside={gstin && <Badge tone={gstActive ? "good" : "warn"}>GST {display(g("gstinStatus", "gstinStatus"))}</Badge>}>
          {!gstin ? <p className="text-sm text-muted-foreground">GSTIN verification details are not available.</p> : (
            <>
              <div className="grid gap-x-10 md:grid-cols-2">
                <Rows rows={[
                  ["GSTIN", gstNumber],
                  ["Legal name", g("legalName", "gstinLegalName")],
                  ["Trade name", g("tradeName", "gstinTradeName")],
                  ["Registration date", date(g("registrationDate", "gstinRegistrationDate"))],
                  ["Constitution", g("constitutionOfBusiness", "gstinConstitutionOfBusiness")],
                  ["Business nature", g("natureOfBusinessConstitution", "gstinNatureOfBusinessConstitution")],
                  ["Business activities", g("businessActivities", "gstinBusinessActivities")],
                  ["Taxpayer type", g("taxpayerType", "gstinTaxpayerType")],
                  ["Composition scheme", g("compositionRegistration", "gstinCompositionRegistration")],
                  ["Cancellation date", date(g("cancellationDate", "gstinCancellationDate"))],
                ]} />
                <Rows rows={[
                  ["Verification status", g("verificationStatus", "gstinVerificationStatus")],
                  ["Verified GSTIN", g("verifiedGstin", "gstinVerifiedGstin")],
                  ["Verification reference", g("verificationReference", "gstinVerificationReference")],
                  ["Verified on", date(g("verifiedAt", "gstinVerifiedAt"))],
                  ["Aadhaar verified", g("aadhaarVerificationFlag", "gstinAadhaarVerificationFlag")],
                  ["Aadhaar verification date", date(g("aadhaarVerificationDate", "gstinAadhaarVerificationDate"))],
                  ["eKYC verification", g("ekycVerificationFlag", "gstinEkycVerificationFlag")],
                  ["Field visit conducted", g("fieldVisitConducted", "gstinFieldVisitConducted")],
                  ["E-invoicing", g("eInvoiceStatus", "gstinEInvoiceStatus")],
                  ["State jurisdiction", g("stateJurisdiction", "gstinStateJurisdiction")],
                  ["Central jurisdiction", g("centralJurisdiction", "gstinCentralJurisdiction")],
                ]} />
              </div>
              <h3 className="mb-2 mt-6 text-sm font-bold">Services registered ({services.length})</h3>
              <Table head={["SAC code", "Description"]} empty="No services registered."
                rows={services.map((s) => [<b key="c" className="font-mono">{display(value(s.serviceCode, s.code))}</b>, display(s.description)])} />
              <h3 className="mb-2 mt-6 text-sm font-bold">Goods registered ({goods.length})</h3>
              <Table head={["HSN code", "Description"]} empty="No goods registered."
                rows={goods.map((x) => [
                  <b key="c" className="font-mono">{display(value(x.goodsCode, x.goods_code, x.code, x.hsCode, x.hsnCode))}</b>,
                  display(value(x.description, x.goodsDescription, x.goods_description, x.desc)),
                ])} />
            </>
          )}
        </Card>

        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold">Monitoring checks</h2>
            <div className="flex gap-2"><Badge tone="good">{passed} passed</Badge><Badge tone="warn">{checks.length - passed} need review</Badge></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {checks.map(([title, ok, note]) => (
              <div key={title} className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold">{title}</h3>
                  <Badge tone={ok ? "good" : "warn"}>{ok ? "Pass" : "Review"}</Badge>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{note}</p>
              </div>
            ))}
          </div>
        </section>

        <Card title="Directors" aside={<span className="text-xs text-muted-foreground">{directors.length} on record</span>}>
          <Table empty="No directors available."
            head={["Name", "DIN", "Designation", "Appointed", "Status", "Disqualified 164(2)", "DIN deactivated", "Source", "Retrieved"]}
            rows={directors.map((d) => [
              <b key="n">{display(d.fullName)}</b>,
              <span key="d" className="font-mono">{display(d.dinNumber)}</span>,
              display(d.designation),
              date(d.appointmentDate),
              display(d.directorStatus),
              <Badge key="q" tone={no(d.disqualified1642) ? "good" : "warn"}>{display(d.disqualified1642)}</Badge>,
              <Badge key="x" tone={no(d.dinDeactivated) ? "good" : "warn"}>{display(d.dinDeactivated)}</Badge>,
              display(d.source),
              date(d.retrievedAt),
            ])} />
        </Card>
      </div>
    </main>
  );
}

function StateCard({ title, description }: { title: string; description: string }) {
  return (
    <main className="mx-auto min-h-screen max-w-3xl px-4 py-12">
      <Link href="/onboarding" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
        <ArrowLeft className="size-4" /> Back to Step 3 / Company Details
      </Link>
      <div className="mt-6 rounded-xl border border-border bg-card p-6">
        <h1 className="text-xl font-semibold">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{description}</p>
      </div>
    </main>
  );
}