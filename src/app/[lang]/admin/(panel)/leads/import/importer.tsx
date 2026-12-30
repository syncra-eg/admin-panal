"use client";

import Link from "next/link";
import { useMemo, useRef, useState, useTransition } from "react";
import { AlertTriangle, CheckCircle2, ChevronRight, Copy, Download, FileSpreadsheet, RotateCcw, Sparkles, UploadCloud, Wand2, XCircle } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/i18n/config";
import { importLeads, undoImport, type ImportRow } from "@/lib/actions/imports";
import { leadSources, leadStages, type ImportBatch, type LeadSource, type LeadStage } from "@/lib/db/types";
import { dateLong, num, relative } from "@/lib/format";
import { cleanWebsite, guessField, importFields, isEmail, normalizeCity, normalizePhone, phoneDigits, squash, type ImportField } from "@/lib/import-clean";
import { label } from "@/lib/labels";
import { Badge, Button, Card, Select } from "@/components/ui/kit";
import { Tabs, downloadCsv } from "@/components/ui/filters";
import { useToast } from "@/components/ui/toast";

type T = { imp: Dictionary["imp"]; enums: Dictionary["enums"] };
type Existing = { id: string; company: string; phone: string; city: string };
type Status = "ready" | "fixed" | "warning" | "error" | "duplicate";
type Checked = {
  row: number;
  data: Omit<ImportRow, "action" | "mergeId">;
  status: Status;
  issues: string[];
  fixes: ("phone" | "city" | "space" | "site")[];
  dupOf?: { id: string; name: string } | { row: number };
};

const fieldKey: Record<ImportField, keyof Dictionary["imp"]> = {
  company: "fCompany", contactName: "fContact", phone: "fPhone", email: "fEmail", website: "fWebsite", city: "fCity", industry: "fIndustry", notes: "fNotes", value: "fValue",
};
const statusTone = { ready: "green", fixed: "blue", warning: "amber", error: "red", duplicate: "violet" } as const;

/** A Google Maps style export with the usual problems, for trying the importer */
function sampleRows(): string[][] {
  const head = ["Name", "Phone", "Full address", "Website", "Category", "Rating"];
  const rows = [
    ["Bistro 21", "0100 555 2121", "12 Road 9, Maadi, Cairo, Egypt", "https://www.bistro21.com/", "Restaurant", "4.6"],
    ["  Dr. Hany Dental   Clinic", "+20 122 334 5566", "Dokki, Giza", "", "Dentist", "4.8"],
    ["Fit Zone Club", "01155 667 788", "New Cairo", "fitzone.eg", "Gym", "4.3"],
    ["Alpha Fitness Gym", "+20 10 1234 5678", "Nasr City, Cairo", "alphafitness.eg", "Gym", "4.5"],
    ["Sunrise Bakery", "٠١٠٢٣٤٥٦٧٨٩", "الإسكندرية", "", "Bakery", "4.1"],
    ["", "01011122233", "Cairo", "", "Cafe", "3.9"],
    ["Golden Keys Real Estate", "12345", "6th October City", "goldenkeys.com", "Real estate agency", "4.0"],
    ["Bistro 21", "01005552121", "Maadi", "bistro21.com", "Restaurant", "4.6"],
    ["Mido Car Wash", "", "Sheikh Zayed", "", "Car wash", "4.2"],
    ["Pearl Beauty Center", "0127 888 9900", "المنصورة", "pearlbeauty.net", "Beauty salon", "4.7"],
    ["Nile Tech Store", "010-9988-7766", "Downtown Cairo", "http://niletech.store", "Electronics store", "4.4"],
    ["Happy Paws Vet", "0111 234 9876", "Heliopolis, Cairo", "", "Veterinarian", "4.9"],
  ];
  return [head, ...rows];
}

