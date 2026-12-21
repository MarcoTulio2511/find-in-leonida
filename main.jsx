import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { createClient } from "@supabase/supabase-js";
import { TreePalm, ArrowRight, Mail, Lock, ShieldCheck } from "lucide-react";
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
    [busy, wait] = useState(false),
    [signup, flip] = useState(false);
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
      const f = e.target,
        creds = { email: f.email.value.trim(), password: f.password.value },
        { data, error } = await (signup
          ? db.auth.signUp(creds)
          : db.auth.signInWithPassword(creds));
      if (error)
        say(
          signup
            ? "Não foi possível criar a conta. Use o e-mail autorizado e uma senha de 6 ou mais caracteres."
            : "E-mail ou senha incorretos.",
        );
      else if (signup && !data.session)
        say("Conta criada, mas o Supabase pede confirmação por e-mail.");
      else say("");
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
          <label>
            <Lock size={19} />
            <input
              name="password"
              required
              type="password"
              minLength={6}
              placeholder="Sua senha"
              aria-label="Senha"
              autoComplete={signup ? "new-password" : "current-password"}
            />
          </label>
          <button disabled={busy}>
            {busy ? "Aguarde…" : signup ? "Criar conta" : "Entrar"}{" "}
            <ArrowRight size={19} />
          </button>
        </form>
        {msg && <p role="status">{msg}</p>}
        <button
          className="ghost"
          onClick={() => {
            flip(!signup);
            say("");
          }}
        >
          {signup ? "Já tenho conta" : "Criar conta"}
        </button>
        <button className="ghost" onClick={() => set("demo")}>
          Explorar demonstração
        </button>
        <small>
          <ShieldCheck size={16} /> Acesso privado
        </small>
      </section>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
