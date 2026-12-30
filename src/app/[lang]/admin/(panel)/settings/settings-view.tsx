"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Building2, Check, Minus, Plus, RotateCcw, X } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/i18n/config";
import { resetDemoData, saveSettings, saveUser } from "@/lib/actions/settings";
import type { BusinessUnit, Role, Settings, User } from "@/lib/db/types";
import { Avatar, Badge, Button, Card, Field, Input, Textarea } from "@/components/ui/kit";
import { Tabs } from "@/components/ui/filters";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";

type ST = Dictionary["st"];
const tabs = ["general", "team", "sales", "units", "demo"] as const;
type Tab = (typeof tabs)[number];
const roles: Role[] = ["admin", "sales", "automation"];

export function SettingsView({ lang, me, isAdmin, settings, users, units, t }: { lang: string; me: string; isAdmin: boolean; settings: Settings; users: User[]; units: BusinessUnit[]; t: { st: ST } }) {
  const { st } = t;
  const router = useRouter();
  const params = useSearchParams();
  const initial = tabs.includes(params.get("tab") as Tab) ? (params.get("tab") as Tab) : "general";
  const [tab, setTab] = useState<Tab>(initial);
  const change = (v: Tab) => { setTab(v); router.replace(`/${lang}/admin/settings?tab=${v}`, { scroll: false }); };

  return (
    <main className="p-6 flex flex-col gap-5 max-w-5xl w-full">
      <Tabs value={tab} onChange={change} tabs={tabs.map((x) => ({ value: x, label: st[x] }))} />
      {!isAdmin && <p className="text-body-sm text-warning-text bg-warning-container rounded px-3 py-2">{st.onlyAdmin}</p>}
      {tab === "general" && <General settings={settings} st={st} />}
      {tab === "team" && <Team users={users} me={me} st={st} />}
      {tab === "sales" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <ListEditor title={st.tags} hint={st.tagsHint} items={settings.tags} st={st} onSave={(tags) => saveSettings({ tags })} />
          <ListEditor title={st.lostReasons} hint={st.lostHint} items={settings.lostReasons} st={st} onSave={(lostReasons) => saveSettings({ lostReasons })} />
        </div>
      )}
      {tab === "units" && <Units units={units} users={users} st={st} />}
      {tab === "demo" && <Demo st={st} />}
    </main>
  );
}

function General({ settings, st }: { settings: Settings; st: ST }) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const g = (k: string) => String(f.get(k) ?? "");
    start(async () => {
      await saveSettings({ companyName: g("companyName"), companyEmail: g("companyEmail"), companyPhone: g("companyPhone"), companyAddress: g("companyAddress"), invoiceNotes: g("invoiceNotes") });
      toast(st.saved);
    });
  };
  return (
    <Card title={st.general}>
      <p className="text-body-sm text-slate-gray -mt-1 mb-4">{st.companyHint}</p>
      <form onSubmit={submit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label={st.companyName}><Input name="companyName" defaultValue={settings.companyName} /></Field>
        <Field label={st.email}><Input name="companyEmail" type="email" dir="ltr" defaultValue={settings.companyEmail} /></Field>
        <Field label={st.phone}><Input name="companyPhone" dir="ltr" className="font-mono" defaultValue={settings.companyPhone} /></Field>
        <Field label={st.address}><Input name="companyAddress" defaultValue={settings.companyAddress} /></Field>
        <Field label={st.invoiceNotes} hint={st.invoiceNotesHint} className="md:col-span-2"><Textarea name="invoiceNotes" rows={3} defaultValue={settings.invoiceNotes} /></Field>
        <div className="md:col-span-2 flex justify-end"><Button type="submit" loading={pending}>{st.save}</Button></div>
      </form>
    </Card>
  );
}

