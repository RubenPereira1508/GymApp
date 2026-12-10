"use client";

import { useState } from "react";
import AddMeal from "./AddMeal";
import { IconMonth, IconPlus, IconToday } from "./Icons";
import Month from "./Month";
import ProfileView from "./ProfileView";
import Today from "./Today";

type Tab = "hoje" | "add" | "mes" | "perfil";

function NavBtn({ active, label, Icon, onClick }: { active: boolean; label: string; Icon: typeof IconToday; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-current={active ? "page" : undefined}
      className={`flex flex-col items-center gap-1 pt-2.5 pb-2 text-[11px] font-medium ${active ? "text-ink" : "text-muted/70"}`}>
      <Icon width={24} height={24} strokeWidth={active ? 2.3 : 1.9} />
      {label}
    </button>
  );
}

export default function App() {
  const [tab, setTab] = useState<Tab>("hoje");
  // Nova chave sempre que se abre "Adicionar", para começar o formulário limpo.
  const [addKey, setAddKey] = useState(0);
  const go = (t: Tab) => {
    if (t === "add") setAddKey((k) => k + 1);
    setTab(t);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <main className="flex-1 px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-32">
        {tab === "hoje" && <Today goProfile={() => go("perfil")} goAdd={() => go("add")} />}
        {tab === "add" && <AddMeal key={addKey} onDone={() => go("hoje")} onCancel={() => go("hoje")} />}
        {tab === "mes" && <Month />}
        {tab === "perfil" && <ProfileView onBack={() => go("hoje")} />}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-sheet/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto grid max-w-md grid-cols-[1fr_96px_1fr] items-end">
          <NavBtn active={tab === "hoje"} label="Hoje" Icon={IconToday} onClick={() => go("hoje")} />
          <div className="flex justify-center">
            <button onClick={() => go("add")} aria-label="Registar refeição"
              className="-mt-6 mb-2 grid h-16 w-16 place-items-center rounded-full bg-ink text-white shadow-[0_8px_20px_-6px_rgba(28,31,29,.55)] ring-4 ring-chalk active:scale-95 transition">
              <IconPlus width={30} height={30} strokeWidth={2.4} />
            </button>
          </div>
          <NavBtn active={tab === "mes"} label="Mês" Icon={IconMonth} onClick={() => go("mes")} />
        </div>
      </nav>
    </div>
  );
}
