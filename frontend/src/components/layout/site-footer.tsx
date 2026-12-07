import { AppLink } from "@/components/shared/app-link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { APP_BRAND_NAME, APP_BRAND_NAME_LATIN } from "@/lib/site-config";

const platformLinks = [
  { label: "მარშრუტები", href: "/marshrutebi" },
  { label: "ინსტრუქტორები", href: "/instructors" },
  { label: "ვიქტორინები", href: "/quizzes" },
  { label: "რეგისტრაცია", href: "/register" },
  { label: "კონტაქტი", href: "/contact" },
];

const companyLinks = [
  { label: "სარჩევი", href: "/sarchvevi" },
  { label: "ჩვენს შესახებ", href: "/about" },
  { label: "კარიერა", href: "#" },
  { label: "ბლოგი", href: "#" },
  { label: "უსაფრთხოება", href: "#" },
];


const legalLinks = [
  { label: "კონფიდენციალურობა", href: "/privacy" },
  { label: "მომსახურების პირობები", href: "/terms" },
  { label: "გაუქმება და დაბრუნება", href: "/refund" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-white/5 bg-surface-lowest pt-16 pb-8">
      <div className="mx-auto max-w-container px-6">
        <div className="mb-12 grid grid-cols-1 gap-12 md:grid-cols-4">
          <div className="space-y-4">
            <span className="text-xl font-semibold tracking-tight text-primary">
              {APP_BRAND_NAME_LATIN}
            </span>
            <p className="text-base text-muted-foreground">
              {APP_BRAND_NAME} — მართვის გამოცდის მომზადება, საგამოცდო მარშრუტები
              და ავტო ინსტრუქტორების პლატფორმა.
            </p>
          </div>

          <div className="space-y-4">
            <h4 className="text-sm font-medium tracking-wide text-foreground">
              პლატფორმა
            </h4>
            <ul className="space-y-2 text-base text-muted-foreground">
              {platformLinks.map((link) => (
                <li key={link.label}>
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

          <div className="space-y-4">
            <h4 className="text-sm font-medium tracking-wide text-foreground">
              კომპანია
            </h4>
            <ul className="space-y-2 text-base text-muted-foreground">
              {companyLinks.map((link) => (
                <li key={link.label}>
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

          <div className="space-y-4">
            <h4 className="text-sm font-medium tracking-wide text-foreground">
              სიახლეები
            </h4>
            <p className="text-base text-muted-foreground">
              მიიღე განახლებები ახალ მარშრუტებსა და ფუნქციებზე.
            </p>
            <div className="flex gap-1">
              <Input
                type="email"
                placeholder="ელფოსტა"
                className="h-9 flex-1 bg-surface"
              />
              <Button className="h-9 px-4">გაწევრიანება</Button>
            </div>
          </div>
        </div>

        <Separator className="bg-white/5" />

        <div className="flex flex-col items-center justify-between gap-4 pt-8 md:flex-row">
          <p className="text-xs font-semibold text-muted-foreground">
            © {new Date().getFullYear()} {APP_BRAND_NAME_LATIN}. ყველა უფლება
            დაცულია.
          </p>
          <div className="flex flex-wrap justify-center gap-6 text-xs font-semibold text-muted-foreground md:gap-8">
            {legalLinks.map((link) => (
              <AppLink
                key={link.label}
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
