import { Link, Route, Routes } from "react-router-dom";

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
  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <div className="max-w-2xl mx-auto px-4 py-14">
        <Link to="/" className="text-sm text-zinc-600 hover:underline">
          ← Voltar
        </Link>
        <h1 className="mt-4 text-2xl font-bold">Pedido de agendamento</h1>
        <p className="mt-2 text-zinc-600">
          (Já já vamos colocar o formulário conectado no backend.)
        </p>
      </div>
    </div>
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