function Team({ users, me, st }: { users: User[]; me: string; st: ST }) {
  const [edit, setEdit] = useState<User | null | "new">(null);
  const perms: { k: "perm_leads" | "perm_clients" | "perm_finance" | "perm_settings"; r: Record<Role, boolean> }[] = [
    { k: "perm_leads", r: { admin: true, sales: true, automation: false } },
    { k: "perm_clients", r: { admin: true, sales: true, automation: true } },
    { k: "perm_finance", r: { admin: true, sales: true, automation: false } },
    { k: "perm_settings", r: { admin: true, sales: false, automation: false } },
  ];
  return (
    <div className="flex flex-col gap-5">
      <Card title={st.team} action={<Button size="sm" onClick={() => setEdit("new")}><Plus className="w-3.5 h-3.5" />{st.invite}</Button>} bodyClassName="p-0">
        <ul className="divide-y divide-border-subtle border-t border-border-subtle">
          {users.map((u) => (
            <li key={u.id} className="flex items-center gap-3 px-5 py-3">
              <Avatar initials={u.initials} />
              <div className="flex-1 min-w-0"><p className="font-label text-label-lg">{u.name}{u.id === me && <span className="text-slate-gray font-normal"> · {st.you}</span>}</p><p className="text-label-sm text-slate-gray" dir="ltr">{u.email}</p></div>
              <Badge tone={u.role === "admin" ? "navy" : u.role === "sales" ? "blue" : "violet"}>{st[`role_${u.role}`]}</Badge>
              <Badge tone={u.active ? "green" : "gray"}>{u.active ? st.active : st.disabled}</Badge>
              <Button size="sm" variant="ghost" onClick={() => setEdit(u)}>{st.edit}</Button>
            </li>
          ))}
        </ul>
      </Card>
      <Card title={st.permissions} bodyClassName="p-0">
        <table className="w-full text-body-sm">
          <thead className="border-y border-border-subtle bg-surface-subtle"><tr><th className="px-5 py-2.5" />{roles.map((r) => <th key={r} className="px-5 py-2.5 font-label text-label-sm text-slate-gray text-center">{st[`role_${r}`]}</th>)}</tr></thead>
          <tbody className="divide-y divide-border-subtle">
            {perms.map((p) => (
              <tr key={p.k}><td className="px-5 py-3">{st[p.k]}</td>{roles.map((r) => <td key={r} className="px-5 py-3 text-center">{p.r[r] ? <Check className="w-4 h-4 text-success inline" aria-label="yes" /> : <Minus className="w-4 h-4 text-slate-gray inline" aria-label="no" />}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Dialog open={edit !== null} onClose={() => setEdit(null)} side="end" title={edit && edit !== "new" ? st.editUser : st.newUser} closeLabel={st.cancel}>
        {edit !== null && <UserForm key={edit === "new" ? "new" : edit.id} user={edit === "new" ? null : edit} me={me} st={st} onClose={() => setEdit(null)} />}
      </Dialog>
    </div>
  );
}

function UserForm({ user, me, st, onClose }: { user: User | null; me: string; st: ST; onClose: () => void }) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [role, setRole] = useState<Role>(user?.role ?? "sales");
  const self = user?.id === me;
  return (
    <form noValidate className="flex flex-col gap-4" onSubmit={(e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const input = { name: String(f.get("name") ?? ""), email: String(f.get("email") ?? ""), role, active: self || f.get("active") === "on" };
      if (!input.name.trim() || !input.email.trim()) return setError(st.required);
      start(async () => { const r = await saveUser(user?.id ?? null, input); if (!r.ok) return setError(r.error === "forbidden" ? st.onlyAdmin : st.required); toast(st.saved); onClose(); });
    }}>
      <Field label={`${st.name} *`}><Input name="name" defaultValue={user?.name} autoFocus /></Field>
      <Field label={`${st.email} *`}><Input name="email" type="email" dir="ltr" defaultValue={user?.email} /></Field>
      <fieldset className="flex flex-col gap-2" disabled={self}>
        <legend className="font-label text-label-lg mb-1">{st.role}</legend>
        {roles.map((r) => (
          <label key={r} className={`flex items-start gap-3 p-3 rounded border cursor-pointer ${role === r ? "border-electric-blue bg-electric-blue-container" : "border-border-subtle"}`}>
            <input type="radio" name="role" checked={role === r} onChange={() => setRole(r)} className="mt-1" />
            <span><span className="font-label text-label-lg block">{st[`role_${r}`]}</span><span className="text-label-sm text-slate-gray">{st[`roleHint_${r}`]}</span></span>
          </label>
        ))}
      </fieldset>
      {!self && <label className="flex items-center gap-2 text-body-sm"><input type="checkbox" name="active" defaultChecked={user?.active ?? true} className="rounded border-border-strong" />{st.active}</label>}
      {error && <p role="alert" className="text-body-sm text-danger-text">{error}</p>}
      <div className="flex justify-end gap-2 pt-4 border-t border-border-subtle">
        <Button variant="secondary" onClick={onClose}>{st.cancel}</Button>
        <Button type="submit" loading={pending}>{st.save}</Button>
      </div>
    </form>
  );
}

function ListEditor({ title, hint, items, st, onSave }: { title: string; hint: string; items: string[]; st: ST; onSave: (items: string[]) => Promise<{ ok: boolean }> }) {
  const toast = useToast();
  const [, start] = useTransition();
  const [list, setList] = useState(items);
  const [value, setValue] = useState("");
  const persist = (next: string[]) => { setList(next); start(async () => { await onSave(next); toast(st.saved); }); };
  const add = () => { const v = value.trim(); if (v && !list.includes(v)) persist([...list, v]); setValue(""); };
  return (
    <Card title={title}>
      <p className="text-body-sm text-slate-gray -mt-1 mb-4">{hint}</p>
      <ul className="flex flex-wrap gap-2 mb-4">
        {list.map((x) => (
          <li key={x} className="inline-flex items-center gap-1 ps-3 pe-1 py-1 rounded-full bg-surface-subtle border border-border-subtle text-body-sm">
            {x}
            <button type="button" aria-label={`${st.remove} ${x}`} onClick={() => persist(list.filter((y) => y !== x))} className="w-5 h-5 rounded-full flex items-center justify-center text-slate-gray hover:bg-danger-container hover:text-danger"><X className="w-3 h-3" /></button>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Input value={value} onChange={(e) => setValue(e.target.value)} placeholder={st.addPlaceholder} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} />
        <Button variant="secondary" onClick={add}>{st.addItem}</Button>
      </div>
    </Card>
  );
}

function Units({ units, users, st }: { units: BusinessUnit[]; users: User[]; st: ST }) {
  return (
    <Card title={st.units}>
      <p className="text-body-sm text-slate-gray -mt-1 mb-4">{st.unitsHint}</p>
      <ul className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {units.map((u) => (
          <li key={u.id} className={`p-4 rounded-md border ${u.active ? "border-electric-blue bg-electric-blue-container/40" : "border-border-subtle border-dashed"}`}>
            <div className="flex items-center justify-between mb-2"><Building2 className="w-5 h-5 text-electric-blue-text" /><Badge tone={u.active ? "green" : "gray"}>{u.active ? st.live : st.soon}</Badge></div>
            <p className="font-label text-label-lg">{st[`unit_${u.id}` as keyof ST] ?? u.name}</p>
            <p className="text-label-sm text-slate-gray">{st[`unitDesc_${u.id}` as keyof ST]}</p>
            <p className="text-label-sm text-slate-gray mt-2">{fill(st.members, { count: users.filter((x) => x.unitIds.includes(u.id)).length })}</p>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Demo({ st }: { st: ST }) {
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);
  return (
    <Card title={st.demoTitle}>
      <p className="text-body-sm text-slate-gray mb-4 max-w-2xl">{st.demoText}</p>
      <Button variant="danger" onClick={() => setConfirm(true)}><RotateCcw className="w-4 h-4" />{st.reset}</Button>
      <Dialog open={confirm} onClose={() => setConfirm(false)} size="sm" title={st.reset} closeLabel={st.cancel}
        footer={<><Button variant="secondary" onClick={() => setConfirm(false)}>{st.cancel}</Button><Button variant="danger" loading={pending} onClick={() => start(async () => { await resetDemoData(); setConfirm(false); toast(st.resetDone); router.refresh(); })}>{st.reset}</Button></>}>
        <p className="text-body-sm text-slate-gray">{st.resetConfirm}</p>
      </Dialog>
    </Card>
  );
}
