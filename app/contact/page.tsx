"use client";
import { useState } from "react";
import { useLang } from "@/components/providers/lang-provider";
import PageField from "@/components/ui/page-field";

export default function ContactPage() {
  const { t } = useLang();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = encodeURIComponent(`From ${name || "the site"}`);
    const body = encodeURIComponent(`${msg}\n\n— ${name}${email ? ` (${email})` : ""}`);
    window.location.href = `mailto:${t.contact.email}?subject=${subject}&body=${body}`;
  };

  const field =
    "w-full bg-transparent border-b border-line focus:border-accent outline-none py-3 text-[16px] text-ink placeholder:text-graphite/50 transition-colors";

  return (
    <main className="relative min-h-[100svh] pt-[120px] pb-28">
      <PageField />
      <div className="relative z-10 mx-auto max-w-[1500px] px-6 md:px-10">
        <p className="hud mb-4">{t.contact.kicker}</p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-24 items-start">
          {/* pitch + direct links */}
          <div className="max-w-[560px]">
            <h1 className="font-display font-medium tracking-[-0.03em] leading-[0.98] text-[clamp(2.6rem,7vw,5rem)]">
              {t.contact.title}
            </h1>
            <p className="mt-6 text-[17px] leading-relaxed text-ink-dim max-w-[440px]">{t.contact.body}</p>

            <div className="mt-12 space-y-5">
              <a href={`mailto:${t.contact.email}`} className="group block border-t border-line pt-4">
                <span className="hud text-[10px] text-graphite/60 block mb-1">EMAIL</span>
                <span className="text-[18px] text-ink group-hover:text-accent-soft transition-colors">
                  {t.contact.email} <span className="text-graphite">↗</span>
                </span>
              </a>
              <div className="border-t border-line pt-4">
                <span className="hud text-[10px] text-graphite/60 block mb-1">STUDIO</span>
                <span className="text-[18px] text-ink">{t.contact.eam}</span>
              </div>
            </div>
          </div>

          {/* form */}
          <form onSubmit={onSubmit} className="max-w-[520px] w-full">
            <div className="space-y-7">
              <div>
                <label className="hud text-[10px] text-graphite/60 block mb-1">{t.contact.nameLabel}</label>
                <input className={field} value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div>
                <label className="hud text-[10px] text-graphite/60 block mb-1">{t.contact.emailLabel}</label>
                <input
                  type="email"
                  className={field}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="hud text-[10px] text-graphite/60 block mb-1">{t.contact.msgLabel}</label>
                <textarea
                  className={`${field} resize-none`}
                  rows={4}
                  value={msg}
                  onChange={(e) => setMsg(e.target.value)}
                  required
                />
              </div>
            </div>
            <button
              type="submit"
              style={{ color: "#08080c" }}
              className="mt-9 group inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-[14px] font-medium hover:bg-accent hover:!text-white transition-colors"
            >
              {t.contact.send}
              <span className="transition-transform group-hover:translate-x-0.5">→</span>
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
