import { createFileRoute, Link } from "@tanstack/react-router";
import { LogOut, Package, UserRound } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { DevOtpNotice } from "@/components/site/DevOtpNotice";
import { PageHeader } from "@/components/site/PageHeader";
import { Button } from "@/components/ui/button";
import type { ApiPhoneOtpRequest } from "@/lib/api-types";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "My account — Artsheaven" },
      { name: "description", content: "Your Artsheaven profile, addresses and orders." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AccountPage,
});

function AccountPage() {
  const {
    isAuthenticated,
    user,
    profile,
    orders,
    requestPhoneOtp,
    loginWithPhone,
    logout,
    setProfile,
  } = useStore();

  if (!isAuthenticated) {
    return <AuthForms requestPhoneOtp={requestPhoneOtp} loginWithPhone={loginWithPhone} />;
  }

  return (
    <>
      <PageHeader
        eyebrow="Your space"
        title={
          <>
            Hello, <em>{profile.name.split(" ")[0]}</em>
          </>
        }
        intro="Your details, saved addresses and recent gifts — all in one place."
      />
      <div className="container-page grid gap-6 py-10 md:grid-cols-[1fr_20rem] md:py-14">
        <div className="space-y-6">
          <section className="rounded-3xl border border-border bg-card p-6">
            <h2 className="flex items-center gap-2 font-display text-xl text-plum">
              <UserRound className="size-5 text-primary" /> Profile
            </h2>
            <form
              className="mt-5 grid gap-4 sm:grid-cols-2"
              onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                void setProfile({
                  name: String(form.get("name") ?? ""),
                  phone: String(form.get("phone") ?? ""),
                  birthday: String(form.get("birthday") ?? ""),
                });
              }}
            >
              <label className="text-sm font-medium">
                Name
                <input
                  name="name"
                  defaultValue={profile.name}
                  className="mt-1.5 h-11 w-full rounded-2xl border border-input bg-background px-4 outline-none focus:border-primary"
                />
              </label>
              {(user?.email || profile.email !== "you@example.com") && (
                <label className="text-sm font-medium">
                  Email
                  <input
                    value={user?.email ?? profile.email}
                    readOnly
                    className="mt-1.5 h-11 w-full rounded-2xl border border-input bg-secondary px-4 text-muted-foreground"
                  />
                </label>
              )}
              <label className="text-sm font-medium">
                Phone
                <input
                  name="phone"
                  defaultValue={profile.phone}
                  className="mt-1.5 h-11 w-full rounded-2xl border border-input bg-background px-4 outline-none focus:border-primary"
                />
              </label>
              <label className="text-sm font-medium">
                Birthday
                <input
                  name="birthday"
                  type="date"
                  defaultValue={profile.birthday}
                  className="mt-1.5 h-11 w-full rounded-2xl border border-input bg-background px-4 outline-none focus:border-primary"
                />
              </label>
              <Button type="submit" variant="hero" className="w-fit">
                Save changes
              </Button>
            </form>
          </section>

          <section className="rounded-3xl border border-border bg-card p-6">
            <h2 className="flex items-center gap-2 font-display text-xl text-plum">
              <Package className="size-5 text-primary" /> Recent orders
            </h2>
            {orders.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">
                No orders yet.{" "}
                <Link to="/shop" className="text-primary hover:underline">
                  Find something lovely
                </Link>
                .
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-border">
                {orders.slice(0, 8).map((order) => (
                  <li
                    key={order.id}
                    className="flex items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <Link
                        to="/order/$id"
                        params={{ id: order.id }}
                        className="font-medium hover:text-primary"
                      >
                        {order.id}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {order.lines.length} item{order.lines.length === 1 ? "" : "s"}
                      </p>
                    </div>
                    <span className="shrink-0 capitalize text-muted-foreground">
                      {order.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="h-fit space-y-4">
          <div className="rounded-3xl bg-secondary p-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              Saved addresses
            </p>
            {profile.addresses.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">
                No saved addresses yet. Add one at checkout to speed things up next time.
              </p>
            ) : (
              <ul className="mt-3 space-y-3 text-sm">
                {profile.addresses.map((address) => (
                  <li key={address.id} className="rounded-2xl bg-card p-3">
                    <p className="font-medium">{address.label}</p>
                    <p className="text-xs text-muted-foreground">
                      {address.address}, {address.city} {address.pincode}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => void logout().then(() => toast.success("Signed out"))}
          >
            <LogOut className="size-4" /> Sign out
          </Button>
        </aside>
      </div>
    </>
  );
}

const PHONE_RE = /^[6-9]\d{9}$/;

function AuthForms({
  requestPhoneOtp,
  loginWithPhone,
}: {
  requestPhoneOtp: (phone: string) => Promise<ApiPhoneOtpRequest>;
  loginWithPhone: (phone: string, code: string) => Promise<void>;
}) {
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState("");
  const [busy, setBusy] = useState(false);

  const requestCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!PHONE_RE.test(phone)) {
      toast.error("Enter a valid 10-digit mobile number.");
      return;
    }
    setBusy(true);
    try {
      const result = await requestPhoneOtp(phone);
      if (result.devCode) setDevCode(result.devCode);
      setStep("code");
      toast.success("We've sent a 6-digit code to your number");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send the code");
    } finally {
      setBusy(false);
    }
  };

  const verify = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      toast.error("Enter the 6-digit code we sent you.");
      return;
    }
    setBusy(true);
    try {
      await loginWithPhone(phone, code);
      toast.success("Welcome to Artsheaven");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not verify the code");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Welcome"
        title={
          <>
            Your <em>account</em>
          </>
        }
        intro="Just your phone number — no password to remember."
      />
      <div className="container-page py-12">
        <div className="mx-auto max-w-md rounded-3xl border border-border bg-card p-6 md:p-8">
          {step === "phone" ? (
            <form onSubmit={(e) => void requestCode(e)} className="space-y-4">
              <label className="block text-sm font-medium">
                Mobile number
                <div className="mt-1.5 flex items-center rounded-2xl border border-input bg-background px-4 focus-within:border-primary">
                  <span className="text-muted-foreground">+91</span>
                  <input
                    name="phone"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    maxLength={10}
                    placeholder="9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    className="h-11 w-full bg-transparent px-2 outline-none"
                    autoFocus
                  />
                </div>
              </label>
              <p className="text-xs text-muted-foreground">
                We'll send you a one-time code to sign in or create your account.
              </p>
              <Button type="submit" variant="hero" size="lg" className="w-full" disabled={busy}>
                {busy ? "Sending…" : "Send me a code"}
              </Button>
            </form>
          ) : (
            <form onSubmit={(e) => void verify(e)} className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Enter the 6-digit code sent to{" "}
                <strong className="text-foreground">+91 {phone}</strong>.
              </p>
              <label className="block text-sm font-medium">
                Verification code
                <input
                  name="code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="000000"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  className="mt-1.5 h-11 w-full rounded-2xl border border-input bg-background px-4 text-center text-lg tracking-[0.4em] outline-none focus:border-primary"
                  autoFocus
                />
              </label>
              <DevOtpNotice code={devCode} />
              <Button type="submit" variant="hero" size="lg" className="w-full" disabled={busy}>
                {busy ? "Verifying…" : "Verify & sign in"}
              </Button>
              <button
                type="button"
                onClick={() => {
                  setStep("phone");
                  setCode("");
                  setDevCode("");
                }}
                className="w-full text-center text-sm text-muted-foreground hover:text-foreground"
              >
                Use a different number
              </button>
            </form>
          )}
        </div>
      </div>
    </>
  );
}
