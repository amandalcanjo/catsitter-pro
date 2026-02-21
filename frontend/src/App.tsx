import { useState } from "react";
import { Link, Route, Routes } from "react-router-dom";
import { api } from "./lib/api";

function Home() {
  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <div className="max-w-3xl mx-auto px-4 py-14">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">🐱 CatSitter Pro</h1>
          <Link
            to="/agendar"
            className="px-4 py-2 rounded-xl bg-zinc-900 text-white hover:opacity-90"
          >
            Agendar
          </Link>
        </div>

        <p className="mt-3 text-zinc-600">
          Site público + painel admin para gerenciar agendamentos e visitas.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
            <div className="font-semibold">✅ Checklist</div>
            <div className="text-sm text-zinc-600 mt-1">
              Água, ração, areia, brincar e observações.
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
            <div className="font-semibold">📝 Relatório</div>
            <div className="text-sm text-zinc-600 mt-1">
              Texto pronto para copiar e colar no WhatsApp.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Agendar() {
  const [loading, setLoading] = useState(false);
  const [ok, setOk] = useState(false);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    city: "",
    message: "",
  });

  async function submit() {
    if (!form.name.trim()) {
      alert("Preencha seu nome 🙂");
      return;
    }

    setLoading(true);
    try {
      await api.post("/public/leads", form);
      setOk(true);
    } catch (e) {
      alert("Não consegui enviar. Confere se o backend está rodando.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <div className="max-w-2xl mx-auto px-4 py-14">
        <Link to="/" className="text-sm text-zinc-600 hover:underline">
          ← Voltar
        </Link>

        <div className="mt-4 rounded-3xl border border-zinc-200 bg-white shadow-sm p-6">
          <h1 className="text-2xl font-bold">Pedido de agendamento</h1>
          <p className="mt-2 text-zinc-600">
            Envie as infos básicas e eu retorno confirmando disponibilidade.
          </p>

          {ok ? (
            <div className="mt-6 rounded-2xl border border-green-200 bg-green-50 p-4">
              <div className="font-semibold">Pedido enviado ✅</div>
              <div className="text-sm text-zinc-700 mt-1">
                Já recebi seu pedido. Vou te responder em breve.
              </div>
            </div>
          ) : (
            <div className="mt-6 grid gap-3">
              <Field label="Nome" value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
              <Field label="WhatsApp" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
              <Field label="Email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
              <Field label="Cidade/Bairro" value={form.city} onChange={(v) => setForm({ ...form, city: v })} />
              <TextArea
                label="Mensagem (quantos gatos, rotina, meds, etc.)"
                value={form.message}
                onChange={(v) => setForm({ ...form, message: v })}
              />

              <button
                onClick={submit}
                disabled={loading}
                className="mt-2 px-5 py-3 rounded-2xl bg-zinc-900 text-white hover:opacity-90 disabled:opacity-60"
              >
                {loading ? "Enviando..." : "Enviar pedido"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="grid gap-1">
      <span className="text-sm font-medium text-zinc-700">{label}</span>
      <input
        className="px-4 py-3 rounded-2xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-300"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

function TextArea({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="grid gap-1">
      <span className="text-sm font-medium text-zinc-700">{label}</span>
      <textarea
        className="min-h-[120px] px-4 py-3 rounded-2xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-300"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/agendar" element={<Agendar />} />
    </Routes>
  );
}