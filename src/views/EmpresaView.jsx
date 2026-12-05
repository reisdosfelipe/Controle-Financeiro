import { useMemo } from "react";
import { Icon } from "../components/Icon.jsx";
import { EntryCard } from "./LancarView.jsx";
import { MONTHS_PT, fmtBRL, CAT_PROLABORE, CAT_LUCRO, CAT_RESERVA, cmpNewest } from "../lib.js";

const byDateDesc = cmpNewest;
const byDateAsc = (a, b) => (a.date === b.date ? 0 : a.date < b.date ? -1 : 1);
const sum = list => list.reduce((acc, e) => acc + Number(e.amount || 0), 0);
const pct = (v, total) => (total > 0 ? Math.max(0, (v / total) * 100) : 0);

function BigCard({ icon, label, value, bg, fg, wide }) {
  return (
    <div className="rounded-xl px-3.5 py-3" style={{ background: bg, color: fg, gridColumn: wide ? "1 / -1" : undefined }}>
      <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide opacity-90 mb-1">
        {icon}<span>{label}</span>
      </div>
      <div className="num text-lg font-bold">{fmtBRL(value)}</div>
    </div>
  );
}

export function EmpresaView({ theme, cursor, changeMonth, allEntries, loading, openEdit, handleDelete, togglePaid, openNew }) {
  const dark = theme.mode === "dark";
  const pal = {
    entra: dark ? { bg: "#1d4ed8", fg: "#ffffff" } : { bg: "#2563eb", fg: "#ffffff" },
    obrig: { bg: theme.cardExpense, fg: theme.cardExpenseText },
    reserva: dark ? { bg: "#92590b", fg: "#ffffff" } : { bg: "#d97706", fg: "#ffffff" },
    prolabore: dark ? { bg: "#1e3a8a", fg: "#bfdbfe" } : { bg: "#bfdbfe", fg: "#1e3a8a" },
    lucro: dark ? { bg: "#166534", fg: "#ffffff" } : { bg: "#15803d", fg: "#ffffff" },
  };

  const d = useMemo(() => {
    const emp = allEntries.filter(e => e.entity === "empresa");
    const entradas = emp.filter(e => e.type === "receita").sort(byDateDesc);
    const reserva = emp.filter(e => e.type === "despesa" && e.category === CAT_RESERVA).sort(byDateAsc);
    const obrigList = emp.filter(e => e.type === "despesa" && e.category !== CAT_RESERVA);
    const obrigacoes = [
      ...obrigList.filter(e => e.status !== "pago").sort(byDateAsc),
      ...obrigList.filter(e => e.status === "pago").sort(byDateDesc),
    ];
    // Saídas para a conta pessoal: ficam registradas como receita na aba Lançar
    const saidas = allEntries
      .filter(e => e.entity !== "empresa" && e.type === "receita" && (e.category === CAT_PROLABORE || e.category === CAT_LUCRO))
      .sort(byDateAsc);
    const tEntra = sum(entradas), tObrig = sum(obrigList), tReserva = sum(reserva);
    const pObrig = sum(obrigList.filter(e => e.status !== "pago")); // só o que falta pagar
    const tPro = sum(saidas.filter(e => e.category === CAT_PROLABORE));
    const tLucroRet = sum(saidas.filter(e => e.category === CAT_LUCRO));
    const lucroDisp = tEntra - tObrig - tReserva - tPro - tLucroRet;
    // Saldo real na conta PJ: entrou menos o que já foi pago e já transferido (a reserva continua na conta)
    const paidObrig = sum(obrigList.filter(e => e.status === "pago"));
    const paidSaidas = sum(saidas.filter(e => e.status === "pago"));
    const saldoPJ = tEntra - paidObrig - paidSaidas;
    return { entradas, obrigacoes, reserva, saidas, tEntra, tObrig, pObrig, saldoPJ, tReserva, tPro, tLucroRet, lucroDisp };
  }, [allEntries]);

  const base = Math.max(d.tEntra, d.tObrig + d.tReserva + d.tPro + d.tLucroRet, 1);
  const hasAny = d.entradas.length + d.obrigacoes.length + d.reserva.length + d.saidas.length > 0;

  const blocks = [
    { key: "ent", icon: "wallet", title: "Entradas da empresa", items: d.entradas, total: d.tEntra, income: true },
    { key: "obr", icon: "repeat", title: "Obrigações e despesas", items: d.obrigacoes, expense: true, total: d.pObrig },
    { key: "res", icon: "piggy", title: "Reserva para o ano", items: d.reserva, total: d.tReserva },
    { key: "sai", icon: "trend-down", title: "Saídas para sua conta pessoal", items: d.saidas, total: d.tPro + d.tLucroRet, income: true, hint: "Aparecem como entrada na aba Lançar" },
  ];

  return (
    <div className="max-w-2xl mx-auto px-4 pb-28 pt-4">
      <div className="flex items-center justify-between mb-4">
        <button onClick={() => changeMonth(-1)} aria-label="Mês anterior" className="p-2 rounded-full hover:bg-black/5 active:bg-black/10">
          <Icon name="chevron-left" size={20} />
        </button>
        <div className="text-lg font-semibold">{MONTHS_PT[cursor.getMonth()]} / {cursor.getFullYear()}</div>
        <button onClick={() => changeMonth(1)} aria-label="Próximo mês" className="p-2 rounded-full hover:bg-black/5 active:bg-black/10">
          <Icon name="chevron-right" size={20} />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4 sans">
        <BigCard icon={<Icon name="building" size={16} />} label="Saldo na PJ" value={d.saldoPJ} bg={pal.entra.bg} fg={pal.entra.fg} />
        <BigCard icon={<Icon name="clock" size={16} />} label="Falta pagar (PJ)" value={d.pObrig} bg={pal.obrig.bg} fg={pal.obrig.fg} />
        <BigCard icon={<Icon name="piggy" size={16} />} label="Reserva anual" value={d.tReserva} bg={pal.reserva.bg} fg={pal.reserva.fg} />
        <BigCard icon={<Icon name="wallet" size={16} />} label="Pró-labore" value={d.tPro} bg={pal.prolabore.bg} fg={pal.prolabore.fg} />
        <BigCard icon={<Icon name="shield-check" size={16} />} label="Lucro disponível" value={d.lucroDisp} bg={pal.lucro.bg} fg={pal.lucro.fg} wide />
      </div>

      {d.tEntra > 0 && (
        <div className="rounded-xl p-3.5 border mb-5 sans" style={{ background: theme.surface, borderColor: theme.border }}>
          <div className="flex items-center justify-between text-xs mb-2" style={{ color: theme.muted }}>
            <span>Para onde vai cada real</span><span className="num">{fmtBRL(d.tEntra)}</span>
          </div>
          <div style={{ display: "flex", height: 14, borderRadius: 4, overflow: "hidden", background: theme.border }}>
            <div title="Obrigações" style={{ width: pct(d.tObrig, base) + "%", background: "#dc2626" }} />
            <div title="Reserva" style={{ width: pct(d.tReserva, base) + "%", background: "#d97706", borderLeft: "2px solid " + theme.surface }} />
            <div title="Pró-labore" style={{ width: pct(d.tPro, base) + "%", background: "#3b82f6", borderLeft: "2px solid " + theme.surface }} />
            <div title="Lucro retirado" style={{ width: pct(d.tLucroRet, base) + "%", background: "#0d9488", borderLeft: "2px solid " + theme.surface }} />
            <div title="Lucro disponível" style={{ width: pct(d.lucroDisp, base) + "%", background: "#16a34a", borderLeft: "2px solid " + theme.surface }} />
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 12px", fontSize: 11, color: theme.muted, marginTop: 8 }}>
            <span>Obrigações {Math.round(pct(d.tObrig, base))}%</span>
            <span>Reserva {Math.round(pct(d.tReserva, base))}%</span>
            <span>Pró-labore {Math.round(pct(d.tPro, base))}%</span>
            {d.tLucroRet > 0 && <span>Lucro retirado {Math.round(pct(d.tLucroRet, base))}%</span>}
            <span>Lucro disponível {Math.round(pct(d.lucroDisp, base))}%</span>
          </div>
          {d.lucroDisp < 0 && (
            <div style={{ fontSize: 12, color: "#dc2626", marginTop: 8 }}>Atenção: as saídas passam do que entrou na PJ neste mês.</div>
          )}
        </div>
      )}

      {loading ? (
        <div className="text-center py-16 opacity-60 sans">Carregando...</div>
      ) : !hasAny ? (
        <div className="text-center py-16 opacity-60 sans">
          Nenhum lançamento da empresa neste mês.<br />Toque em + para adicionar.
        </div>
      ) : (
        <div className="sans">
          {blocks.map(b => b.items.length > 0 && (
            <section key={b.key} style={{ marginBottom: 24 }}>
              <div className="flex items-center justify-between" style={{ marginBottom: 10, paddingBottom: 8, borderBottom: `1px solid ${theme.border}` }}>
                <div className="flex items-center gap-2" style={{ minWidth: 0 }}>
                  <Icon name={b.icon} size={16} style={{ color: theme.muted }} />
                  <span style={{ fontSize: 14, fontWeight: 600 }}>{b.title}</span>
                  <span style={{ fontSize: 12, color: theme.muted }}>{b.items.length}</span>
                </div>
                {b.expense ? (
                  b.total > 0 ? (
                    <div style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                      <div style={{ fontSize: 10, color: theme.muted }}>falta pagar</div>
                      <div className="num" style={{ fontSize: 14, fontWeight: 700 }}>{fmtBRL(b.total)}</div>
                    </div>
                  ) : (
                    <div style={{ fontSize: 13, fontWeight: 600, color: theme.entryPaidText, whiteSpace: "nowrap" }}>Tudo pago</div>
                  )
                ) : (
                  <div className="num" style={{ fontSize: 14, fontWeight: 700, color: b.income ? theme.entryIncomeText : undefined, whiteSpace: "nowrap" }}>
                    {fmtBRL(b.total)}
                  </div>
                )}
              </div>
              {b.hint && <div style={{ fontSize: 11, color: theme.muted, marginBottom: 8 }}>{b.hint}</div>}
              <div className="space-y-2.5">
                {b.items.map(entry => (
                  <EntryCard key={entry.id} theme={theme} entry={entry} onEdit={() => openEdit(entry)} onDelete={() => handleDelete(entry.id)} onTogglePaid={() => togglePaid(entry)} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <button
        onClick={openNew}
        className="fixed bottom-6 right-6 w-14 h-14 rounded-full text-white shadow-lg flex items-center justify-center active:scale-95 transition"
        style={{ background: theme.accent }}
        aria-label="Adicionar lançamento da empresa"
      >
        <Icon name="plus" size={26} />
      </button>
    </div>
  );
}
