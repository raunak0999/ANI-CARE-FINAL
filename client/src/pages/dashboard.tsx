import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import { ArrowLeft, Check, Film, LogOut, PawPrint, Pencil, Plus, Trash2 } from "lucide-react";
import type { DashboardData, DashboardPet, SessionInfo } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import PetIllustration from "@/components/pet-illustration";
import PetProfileForm from "@/components/pet-profile-form";
import { apiRequest } from "@/lib/queryClient";
import { toast } from "@/hooks/use-toast";

import { changeSession } from "@/lib/session-events";

function SignIn({ session }: { session: SessionInfo }) {
  const [signup, setSignup] = useState(false);
  const [importGuest, setImportGuest] = useState(false);
  const [error, setError] = useState("");
  const auth = useMutation({
    mutationFn: async ({ method, ...fields }: Record<string, string>) => {
      setError("");
      const response = await fetch("/api/auth/" + method, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, importGuest }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.message || "Sign-in failed. Please try again.");
      }
    },
    onSuccess: () => changeSession("/dashboard"),
    onError: (err) => setError(err.message),
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    auth.mutate({ method: signup ? "signup" : "login",
      email: String(data.get("email")), password: String(data.get("password")) });
  }
  return (
    <div className="account-login">
      <div className="hidden md:block"><PetIllustration /></div>
      <form className="account-panel space-y-5" onSubmit={submit}>
        <p className="eyebrow"><PawPrint size={17} /> Your AniCare account</p>
        <h1>{signup ? "Create account" : "Welcome back"}</h1>
        <p className="text-gray-600">Keep your pets and reels together across devices.</p>
        <label className="block font-bold">Email
          <Input required type="email" name="email" autoComplete="email" maxLength={254} className="mt-2" />
        </label>
        <label className="block font-bold">Password
          <Input required type="password" name="password" minLength={12} maxLength={128}
            placeholder="At least 12 characters" autoComplete={signup ? "new-password" : "current-password"} className="mt-2" />
        </label>
        {session.hasGuestData && <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={importGuest} onChange={e => setImportGuest(e.target.checked)} />
          Move this browser’s guest pets and reels into my account.
        </label>}
        {error && <p role="alert" className="text-destructive">{error}</p>}
        <Button disabled={auth.isPending} className="w-full h-12 rounded-full">
          {auth.isPending ? "Please wait…" : signup ? "Create account" : "Sign in"}
        </Button>
        {session.googleClientId && <div className="flex justify-center">
          <GoogleOAuthProvider clientId={session.googleClientId}>
            <GoogleLogin shape="pill" onSuccess={({ credential }) => {
              if (credential) auth.mutate({ method: "google", credential });
            }} onError={() => setError("Google sign-in failed. Please try again.")} />
          </GoogleOAuthProvider>
        </div>}
        <p className="text-center text-sm">{signup ? "Already registered?" : "New to AniCare?"}{" "}
          <button type="button" className="font-bold underline text-primary"
            onClick={() => { setSignup(!signup); setError(""); }}>{signup ? "Sign in" : "Sign up"}</button>
        </p>
      </form>
    </div>
  );
}

