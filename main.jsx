import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { createClient } from "@supabase/supabase-js";
import { TreePalm, ArrowRight, Mail, ShieldCheck } from "lucide-react";
import "@fontsource-variable/outfit";
import "./style.css";
import Diary from "./Diary";
const db = createClient(
  "https://hhdaqusyesfzyofrgeoz.supabase.co",
  "sb_publishable_FkcqUqDCiJNGGxOvF1haKg_zWImNcko",
);
function App() {
  const [id, set] = useState(),
    [msg, say] = useState(""),
    [busy, wait] = useState(false);
  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((event, s) =>
      set(s?.user.id || null),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  async function login(e) {
    e.preventDefault();
    wait(true);
    try {
      const { error } = await db.auth.signInWithOtp({
        email: e.target.email.value.trim(),
        options: {
          emailRedirectTo: location.origin + import.meta.env.BASE_URL,
        },
      });
      say(
        error
          ? "Não foi possível enviar. Confira o e-mail autorizado e tente novamente em alguns minutos."
          : "Confira seu e-mail e abra o link neste computador.",
      );
    } finally {
      wait(false);
    }
  }
  const brand = (
    <strong>
      <i>
        <TreePalm />
      </i>{" "}
      Diário de Leonida
    </strong>
  );
  if (id === undefined) return <main>Carregando…</main>;
  if (id)
    return (
      <Diary
        key={id}
        {...{ id, db, brand }}
        exit={async () => {
          if (id === "demo") set(null);
          else if ((await db.auth.signOut({ scope: "local" })).error)
            alert("Erro ao sair");
        }}
      />
    );
  return (
    <div className="login">
      <section>
        {brand}
        <h1>
          Seu progresso,
          <br />
          <em>sem spoilers.</em>
        </h1>
        <p>Acompanhe sua jornada por Leonida.</p>
        <form onSubmit={login}>
          <label>
            <Mail size={19} />
            <input
              name="email"
              required
              type="email"
              placeholder="Seu e-mail"
              aria-label="E-mail"
            />
          </label>
          <button disabled={busy}>
            {busy ? "Enviando…" : "Enviar link de acesso"}{" "}
            <ArrowRight size={19} />
          </button>
        </form>
        {msg && <p role="status">{msg}</p>}
        <button className="ghost" onClick={() => set("demo")}>
          Explorar demonstração
        </button>
        <small>
          <ShieldCheck size={16} /> Acesso privado por e-mail
        </small>
      </section>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
