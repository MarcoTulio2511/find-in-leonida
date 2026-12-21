import React, { useState, useEffect, useRef } from "react";
import { FolderOpen } from "lucide-react";

const LIMIT = 2000;
const canPick = typeof window !== "undefined" && "showDirectoryPicker" in window;

function open() {
  return new Promise((ok, fail) => {
    const r = indexedDB.open("leonida-save-folder", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("handles");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  });
}
async function store(owner, handle) {
  const db = await open();
  return new Promise((ok, fail) => {
    const t = db.transaction("handles", "readwrite"),
      s = t.objectStore("handles");
    if (handle) s.put(handle, owner);
    else s.delete(owner);
    t.oncomplete = () => ok();
    t.onerror = () => fail(t.error);
  });
}
async function recall(owner) {
  const db = await open();
  return new Promise((ok, fail) => {
    const r = db.transaction("handles").objectStore("handles").get(owner);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  });
}

// Lê apenas nomes e datas. O conteúdo dos arquivos nunca é aberto.
async function scan(dir) {
  let files = 0,
    modified = 0,
    cut = false;
  async function walk(d) {
    for await (const h of d.values()) {
      if (files >= LIMIT) return (cut = true);
      if (h.kind === "directory") await walk(h);
      else {
        files++;
        modified = Math.max(modified, (await h.getFile()).lastModified);
      }
    }
  }
  await walk(dir);
  return { name: dir.name, files, modified, cut };
}
function summarize(list) {
  const all = [...list].slice(0, LIMIT);
  return {
    name: all[0]?.webkitRelativePath.split("/")[0] || "",
    files: all.length,
    modified: Math.max(0, ...all.map((f) => f.lastModified)),
    cut: list.length > LIMIT,
  };
}

export default function SaveFolder({ owner }) {
  const [info, setInfo] = useState(null),
    [handle, setHandle] = useState(null),
    [stale, setStale] = useState(false),
    [msg, say] = useState(""),
    input = useRef();

  useEffect(() => {
    if (!canPick) return;
    let alive = true;
    (async () => {
      try {
        const h = await recall(owner);
        if (!h || !alive) return;
        setHandle(h);
        if ((await h.queryPermission({ mode: "read" })) === "granted")
          setInfo(await scan(h));
        else setStale(true);
      } catch {}
    })();
    return () => {
      alive = false;
    };
  }, [owner]);

  async function attach(h) {
    try {
      if (!h) h = await showDirectoryPicker({ id: "leonida-save" });
      if (
        (await h.queryPermission({ mode: "read" })) !== "granted" &&
        (await h.requestPermission({ mode: "read" })) !== "granted"
      )
        return say("Sem permissão para ler a pasta.");
      const found = await scan(h);
      setHandle(h);
      setInfo(found);
      setStale(false);
      say("");
      await store(owner, h).catch(() => {});
    } catch (e) {
      if (e.name !== "AbortError") say("Não foi possível abrir a pasta.");
    }
  }
  async function detach() {
    setHandle(null);
    setInfo(null);
    setStale(false);
    say("");
    await store(owner, null).catch(() => {});
  }

  return (
    <div className="folder">
      <small>PASTA DO SAVE</small>
      <div className="row">
        <span>
          <FolderOpen size={19} />
          {info
            ? info.name
            : stale
              ? handle.name
              : "Nenhuma pasta anexada"}
        </span>
        {canPick ? (
          <span className="row">
            <button
              className="ghost"
              onClick={() => (stale ? attach(handle) : attach())}
            >
              {stale ? "Reconectar" : info ? "Trocar pasta" : "Anexar pasta"}
            </button>
            {handle && (
              <button className="ghost" onClick={detach}>
                Remover
              </button>
            )}
          </span>
        ) : (
          <>
            <button className="ghost" onClick={() => input.current.click()}>
              {info ? "Trocar pasta" : "Anexar pasta"}
            </button>
            <input
              ref={input}
              type="file"
              hidden
              webkitdirectory=""
              onChange={(e) => {
                if (e.target.files.length) {
                  setInfo(summarize(e.target.files));
                  say("");
                }
                e.target.value = "";
              }}
            />
          </>
        )}
      </div>
      {info && (
        <small>
          {info.files}
          {info.cut ? "+" : ""} {info.files === 1 ? "arquivo" : "arquivos"}
          {info.modified > 0 &&
            " · alterado em " +
              new Date(info.modified).toLocaleString("pt-BR")}
        </small>
      )}
      {stale && <small>Autorize novamente o acesso de leitura à pasta.</small>}
      {msg && <small role="alert">{msg}</small>}
      <small>
        Fica só neste navegador. Nada é enviado e o conteúdo dos arquivos não é
        lido.
      </small>
    </div>
  );
}
