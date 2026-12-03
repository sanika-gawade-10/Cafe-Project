import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ShieldCheck,
  FileText
} from "lucide-react";

export default function Terms() {
  return (
    <main className="legal-page">
      <header className="legal-topbar">
        <Link to="/" className="legal-brand">
          <span>brew <i>&</i> bloom</span>
          <small>SUPPORT DESK</small>
        </Link>

        <Link to="/register" className="legal-back">
          <ArrowLeft size={15} />
          Back to registration
        </Link>
      </header>

      <article className="legal-document">
        <div className="legal-document-kicker">
          <ShieldCheck size={15} />
          IMPORTANT ACCOUNT & SERVICE INFORMATION
        </div>

        <div className="legal-title-row">
          <div>
            <span className="legal-overline">
              BREW & BLOOM · CUSTOMER SUPPORT
            </span>

            <h1>Terms and Conditions</h1>

            <p className="legal-subtitle">
              Please read these terms carefully before creating
              an account or using our support service.
            </p>
          </div>

          <div className="legal-document-icon">
            <FileText size={27} />
          </div>
        </div>

        <div className="legal-meta">
          <span><b>Document</b> Service Terms</span>
          <span><b>Version</b> 1.0</span>
          <span><b>Last updated</b> 3 December 2026</span>
        </div>

        <div className="legal-notice">
          <b>Important notice</b>
          <p>
            This website is a demonstration customer-support
            environment created for a project. It is not a live
            ordering, payment or production customer-service
            platform. Please do not submit real payment details,
            passwords or sensitive personal information.
          </p>
        </div>

        <section>
          <h2>1. Acceptance of these terms</h2>
          <p>
            By registering for, accessing or using the Brew & Bloom
            support workspace (the “Service”), you confirm that you
            have read, understood and agree to these Terms and
            Conditions. If you do not agree, do not create an account
            or use the Service.
          </p>
        </section>

        <section>
          <h2>2. Purpose and scope of the Service</h2>
          <p>
            The Service provides a demonstration environment for
            submitting support requests, exchanging messages with a
            support representative and reviewing the progress of
            those requests. Features may be changed, suspended or
            removed as the project develops.
          </p>
        </section>

        <section>
          <h2>3. Account registration and security</h2>
          <p>
            You agree to provide accurate registration information
            and keep it reasonably up to date. You are responsible
            for maintaining the confidentiality of your sign-in
            credentials and for activity carried out through your
            account. Do not share your password. If you believe your
            account has been accessed without permission, contact
            the service administrator promptly.
          </p>
        </section>

        <section>
          <h2>4. Support requests and communications</h2>
          <p>
            When submitting a request, provide clear and relevant
            information so the support team can understand the
            issue. You must not use the Service to send unlawful,
            threatening, harassing, abusive, misleading or malicious
            content, or to interfere with another person's use of
            the Service.
          </p>
          <p>
            Messages may be reviewed by authorised support
            administrators for handling, safety, moderation and
            service improvement. Where a message is removed for
            abuse, the system may retain a moderation record
            explaining the reason for that action.
          </p>
        </section>

        <section>
          <h2>5. Information you must not submit</h2>
          <p>
            Do not include passwords, one-time verification codes,
            full payment-card numbers, security codes, bank
            credentials, government identity numbers or other
            highly sensitive information in a support request or
            reply. Share only the minimum information needed to
            describe the issue.
          </p>
        </section>

        <section>
          <h2>6. AI-assisted summaries and priority suggestions</h2>
          <p>
            The Service may use an AI system to review
            customer-visible conversation messages, prepare a
            short summary and suggest a support priority. These
            outputs are automated suggestions and may be
            incomplete, inaccurate or unsuitable for a particular
            situation. They are not a final decision, guarantee
            or substitute for human judgement.
          </p>
          <p>
            Authorised support staff remain responsible for
            reviewing the conversation, deciding how to respond
            and changing the priority where appropriate.
            AI-generated content should be treated as assistance
            only.
          </p>
        </section>

        <section>
          <h2>7. Data handling and privacy</h2>
          <p>
            Account information, support requests and messages
            are stored so that the Service can provide its
            features. Verification codes are time-limited.
            Access to support information is restricted
            according to the account role. As this is a
            demonstration project, it must not be used to store
            real customer secrets or sensitive production data.
          </p>
          <p>
            These Terms are not a complete privacy notice.
            A production service would require a separate,
            detailed privacy notice explaining applicable
            data-protection rights, retention periods, service
            providers and contact details.
          </p>
        </section>

        <section>
          <h2>8. Acceptable use and service protection</h2>
          <p>
            You must not attempt to access another user's account
            or information, bypass access controls, disrupt the
            Service, introduce malware, probe systems without
            permission or misuse any feature. We may restrict
            access where reasonably necessary to protect users,
            data or the Service.
          </p>
        </section>

        <section>
          <h2>9. Availability and changes</h2>
          <p>
            The Service is provided as a project demonstration
            and may be unavailable, interrupted, modified or
            reset without notice. No uptime commitment,
            service-level guarantee or uninterrupted availability
            is promised.
          </p>
        </section>

        <section>
          <h2>10. Disclaimer and limitation</h2>
          <p>
            To the extent permitted by applicable law, the
            Service is provided for demonstration purposes
            without warranties that it will be error-free,
            continuously available or suitable for a particular
            business purpose. Nothing in these Terms excludes
            any rights or protections that cannot lawfully
            be excluded.
          </p>
        </section>

        <section>
          <h2>11. Suspension or termination</h2>
          <p>
            Access may be suspended or ended if these Terms
            are breached, if the Service is misused, or if
            access must be restricted for security or
            operational reasons. You may stop using the
            Service at any time.
          </p>
        </section>

        <section>
          <h2>12. Updates to these terms</h2>
          <p>
            These Terms may be updated as the project changes.
            The “Last updated” date above indicates the latest
            revision. Continued use after an update means
            that you accept the revised Terms, subject to
            applicable law.
          </p>
        </section>

        <section>
          <h2>13. Contact and questions</h2>
          <p>
            For questions about these Terms or a support
            account, contact the Brew & Bloom support
            administrator through the support workspace.
          </p>
        </section>

        <div className="legal-acceptance">
          <ShieldCheck size={18} />
          <p>
            By selecting the agreement checkbox during
            registration, you confirm that you have read
            and agree to these Terms and Conditions.
          </p>
        </div>

        <footer className="legal-footer">
          <span>BREW & BLOOM · SUPPORT DESK</span>

          <Link to="/register">
            Return to registration <ArrowLeft size={14} />
          </Link>
        </footer>
      </article>
    </main>
  );
}