function MyLibrary({ email }: { email: string }) {
  const client = useQueryClient();
  const dashboard = useQuery<DashboardData>({ queryKey: ["/api/dashboard"] });
  const [editing, setEditing] = useState<DashboardPet | "new" | null>(null);
  const [removal, setRemoval] = useState<{ path: string; label: string } | null>(null);
  const refresh = () => client.invalidateQueries({ queryKey: ["/api/dashboard"] });
  const action = useMutation({
    mutationFn: ({ method, path }: { method: string; path: string }) => apiRequest(method, path),
    onSuccess: async (_, { path }) => {
      if (path === "/api/auth/logout") {
        changeSession("/");
        return;
      }
      setRemoval(null);
      await refresh();
      toast({ title: path.endsWith("activate") ? "Active pet changed" : "Deleted" });
    },
    onError: () => toast({ title: "Couldn’t complete that action. Please refresh and try again.", variant: "destructive" }),
  });

  const data = dashboard.data;
  return (
    <div className="space-y-8">
      <div className="account-row">
        <div className="min-w-0"><h1>My dashboard</h1><p className="text-gray-600 break-all">{email}</p></div>
        <Button variant="outline" disabled={action.isPending}
          onClick={() => action.mutate({ method:"POST", path:"/api/auth/logout" })}><LogOut /> Sign out</Button>
      </div>
      {dashboard.isError && <p role="alert">Couldn’t load your dashboard. <a href="/dashboard" className="underline">Reload</a></p>}
      {dashboard.isPending && <p>Loading your pets and reels…</p>}
      {data && <>
        <div className="account-panel space-y-5">
          <div className="account-row">
            <h2><PawPrint /> My pets</h2>
            <Button onClick={() => setEditing("new")}><Plus /> Add pet</Button>
          </div>
          <p className="text-gray-600">{data.pets.length
            ? "Your active pet personalizes care tips, training and chat."
            : "Add your first pet to get personalized care tips."}</p>
          {data.pets.map(pet => {
            const path = "/api/dashboard/pets/" + pet.id;
            const active = data.activePetId === pet.id;
            return <article key={pet.id} className="account-row pet-row">
              <div className="min-w-0">
                <h3 className="font-bold text-xl break-words">{pet.name}</h3>
                <p className="text-sm text-gray-600 break-words">{[pet.breed, pet.age, pet.size].filter(Boolean).join(" · ")}</p>
              </div>
              <div className="flex gap-2 items-center">
                {active ? <a className="flex items-center gap-1 text-sm text-primary font-bold underline" href="/#care-tips">
                  <Check size={16}/> Active · View tips</a> :
                  <Button size="sm" variant="outline" disabled={action.isPending}
                    onClick={() => action.mutate({ method: "POST", path: path + "/activate" })}>Make active</Button>}
                <Button size="icon" variant="ghost" aria-label={"Edit " + pet.name} onClick={() => setEditing(pet)}><Pencil /></Button>
                <Button size="icon" variant="ghost" aria-label={"Delete " + pet.name}
                  onClick={() => setRemoval({ path, label: pet.name + " and their care tips" })}><Trash2 /></Button>
              </div>
            </article>;
          })}
        </div>
        <div className="account-panel space-y-5">
          <div className="account-row"><h2><Film /> My reels</h2>
            <Button asChild><a href="/#pet-reels"><Plus /> Share reel</a></Button></div>
          {!data.reels.length && <p className="text-gray-600">Your public uploads will appear here.</p>}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {data.reels.map(reel => <article key={reel.id}>
              <video className="w-full aspect-[4/5] rounded-xl bg-black" src={"/uploads/" + reel.filename}
                controls playsInline preload="metadata" />
              <p className="my-2 break-words">{reel.caption || reel.uploaderName}</p>
              <Button variant="outline" onClick={() => setRemoval({ path: "/api/reels/" + reel.id, label: "this public reel" })}>
                <Trash2 /> Delete reel
              </Button>
            </article>)}
          </div>
        </div>
      </>}
      <Dialog open={!!editing} onOpenChange={open => !open && setEditing(null)}>
        <DialogContent className="max-h-[90dvh] overflow-auto sm:max-w-2xl">
          <DialogTitle>{editing === "new" ? "Add pet" : "Edit pet"}</DialogTitle>
          <DialogDescription>Saving makes this pet active and refreshes their care tips.</DialogDescription>
          {editing && <PetProfileForm pet={editing === "new" ? undefined : editing}
            onSaved={() => { setEditing(null); void refresh(); }} />}
        </DialogContent>
      </Dialog>
      <Dialog open={!!removal} onOpenChange={open => !open && setRemoval(null)}>
        <DialogContent>
          <DialogTitle>Confirm deletion</DialogTitle>
          <DialogDescription className="break-words">Permanently delete {removal?.label}? This cannot be undone.</DialogDescription>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRemoval(null)}>Cancel</Button>
            <Button variant="destructive" disabled={action.isPending}
              onClick={() => removal && action.mutate({ method: "DELETE", path: removal.path })}>Delete</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function Dashboard() {
  const session = useQuery<SessionInfo>({ queryKey: ["/api/auth/session"] });
  return <main className="account-page">
    <nav className="account-row mb-10">
      <a href="/" className="brand"><PawPrint fill="currentColor" size={30} /> AniCare</a>
      <a href="/" className="flex items-center gap-2 font-bold"><ArrowLeft size={17}/> Home</a>
    </nav>
    {session.data ? session.data.email ? <MyLibrary email={session.data.email} /> : <SignIn session={session.data} />
      : session.isError ? <a href="/dashboard">Unable to connect. Retry</a> : <p>Loading…</p>}
  </main>;
}
