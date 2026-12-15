import { AppLink } from "@/components/shared/app-link";
import { Separator } from "@/components/ui/separator";
import { APP_BRAND_NAME, APP_BRAND_NAME_LATIN } from "@/lib/site-config";

const platformLinks = [
  { label: "მთავარი", href: "/" },
  { label: "მარშრუტები", href: "/marshrutebi" },
  { label: "ინსტრუქტორები", href: "/instructors" },
  { label: "თეორია", href: "/theory" },
  { label: "ქვიზი", href: "/kvizi" },
  { label: "კონტაქტი", href: "/contact" },
];

const accountLinks = [
  { label: "რეგისტრაცია", href: "/register" },
  { label: "შესვლა", href: "/login" },
  { label: "ჩვენს შესახებ", href: "/about" },
  { label: "მხარდაჭერა", href: "/support" },
];

const legalLinks = [
  { label: "კონფიდენციალურობა", href: "/privacy" },
  { label: "მომსახურების პირობები", href: "/terms" },
  { label: "გაუქმება და დაბრუნება", href: "/refund" },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-white/5 bg-surface-lowest pt-14 pb-8">
      <div className="mx-auto max-w-container px-6">
        <div className="mb-10 grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3 sm:col-span-2 lg:col-span-1">
            <span className="text-xl font-semibold tracking-tight text-primary">
              {APP_BRAND_NAME_LATIN}
            </span>
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              {APP_BRAND_NAME} — მართვის გამოცდის მომზადება, საგამოცდო მარშრუტები
              და ავტო ინსტრუქტორების პლატფორმა.
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-semibold tracking-wide text-foreground">
              გვერდები
            </h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {platformLinks.map((link) => (
                <li key={link.href}>
                  <AppLink
                    href={link.href}
                    className="transition-colors hover:text-primary"
                  >
                    {link.label}
                  </AppLink>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-semibold tracking-wide text-foreground">
              ანგარიში და ინფო
            </h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {accountLinks.map((link) => (
                <li key={link.href}>
                  <AppLink
                    href={link.href}
                    className="transition-colors hover:text-primary"
                  >
                    {link.label}
                  </AppLink>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-semibold tracking-wide text-foreground">
              იურიდიული
            </h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {legalLinks.map((link) => (
                <li key={link.href}>
                  <AppLink
                    href={link.href}
                    className="transition-colors hover:text-primary"
                  >
                    {link.label}
                  </AppLink>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <Separator className="bg-white/5" />

        <div className="flex flex-col items-center justify-between gap-4 pt-6 md:flex-row">
          <p className="text-xs font-medium text-muted-foreground">
            © {new Date().getFullYear()} {APP_BRAND_NAME_LATIN}. ყველა უფლება
            დაცულია.
          </p>
          <div className="flex flex-wrap justify-center gap-5 text-xs font-medium text-muted-foreground md:gap-6">
            {legalLinks.map((link) => (
              <AppLink
                key={`bottom-${link.href}`}
                href={link.href}
                className="transition-colors hover:text-primary"
              >
                {link.label}
              </AppLink>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
