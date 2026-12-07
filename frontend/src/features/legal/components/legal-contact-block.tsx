import {
  APP_CONTACT_EMAIL,
  APP_CONTACT_PHONE_DISPLAY,
  APP_CONTACT_PHONE_TEL,
  APP_LEGAL_BUSINESS_ID,
  APP_LEGAL_BUSINESS_NAME,
  PRODUCTION_APP_URL,
} from "@/lib/site-config";

export function LegalContactBlock() {
  return (
    <dl className="space-y-3 text-sm leading-relaxed text-muted-foreground">
      <div>
        <dt className="font-semibold text-foreground">ვებგვერდი</dt>
        <dd>
          <a
            href={PRODUCTION_APP_URL}
            className="text-primary hover:underline"
          >
            {PRODUCTION_APP_URL}
          </a>
        </dd>
      </div>
      <div>
        <dt className="font-semibold text-foreground">
          მომსახურების მიმწოდებელი
        </dt>
        <dd>{APP_LEGAL_BUSINESS_NAME}</dd>
      </div>
      <div>
        <dt className="font-semibold text-foreground">საიდენტიფიკაციო კოდი</dt>
        <dd>{APP_LEGAL_BUSINESS_ID}</dd>
      </div>
      <div>
        <dt className="font-semibold text-foreground">ელფოსტა</dt>
        <dd>
          <a
            href={`mailto:${APP_CONTACT_EMAIL}`}
            className="text-primary hover:underline"
          >
            {APP_CONTACT_EMAIL}
          </a>
        </dd>
      </div>
      <div>
        <dt className="font-semibold text-foreground">ტელეფონი</dt>
        <dd>
          <a href={APP_CONTACT_PHONE_TEL} className="text-primary hover:underline">
            {APP_CONTACT_PHONE_DISPLAY}
          </a>
        </dd>
      </div>
    </dl>
  );
}