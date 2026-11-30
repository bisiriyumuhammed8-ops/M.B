import { Code2, Cpu, Headphones, Network } from 'lucide-react';
import { CAPABILITIES, type CapabilityId } from '../data/workstationData';

const CAPABILITY_ICONS: Record<CapabilityId, typeof Cpu> = {
  hardware: Cpu,
  programming: Code2,
  networking: Network,
  support: Headphones,
};

export function CapabilitiesSection() {
  return (
    <section id="capabilities" className="border-b border-slate-200 bg-white py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold tracking-wide text-[#2563EB]">
            Core Capabilities
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#081226] sm:text-3xl text-balance">
            Four Engineering Disciplines in One Workstation Architecture
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#475569]">
            Every system is balanced across compute, software toolchains, high-throughput networking, and direct specialist assistance.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {CAPABILITIES.map((capability) => {
            const Icon = CAPABILITY_ICONS[capability.id];
            return (
              <article
                key={capability.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 sm:p-7 transition-colors duration-150 hover:border-[#2563EB]/60"
              >
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-mono text-sm font-semibold text-[#2563EB] tabular-nums">
                      {capability.index}
                    </span>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#2563EB]/25 bg-[#2563EB]/10 text-[#2563EB]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                  </div>

                  <h3 className="mt-5 text-xl font-semibold tracking-tight text-[#081226]">
                    {capability.title}
                  </h3>

                  <p className="mt-2.5 text-[15px] leading-relaxed text-[#475569]">
                    {capability.summary}
                  </p>
                </div>

                <ul className="mt-6 divide-y divide-slate-200 border-t border-slate-200">
                  {capability.deliverables.map((item) => (
                    <li key={item} className="py-3 text-sm text-[#1E293B] last:pb-0">
                      {item}
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
