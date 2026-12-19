import React, { useState, useEffect } from "react";
import Atlas from "./Atlas";
import { missions, toggle, advance } from "./progress";
import {
  ShieldCheck,
  Lock,
  CheckCircle,
  Target,
  Diamond,
  LogOut,
} from "lucide-react";
import "./dashboard.css";
const key = "leonida-demo-v1";
export default function Diary({ brand, db, id, exit }) {
  const demo = id === "demo",
    [row, set] = useState(null),
    [tab, go] = useState("Progresso"),
    [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [reveal, show] = useState(false),
    [edit, open] = useState(false);
  async function load() {
    try {
      if (demo)
        set(
          JSON.parse(localStorage.getItem(key)) || { state: {}, revision: 0 },
        );
      else {
        const { data, error } = await db.from("diary").select().maybeSingle();
        if (error) throw error;
        set(data || { state: {}, revision: 0 });
      }
      warn("");
    } catch {
      warn("Falha ao carregar o diário. Atualize para tentar novamente.");
    }
  }
  useEffect(() => {
    load();
  }, []);
  const {
    n = 0,
    items = [],
    history = [],
    mission = "",
    percent = 0,
  } = row?.state || {};
  async function save(patch, title) {
    wait(true);
    try {
      const next = {
        state: {
          ...row.state,
          ...patch,
          history: [{ title, time: Date.now() }, ...history].slice(0, 12),
        },
        revision: row.revision + 1,
      };
      if (demo) localStorage.setItem(key, JSON.stringify(next));
      else {
        const q = db.from("diary");
        const { error } = await (
          row.revision
            ? q.update(next).eq("user_id", id).eq("revision", row.revision)
            : q.insert(next)
        )
          .select()
          .single();
        if (error) throw error;
      }
      set(next);
      warn("");
      open(false);
      show(false);
    } catch {
      warn(
        "Alteração não salva. Confira a conexão e recarregue para ver a versão mais recente.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <header>
        {brand}
        <nav>
          {["Mapa", "Missões", "Progresso"].map((t) => (
            <button
              key={t}
              className={tab === t ? "active" : ""}
              onClick={() => {
                go(t);
                show(false);
              }}
            >
              {t}
            </button>
          ))}
        </nav>
        <button aria-label="Sair" className="ghost" onClick={exit}>
          <LogOut size={19} />
          Sair
        </button>
      </header>
      <main>
        <div className="row">
          <small>
            <ShieldCheck size={17} />
            Sem spoilers
          </small>
          <small>
            {busy ? "Salvando…" : demo ? "Demonstração local" : "Conta privada"}{" "}
            ·{" "}
            <button disabled={busy} className="ghost" onClick={load}>
              Atualizar
            </button>
          </small>
        </div>
        {error && <p role="alert">{error}</p>}
        {!row ? (
          "Carregando…"
        ) : (
          <>
            <h1>
              {tab === "Progresso"
                ? "Meu progresso"
                : tab === "Mapa"
                  ? "Mapa de Leonida"
                  : "Registro de missões"}
            </h1>
            {tab === "Progresso" && (
              <article className="hero">
                <small>PROGRESSO DO SAVE</small>
                <h2>{mission || "Registre sua última missão"}</h2>
                <strong>{percent}%</strong>
                <progress value={percent} max="100" />
                <button onClick={() => open(!edit)}>
                  {edit ? "Cancelar" : "Editar save"}
                </button>
                {edit && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      save(
                        {
                          mission: e.target.m.value.trim(),
                          percent: Number(e.target.p.value),
                        },
                        "Save atualizado",
                      );
                    }}
                  >
                    <label>
                      Última missão
                      <input
                        name="m"
                        defaultValue={mission}
                        maxLength="100"
                        required
                        pattern=".*[^ ].*"
                      />
                    </label>
                    <label>
                      Progresso (%)
                      <input
                        name="p"
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        defaultValue={percent}
                        required
                      />
                    </label>
                    <button disabled={busy}>Salvar progresso</button>
                  </form>
                )}
              </article>
            )}
            <p>
              Catálogo de demonstração · Missões e pontos fictícios, separados
              do seu save.
            </p>
            {tab === "Progresso" ? (
              <>
                <div className="grid">
                  {[
                    ["Missões", n, 8, Target],
                    ["Colecionáveis", items.length, 12, Diamond],
                  ].map(([name, a, b, Icon]) => (
                    <article key={name}>
                      <div className="row">
                        <strong>
                          <Icon />
                          {name}
                        </strong>
                        {a} de {b}
                      </div>
                      <progress value={a} max={b} />
                      <button
                        className="ghost"
                        onClick={() => go(name === "Missões" ? name : "Mapa")}
                      >
                        {name === "Missões" ? "Ver missões" : "Abrir mapa"} →
                      </button>
                    </article>
                  ))}
                </div>
                <h2>Atividade recente</h2>
                {history.length ? (
                  history.map(({ title, time }) => (
                    <article key={time} className="row">
                      {title}
                      <small>{new Date(time).toLocaleString("pt-BR")}</small>
                    </article>
                  ))
                ) : (
                  <p>Suas alterações aparecerão aqui.</p>
                )}
              </>
            ) : tab === "Mapa" ? (
              <Atlas
                items={items}
                busy={busy}
                mark={(i) =>
                  save(
                    { items: toggle(items, i) },
                    "Item " +
                      (i + 1) +
                      (items.includes(i) ? " desmarcado" : " coletado"),
                  )
                }
              />
            ) : (
              <div className="grid">
                <article>
                  {missions.map((m, i) => (
                    <div className="line" key={i}>
                      {i < n ? <CheckCircle /> : <Lock />}
                      {i < n ? m : i === n ? "Próxima missão" : "Missão futura"}
                      {i === n - 1 && (
                        <button
                          disabled={busy}
                          className="ghost"
                          onClick={() =>
                            save({ n: advance(n, i) }, m + " desfeita")
                          }
                        >
                          Desfazer
                        </button>
                      )}
                    </div>
                  ))}
                </article>
                <article>
                  {n === 8 ? (
                    <h2>Capítulo concluído</h2>
                  ) : (
                    <>
                      <small>CAPÍTULO 1 · {n + 1} DE 8</small>
                      <h2>{reveal ? missions[n] : "Antes de avançar"}</h2>
                      <p>
                        {n === 1
                          ? "1 item pode ficar indisponível."
                          : "Itens perdíveis · Não verificado"}
                      </p>
                      {reveal && n === 1 && (
                        <p>
                          Confira o item 3 no mapa.{" "}
                          {items.includes(2) ? "Já coletado." : "Pendente."}
                        </p>
                      )}
                      <button className="ghost" onClick={() => show(!reveal)}>
                        {reveal ? "Ocultar" : "Revelar"}
                      </button>
                      <button
                        disabled={busy}
                        onClick={() =>
                          save({ n: advance(n, n) }, missions[n] + " concluída")
                        }
                      >
                        Marcar como concluída
                      </button>
                    </>
                  )}
                </article>
              </div>
            )}
          </>
        )}
      </main>
    </>
  );
}
