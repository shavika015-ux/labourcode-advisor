import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import { usePageTitle } from "@/components/blocks";
import { ClientLayout } from "@/components/auth-layout";
import { authApi, messageOf } from "@/lib/auth";

interface Invitation {
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
}

const rolePortal = (role: string) =>
  role === "client_user" ? "client" :
    role === "super_admin" ? "admin" :
      role === "unassigned" ? "client" : "staff";

export default function InvitationSignUpPage() {
  const query = new URLSearchParams(useSearch());
  const token = query.get("token")?.trim() ?? "";
  const [, setLocation] = useLocation();
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [loading, setLoading] = useState(Boolean(token));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  usePageTitle(token ? "Accept workspace invitation" : "Invitation required");

  useEffect(() => {
    if (!token) return;
    void authApi<Invitation>(`invitation?token=${encodeURIComponent(token)}`)
      .then((result) => {
        setInvitation(result);
        setFirstName(result.firstName ?? "");
        setLastName(result.lastName ?? "");
      })
      .catch((caught: unknown) => setError(messageOf(caught)))
      .finally(() => setLoading(false));
  }, [token]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (password !== confirm) {
      setError("The passwords do not match.");
      return;
    }
    setBusy(true);
    setError("");
    void authApi<void>("invitation", { token, firstName, lastName, password })
      .then(() => setLocation(`/sign-in?role=${rolePortal(invitation?.role ?? "")}`))
      .catch((caught: unknown) => setError(messageOf(caught)))
      .finally(() => setBusy(false));
  };

  if (!token) {
    return <main className="auth-owner flex min-h-[100dvh] items-center justify-center px-5 py-12" data-testid="sign-up-invitation-gate">
      <section className="w-full max-w-[460px] rounded-[22px] border border-white/10 bg-[#112d49] p-7 text-white shadow-2xl shadow-black/20 sm:p-9">
        <span className="flex size-10 items-center justify-center rounded-xl bg-orange text-navy"><LockKeyhole size={19}/></span>
        <p className="mt-5 text-[10px] font-bold uppercase tracking-[.15em] text-orange">Invitation only</p>
        <h1 className="mt-2 font-display text-2xl font-bold">A workspace invitation is required.</h1>
        <p className="mt-3 text-sm leading-relaxed text-ice">Ask an administrator to create your account and send you a secure setup link.</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/sign-in?role=admin" className="btn btn-orange btn-sm" data-testid="link-invitation-sign-in"><ShieldCheck size={15}/>Owner sign in</Link>
          <Link href="/contact?topic=Portal%20access" className="btn btn-line btn-sm" data-testid="link-request-portal-access">Request access</Link>
        </div>
      </section>
    </main>;
  }

  return <ClientLayout title="One last step." text="Create your password to open your workspace.">
    {loading ? <p role="status" className="text-center text-sm text-soft">Checking your invitation…</p> : invitation ? (
      <form onSubmit={submit} className="space-y-4" data-testid="sign-up-invitation-acceptance">
        <p className="text-sm text-body">Account: <b>{invitation.email}</b></p>
        <label className="block text-[12px] font-bold text-navy">First name
          <input type="text" required maxLength={100} autoComplete="given-name" value={firstName} onChange={(event) => setFirstName(event.target.value)} className="sw-field mt-1" />
        </label>
        <label className="block text-[12px] font-bold text-navy">Last name
          <input type="text" required maxLength={100} autoComplete="family-name" value={lastName} onChange={(event) => setLastName(event.target.value)} className="sw-field mt-1" />
        </label>
        <label className="block text-[12px] font-bold text-navy">New password
          <input type="password" required minLength={12} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="sw-field mt-1" />
        </label>
        <p className="-mt-2 text-[11px] text-soft">At least 12 characters, including lowercase, uppercase, and a number.</p>
        <label className="block text-[12px] font-bold text-navy">Confirm password
          <input type="password" required minLength={12} autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} className="sw-field mt-1" />
        </label>
        {error && <p role="alert" className="rounded-lg bg-[#fbe7e7] px-3 py-2.5 text-[12.5px] font-semibold text-[#a11d1d]">{error}</p>}
        <button type="submit" disabled={busy} className="btn btn-navy w-full">{busy ? "Saving…" : "Create account"}</button>
      </form>
    ) : (
      <div role="alert" className="text-center">
        <p className="text-sm text-body">{error || "This invitation is not valid."}</p>
        <Link href="/contact?topic=Portal%20access" className="mt-4 inline-block font-semibold text-rust underline">Ask for a new invitation</Link>
      </div>
    )}
  </ClientLayout>;
}
