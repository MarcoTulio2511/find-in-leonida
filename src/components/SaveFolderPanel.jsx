import { useProgress } from '../lib/ProgressContext.jsx'
import { useSaveWatcher } from '../lib/SaveWatcherContext.jsx'

const fmt = (t) =>
  new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' })

export default function SaveFolderPanel() {
  const { missions } = useProgress()
  const w = useSaveWatcher()
  const r = w.report
  const matched = r?.match && missions.find((m) => m.id === r.match.missionId)

  return (
    <section className="card">
      <h2 className="card__title card__title--plain">Pasta dos saves</h2>

      {w.status === 'unsupported' && (
        <p className="muted">
          Este navegador não deixa sites lerem pastas. Use o Chrome ou o Edge no PC; no celular o progresso chega
          sincronizado pela sua conta.
        </p>
      )}

      {w.status === 'idle' && (
        <>
          <p className="muted">
            Aponte a pasta onde o jogo grava os saves. Enquanto esta aba estiver aberta, o site confere o save mais
            recente a cada 10 s e atualiza a última missão concluída. O arquivo não sai do seu PC.
          </p>
          <button className="btn btn--primary" onClick={w.connect}>
            Conectar pasta dos saves
          </button>
        </>
      )}

      {w.status === 'needs-permission' && (
        <>
          <p className="muted">
            O navegador pede sua confirmação de novo para ler <strong>{w.folderName}</strong>.
          </p>
          <div className="row">
            <button className="btn btn--primary" onClick={w.resume}>
              Permitir leitura
            </button>
            <button className="btn btn--ghost" onClick={w.disconnect}>
              Esquecer pasta
            </button>
          </div>
        </>
      )}

      {(w.status === 'watching' || w.status === 'error') && (
        <>
          <dl className="kv">
            <dt>Pasta</dt>
            <dd>{w.folderName}</dd>
            <dt>Arquivos</dt>
            <dd>{r ? r.totalFiles : '…'}</dd>
            <dt>Mais recente</dt>
            <dd>{r?.newest ? `${r.newest.path} · ${fmt(r.newest.modified)}` : '—'}</dd>
            <dt>Missão no save</dt>
            <dd>
              {!r && '…'}
              {r && matched && (
                <>
                  <strong>{matched.title}</strong>
                  {r.match.percent != null && ` (${r.match.percent}%)`}
                  <span className="muted"> · achado no {r.match.where} de {r.match.path}</span>
                </>
              )}
              {r && !r.match && (
                <span className="badge badge--unverified">Nome de missão não encontrado no arquivo</span>
              )}
            </dd>
          </dl>
          {w.error && <p className="error">{w.error}</p>}
          {r && !r.match && r.totalFiles > 0 && (
            <p className="muted small">
              O jogo pode guardar o nome da missão comprimido ou criptografado. Se isso acontecer, dá pra marcar
              manualmente em Missões, e depois partimos pra importação por print.
            </p>
          )}
          <div className="row">
            <button className="btn btn--small" onClick={w.scanNow}>
              Verificar agora
            </button>
            <button className="btn btn--small btn--ghost" onClick={w.disconnect}>
              Desconectar
            </button>
          </div>
        </>
      )}
    </section>
  )
}
