import { SamagnaLogo } from "@/components/brand/SamagnaLogo";
import { SamagnaIllustration } from "@/components/illustrations/SamagnaIllustrations";

const SIGN_IN_STEPS = [
  {
    step: "01",
    title: "Sign in or create an account",
    detail: "Use your email or try a preview demo account.",
  },
  {
    step: "02",
    title: "Select your community or organization",
    detail: "Pick whether you are a collector, SHG, staff, or buyer.",
  },
  {
    step: "03",
    title: "Choose your role",
    detail: "Request the workspace that matches your daily work.",
  },
  {
    step: "04",
    title: "Enter required details",
    detail: "Share basic group or centre details if asked.",
  },
  {
    step: "05",
    title: "Check your approval status",
    detail: "See when your account is ready to use.",
  },
];

export function LoginBrandPanel() {
  return (
    <aside className="flex w-full flex-col justify-between bg-forest-950 px-6 py-8 text-ivory-50 sm:px-10 lg:px-12 lg:py-12">
      <div className="flex items-center justify-between gap-4">
        <SamagnaLogo variant="light" showSubtitle />
      </div>

      <div className="mt-8 lg:my-auto lg:py-8">
        <div className="flex items-center gap-4">
          <SamagnaIllustration
            name="verification"
            className="h-14 w-14 shrink-0"
          />
          <div>
            <p className="font-ui-heading text-xs font-bold uppercase tracking-[0.12em] text-sage-200">
              Account Access Guide
            </p>
            <h2 className="mt-1 font-display text-2xl font-normal tracking-tight text-white sm:text-3xl">
              Connecting Forest Communities to Better Markets.
            </h2>
          </div>
        </div>

        <p className="mt-4 max-w-lg text-sm leading-relaxed text-ivory-50/80 sm:text-base">
          Sign in to record forest produce, check quality, track batches, or
          manage buyer orders in your workspace.
        </p>

        {/* Clear 5-Step Progression for First-Time Users */}
        <div className="mt-6 hidden rounded-lg border border-canopy-800 bg-canopy-800/35 p-5 lg:block">
          <p className="font-ui-heading text-xs font-bold uppercase tracking-[0.12em] text-sage-200">
            How Account Access Works
          </p>
          <ol className="mt-4 space-y-3">
            {SIGN_IN_STEPS.map((item) => (
              <li key={item.step} className="flex items-start gap-3">
                <span className="mt-0.5 font-mono text-xs font-bold text-sage-200">
                  {item.step}
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">
                    {item.title}
                  </p>
                  <p className="text-xs text-ivory-50/75">{item.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <p className="mt-6 hidden text-xs text-ivory-50/70 lg:block">
        Your workspace is assigned automatically after your account is approved.
      </p>
    </aside>
  );
}