export function Importer({
  lang, now, me, existing, users, tags, history, t,
}: {
  lang: string; now: number; me: string; existing: Existing[]; users: { id: string; name: string }[]; tags: string[];
  history: (ImportBatch & { userName: string })[]; t: T;
}) {
  const { imp, enums } = t;
  const toast = useToast();
  const [pending, start] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState(1);
  const [fileName, setFileName] = useState("");
  const [grid, setGrid] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<(ImportField | "")[]>([]);
  const [auto, setAuto] = useState<boolean[]>([]);
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const [view, setView] = useState<"all" | Status>("all");
  const [dupAction, setDupAction] = useState<Record<number, "skip" | "merge" | "create">>({});
  const [source, setSource] = useState<LeadSource>("google_maps");
  const [owner, setOwner] = useState<string>("round_robin");
  const [stage, setStage] = useState<LeadStage>("new");
  const [tag, setTag] = useState("");
  const [skipErrors, setSkipErrors] = useState(true);
  const [done, setDone] = useState<{ batchId: string; created: number; merged: number } | null>(null);

  const load = (name: string, rows: string[][]) => {
    const clean = rows.map((r) => r.map((c) => (c == null ? "" : String(c)))).filter((r) => r.some((c) => c.trim()));
    if (clean.length < 2) return setError(imp.emptyFile);
    const headers = clean[0];
    const guessed = headers.map((h) => guessField(h) ?? "");
    // One column per field: keep the first match
    const seen = new Set<string>();
    const unique = guessed.map((g) => (g && !seen.has(g) ? (seen.add(g), g) : "")) as (ImportField | "")[];
    setFileName(name);
    setGrid(clean);
    setMapping(unique);
    setAuto(unique.map((g) => !!g));
    setError("");
    setDupAction({});
    setStep(2);
  };

  const readFile = async (file: File) => {
    setError("");
    try {
      if (/\.csv$/i.test(file.name) || file.type === "text/csv") {
        const Papa = (await import("papaparse")).default;
        const text = await file.text();
        load(file.name, Papa.parse<string[]>(text, { skipEmptyLines: true }).data);
      } else {
        const { readSheet } = await import("read-excel-file/browser");
        const rows = await readSheet(file);
        load(file.name, rows.map((r) => r.map((c) => (c instanceof Date ? c.toISOString().slice(0, 10) : c == null ? "" : String(c)))));
      }
    } catch {
      setError(imp.readError);
    }
  };

  const headers = useMemo(() => grid[0] ?? [], [grid]);
  const body = useMemo(() => grid.slice(1), [grid]);
  const hasCompany = mapping.includes("company");

  // ---- Step 3: clean + validate every row
  const checked = useMemo<Checked[]>(() => {
    if (step < 3) return [];
    const byPhone = new Map(existing.filter((e) => e.phone).map((e) => [phoneDigits(e.phone), e]));
    const byName = new Map(existing.map((e) => [`${e.company.toLowerCase()}|${e.city.toLowerCase()}`, e]));
    const seenPhone = new Map<string, number>();
    const seenName = new Map<string, number>();
    return body.map((cells, i) => {
      const raw = (f: ImportField) => {
        const idx = mapping.indexOf(f);
        return idx >= 0 ? cells[idx] ?? "" : "";
      };
      const fixes: Checked["fixes"] = [];
      const issues: string[] = [];
      const sq = (v: string) => { const s = squash(v); if (s !== v.trim() || v !== v.trim()) fixes.push("space"); return s; };
      const company = sq(raw("company"));
      const rawPhone = raw("phone").trim();
      const phone = rawPhone ? normalizePhone(rawPhone) : "";
      if (rawPhone && phone && phone !== rawPhone) fixes.push("phone");
      const rawCity = raw("city").trim();
      const city = normalizeCity(rawCity);
      if (rawCity && city !== rawCity) fixes.push("city");
      const rawSite = raw("website").trim();
      const website = rawSite ? cleanWebsite(rawSite) : "";
      if (rawSite && website !== rawSite) fixes.push("site");
      let email = raw("email").trim().toLowerCase();
      if (email && !isEmail(email)) { issues.push(imp.wEmail); email = ""; }
      const ratingNote = raw("notes").trim();

      let status: Status = fixes.length ? "fixed" : "ready";
      if (!company) { issues.unshift(imp.eNoCompany); status = "error"; }
      if (rawPhone && !phone) { issues.unshift(imp.ePhone); status = "error"; }
      if (!rawPhone && status !== "error") { issues.push(imp.wNoPhone); status = "warning"; }

      let dupOf: Checked["dupOf"];
      const pd = phone ? phoneDigits(phone) : "";
      const nk = `${company.toLowerCase()}|${city.toLowerCase()}`;
      if (status !== "error") {
        const ex = (pd && byPhone.get(pd)) || byName.get(nk);
        if (ex) { dupOf = { id: ex.id, name: ex.company }; status = "duplicate"; }
        else {
          const prev = (pd && seenPhone.get(pd)) || seenName.get(nk);
          if (prev) { dupOf = { row: prev }; status = "duplicate"; }
        }
        if (pd && !seenPhone.has(pd)) seenPhone.set(pd, i + 2);
        if (company && !seenName.has(nk)) seenName.set(nk, i + 2);
      }

      return {
        row: i + 2,
        data: {
          company, contactName: sq(raw("contactName")), phone: phone ?? "", email, website, city,
          industry: sq(raw("industry")), notes: ratingNote && mapping.indexOf("notes") >= 0 ? `${headers[mapping.indexOf("notes")]}: ${ratingNote}` : "",
          value: Number(raw("value").replace(/[^\d.]/g, "")) || 0,
        },
        status, issues, fixes: Array.from(new Set(fixes)), dupOf,
      };
    });
  }, [step, body, mapping, existing, headers, imp]);

  const counts = useMemo(() => {
    const c = { all: checked.length, ready: 0, fixed: 0, warning: 0, error: 0, duplicate: 0 };
    checked.forEach((r) => c[r.status]++);
    return c;
  }, [checked]);
  const fixCount = (k: Checked["fixes"][number]) => checked.filter((r) => r.fixes.includes(k)).length;
  const actionOf = (r: Checked) => dupAction[r.row] ?? ("id" in (r.dupOf ?? {}) ? "merge" : "skip");

  const plan = useMemo(() => {
    const rows: ImportRow[] = [];
    let skipped = 0;
    for (const r of checked) {
      if (r.status === "error" && skipErrors) { skipped++; continue; }
      if (r.status === "error" && !r.data.company) { skipped++; continue; }
      if (r.status === "duplicate") {
        const a = actionOf(r);
        if (a === "skip") { skipped++; continue; }
        if (a === "merge" && r.dupOf && "id" in r.dupOf) { rows.push({ ...r.data, action: "merge", mergeId: r.dupOf.id }); continue; }
      }
      rows.push({ ...r.data, action: "create" });
    }
    return { rows, skipped, create: rows.filter((r) => r.action === "create").length, merge: rows.filter((r) => r.action === "merge").length };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checked, dupAction, skipErrors]);

  const run = () =>
    start(async () => {
      const res = await importLeads(plan.rows, { fileName, totalRows: checked.length, source, owner, stage, tag });
      setDone(res.data);
      setStep(5);
    });

  const undo = (batchId: string) =>
    start(async () => {
      const res = await undoImport(batchId);
      toast(fill(imp.undone, { count: res.data.removed }), "info");
      if (done?.batchId === batchId) { setDone(null); setStep(1); setGrid([]); }
    });

  const reset = () => { setStep(1); setGrid([]); setFileName(""); setDone(null); };
  const steps = [imp.step1, imp.step2, imp.step3, imp.step4];
  const visible = checked.filter((r) => view === "all" || r.status === view);

  return (
    <main className="p-6 flex flex-col gap-5">
      {/* Stepper */}
      <ol className="flex items-center gap-2 flex-wrap">
        {steps.map((s, i) => {
          const n = i + 1;
          const state = step > n ? "done" : step === n ? "current" : "todo";
          return (
            <li key={s} className="flex items-center gap-2">
              <span className={`w-6 h-6 rounded-full flex items-center justify-center font-mono text-label-sm ${state === "done" ? "bg-success text-on-dark" : state === "current" ? "bg-primary text-on-primary" : "bg-surface-subtle text-slate-gray"}`}>
                {state === "done" ? "✓" : n}
              </span>
              <span className={`font-label text-label-lg ${state === "todo" ? "text-slate-gray" : "text-midnight-navy"}`}>{s}</span>
              {n < 4 && <ChevronRight className="w-4 h-4 text-border-strong" strokeWidth={2} aria-hidden="true" />}
            </li>
          );
        })}
        {fileName && step > 1 && step < 5 && (
          <span className="ms-auto inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface border border-border-subtle text-label-sm">
            <FileSpreadsheet className="w-4 h-4 text-success-text" strokeWidth={2} aria-hidden="true" />
            <span dir="ltr">{fileName}</span> · {fill(imp.rowsFound, { count: body.length })}
            <button type="button" onClick={reset} className="text-electric-blue-text hover:underline ms-1">{imp.change}</button>
          </span>
        )}
      </ol>

      {step === 1 && (
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-12 xl:col-span-8">
            <div
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) readFile(f); }}
              className={`rounded-md border-2 border-dashed p-12 flex flex-col items-center text-center gap-3 transition-colors ${drag ? "border-electric-blue bg-electric-blue-container" : "border-border-strong bg-surface"}`}
            >
              <span className="w-14 h-14 rounded-full bg-electric-blue-container text-electric-blue-text flex items-center justify-center">
                <UploadCloud className="w-7 h-7" strokeWidth={2} aria-hidden="true" />
              </span>
              <p className="font-headline text-title-md">{imp.dropTitle}</p>
              <p className="text-body-sm text-slate-gray max-w-md">{imp.dropText}</p>
              <p className="font-mono text-label-sm text-slate-gray">.xlsx · .csv</p>
              <div className="flex flex-wrap justify-center gap-2 mt-2">
                <Button onClick={() => fileInput.current?.click()}>{imp.browse}</Button>
                <Button variant="secondary" onClick={() => load("google_maps_sample.xlsx", sampleRows())}>
                  <Wand2 className="w-4 h-4 text-royal-violet" strokeWidth={2} aria-hidden="true" />{imp.sample}
                </Button>
                <Button variant="ghost" onClick={() => downloadCsv("syncra-leads-template.csv", [["Company", "Contact name", "Phone", "Email", "Website", "City", "Industry", "Notes"], ["Example Café", "Ahmed Ali", "010 1234 5678", "ahmed@example.com", "example.com", "Cairo", "Restaurants", ""]])}>
                  <Download className="w-4 h-4" strokeWidth={2} aria-hidden="true" />{imp.template}
                </Button>
              </div>
              <input ref={fileInput} type="file" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) readFile(f); e.target.value = ""; }} />
              {error && <p role="alert" className="text-body-sm text-danger-text">{error}</p>}
            </div>
          </div>
          <Card className="col-span-12 xl:col-span-4" title={imp.history}>
            {history.length === 0 ? <p className="text-body-sm text-slate-gray">{imp.noHistory}</p> : (
              <ul className="flex flex-col divide-y divide-border-subtle -my-2">
                {history.slice(0, 6).map((b) => (
                  <li key={b.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-label text-label-lg truncate" dir="ltr">{b.fileName}</p>
                      <p className="text-label-sm text-slate-gray">{num(b.imported)} · {relative(b.at, lang, now)} · {fill(imp.by, { name: b.userName })}</p>
                    </div>
                    {b.undone ? <Badge>{imp.undoneTag}</Badge> : (
                      <Button size="sm" variant="ghost" loading={pending} onClick={() => undo(b.id)}>
                        <RotateCcw className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />{imp.undoImport}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      {step === 2 && (
        <Card>
          <table className="w-full">
            <thead>
              <tr className="border-b border-border-subtle">
                <th className="py-2 px-3 text-start font-label text-label-sm text-slate-gray">{imp.column}</th>
                <th className="py-2 px-3 text-start font-label text-label-sm text-slate-gray">{imp.example}</th>
                <th className="py-2 px-3 text-start font-label text-label-sm text-slate-gray">{imp.mapsTo}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {headers.map((h, i) => (
                <tr key={i}>
                  <td className="py-2.5 px-3 font-label text-label-lg">{h || `#${i + 1}`}</td>
                  <td className="py-2.5 px-3 text-body-sm text-slate-gray max-w-64 truncate">{body.find((r) => r[i])?.[i] ?? ""}</td>
                  <td className="py-2.5 px-3 w-72">
                    <div className="flex items-center gap-2">
                      <Select
                        value={mapping[i] ?? ""}
                        onChange={(e) => {
                          const v = e.target.value as ImportField | "";
                          setMapping((m) => m.map((x, j) => (j === i ? v : x === v && v ? "" : x)));
                          setAuto((a) => a.map((x, j) => (j === i ? false : x)));
                        }}
                      >
                        <option value="">{imp.ignore}</option>
                        {importFields.map((f) => <option key={f} value={f}>{imp[fieldKey[f]]}</option>)}
                      </Select>
                      {auto[i] && mapping[i] && <span title={imp.autoMatched}><Sparkles className="w-4 h-4 text-royal-violet shrink-0" strokeWidth={2} aria-label={imp.autoMatched} /></span>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex items-center justify-between mt-5 pt-4 border-t border-border-subtle">
            <Button variant="secondary" onClick={reset}>{imp.back}</Button>
            <div className="flex items-center gap-3">
              {!hasCompany && <span className="text-body-sm text-danger-text">{imp.needCompany}</span>}
              <Button disabled={!hasCompany} onClick={() => { setStep(3); setView("all"); }}>{imp.next}</Button>
            </div>
          </div>
        </Card>
      )}

      {step === 3 && (
        <div className="grid grid-cols-12 gap-6 items-start">
          <div className="col-span-12 xl:col-span-9 flex flex-col gap-4">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {(["ready", "fixed", "warning", "error", "duplicate"] as Status[]).map((s) => (
                <button key={s} type="button" onClick={() => setView(view === s ? "all" : s)} className={`text-start bg-surface border rounded-md p-3 transition-colors ${view === s ? "border-electric-blue ring-1 ring-electric-blue" : "border-border-subtle hover:border-border-strong"}`}>
                  <p className="text-label-sm text-slate-gray">{imp[s === "warning" ? "warnings" : s === "error" ? "errors" : s === "duplicate" ? "duplicates" : s]}</p>
                  <p className="font-metric text-metric-md tabular-nums">{counts[s]}</p>
                </button>
              ))}
            </div>
            {(fixCount("phone") + fixCount("city") + fixCount("space") + fixCount("site")) > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-label-sm">
                <span className="text-slate-gray">{imp.autoFixes}</span>
                {fixCount("phone") > 0 && <Badge tone="blue">{fill(imp.fixPhones, { count: fixCount("phone") })}</Badge>}
                {fixCount("city") > 0 && <Badge tone="blue">{fill(imp.fixCities, { count: fixCount("city") })}</Badge>}
                {fixCount("space") > 0 && <Badge tone="blue">{fill(imp.fixSpaces, { count: fixCount("space") })}</Badge>}
                {fixCount("site") > 0 && <Badge tone="blue">{fill(imp.fixSites, { count: fixCount("site") })}</Badge>}
              </div>
            )}
            <div className="bg-surface border border-border-subtle rounded-md overflow-x-auto">
              <div className="px-4 pt-2">
                <Tabs value={view} onChange={setView} tabs={[{ value: "all", label: imp.all, count: counts.all }, { value: "error", label: imp.errors, count: counts.error }, { value: "duplicate", label: imp.duplicates, count: counts.duplicate }, { value: "warning", label: imp.warnings, count: counts.warning }]} />
              </div>
              <table className="w-full text-body-sm">
                <thead className="bg-surface-subtle">
                  <tr>
                    {[imp.row, imp.fCompany, imp.fPhone, imp.fCity, imp.status, imp.issue].map((h) => (
                      <th key={h} className="px-3 py-2.5 text-start font-label text-label-sm text-slate-gray">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {visible.slice(0, 200).map((r) => (
                    <tr key={r.row} className={r.status === "error" ? "bg-danger-container/40" : ""}>
                      <td className="px-3 py-2 font-mono text-slate-gray tabular-nums">{r.row}</td>
                      <td className="px-3 py-2 font-medium max-w-56 truncate">{r.data.company || <span className="text-danger-text">—</span>}</td>
                      <td className="px-3 py-2 font-mono whitespace-nowrap" dir="ltr">{r.data.phone || "—"}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{r.data.city}</td>
                      <td className="px-3 py-2">
                        <Badge tone={statusTone[r.status]}>
                          {r.status === "ready" ? <CheckCircle2 className="w-3 h-3" /> : r.status === "error" ? <XCircle className="w-3 h-3" /> : r.status === "duplicate" ? <Copy className="w-3 h-3" /> : r.status === "warning" ? <AlertTriangle className="w-3 h-3" /> : <Wand2 className="w-3 h-3" />}
                          {imp[r.status === "warning" ? "warnings" : r.status === "error" ? "errors" : r.status === "duplicate" ? "duplicates" : r.status]}
                        </Badge>
                      </td>
                      <td className="px-3 py-2">
                        {r.status === "duplicate" && r.dupOf ? (
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-label-sm text-slate-gray">{"id" in r.dupOf ? fill(imp.dupExisting, { name: r.dupOf.name }) : fill(imp.dupFile, { row: r.dupOf.row })}</span>
                            <div className="inline-flex rounded border border-border-subtle overflow-hidden">
                              {(["skip", "merge", "create"] as const).filter((a) => a !== "merge" || "id" in r.dupOf!).map((a) => (
                                <button key={a} type="button" onClick={() => setDupAction((d) => ({ ...d, [r.row]: a }))} className={`px-2 py-0.5 text-label-sm ${actionOf(r) === a ? "bg-primary text-on-primary" : "bg-surface hover:bg-surface-subtle"}`}>
                                  {imp[a === "create" ? "createNew" : a]}
                                </button>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <span className={`text-label-sm ${r.status === "error" ? "text-danger-text" : "text-slate-gray"}`}>{r.issues.join(" · ")}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {visible.length > 200 && <p className="px-4 py-2 text-label-sm text-slate-gray">{fill(imp.showingFirst, { count: 200 })}</p>}
            </div>
          </div>

          <Card className="col-span-12 xl:col-span-3 xl:sticky xl:top-[88px]" title={imp.settings}>
            <div className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg">{imp.source}</span>
                <Select value={source} onChange={(e) => setSource(e.target.value as LeadSource)}>
                  {leadSources.map((s) => <option key={s} value={s}>{label(enums, "source", s)}</option>)}
                </Select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg">{imp.owner}</span>
                <Select value={owner} onChange={(e) => setOwner(e.target.value)}>
                  <option value="round_robin">{imp.roundRobin}</option>
                  {users.map((u) => <option key={u.id} value={u.id}>{u.name}{u.id === me ? " ✓" : ""}</option>)}
                </Select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg">{imp.stage}</span>
                <Select value={stage} onChange={(e) => setStage(e.target.value as LeadStage)}>
                  {leadStages.filter((s) => s !== "won" && s !== "lost").map((s) => <option key={s} value={s}>{label(enums, "stage", s)}</option>)}
                </Select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg">{imp.tag}</span>
                <Select value={tag} onChange={(e) => setTag(e.target.value)}>
                  <option value="">{imp.noTag}</option>
                  {tags.map((x) => <option key={x}>{x}</option>)}
                </Select>
              </label>
              <label className="flex items-center gap-2 text-body-sm cursor-pointer">
                <input type="checkbox" checked={skipErrors} onChange={(e) => setSkipErrors(e.target.checked)} className="rounded border-border-strong text-primary" />
                {imp.skipErrors}
              </label>
              <div className="pt-3 border-t border-border-subtle flex flex-col gap-2">
                <Button onClick={() => setStep(4)} disabled={plan.rows.length === 0}>{fill(imp.toConfirm, { count: plan.rows.length })}</Button>
                <Button variant="secondary" onClick={() => setStep(2)}>{imp.back}</Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {step === 4 && (
        <Card className="max-w-2xl" title={imp.summary}>
          <div className="grid grid-cols-3 gap-3">
            <Stat label={imp.willCreate} value={plan.create} tone="text-success-text" />
            <Stat label={imp.willMerge} value={plan.merge} tone="text-electric-blue-text" />
            <Stat label={imp.willSkip} value={plan.skipped} tone="text-slate-gray" />
          </div>
          <ul className="mt-5 text-body-sm text-slate-gray flex flex-col gap-1">
            <li>{imp.source}: <span className="text-midnight-navy">{label(enums, "source", source)}</span></li>
            <li>{imp.owner}: <span className="text-midnight-navy">{owner === "round_robin" ? imp.roundRobin : users.find((u) => u.id === owner)?.name}</span></li>
            <li>{imp.stage}: <span className="text-midnight-navy">{label(enums, "stage", stage)}</span></li>
            {tag && <li>{imp.tag}: <span className="text-midnight-navy">{tag}</span></li>}
          </ul>
          <div className="flex justify-between mt-6 pt-4 border-t border-border-subtle">
            <Button variant="secondary" onClick={() => setStep(3)}>{imp.back}</Button>
            <Button loading={pending} onClick={run}>{pending ? imp.importing : fill(imp.importNow, { count: plan.rows.length })}</Button>
          </div>
        </Card>
      )}

      {step === 5 && done && (
        <Card className="max-w-2xl">
          <div className="flex flex-col items-center text-center gap-3 py-6">
            <span className="w-14 h-14 rounded-full bg-success-container text-success-text flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7" strokeWidth={2} aria-hidden="true" />
            </span>
            <p className="font-headline text-title-lg">{imp.doneTitle}</p>
            <p className="text-body-sm text-slate-gray">{fill(imp.doneText, { created: done.created, merged: done.merged, file: fileName })}</p>
            <p className="text-label-sm text-slate-gray">{dateLong(new Date(now).toISOString(), lang)}</p>
            <div className="flex flex-wrap justify-center gap-2 mt-2">
              <Link href={`/${lang}/admin/leads`} className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-electric-blue-hover">{imp.viewLeads}</Link>
              <Button variant="secondary" onClick={reset}>{imp.importAnother}</Button>
              <Button variant="danger-ghost" loading={pending} onClick={() => undo(done.batchId)}>
                <RotateCcw className="w-4 h-4" strokeWidth={2} aria-hidden="true" />{imp.undoImport}
              </Button>
            </div>
          </div>
        </Card>
      )}
    </main>
  );
}

function Stat({ label: l, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="rounded-md bg-surface-subtle p-4">
      <p className="text-label-sm text-slate-gray">{l}</p>
      <p className={`font-metric text-metric-lg tabular-nums ${tone}`}>{num(value)}</p>
    </div>
  );
}
