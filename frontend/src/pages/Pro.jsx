import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { CheckCircle, ArrowRight } from "@phosphor-icons/react";

const PLANS = [
  {
    name: "Studio",
    price: "29",
    period: "par mois",
    highlights: [
      "120 séries mensuelles",
      "Formats PNG & JPG haute résolution",
      "Historique illimité",
      "Support prioritaire par email",
    ],
  },
  {
    name: "Agence",
    price: "99",
    period: "par mois",
    featured: true,
    highlights: [
      "600 séries mensuelles",
      "Gestion multi-utilisateurs",
      "Chartes de marque personnalisées",
      "Conseiller dédié",
    ],
  },
  {
    name: "Sur mesure",
    price: "—",
    period: "à la demande",
    highlights: [
      "Volume illimité",
      "Intégration API",
      "SLA et hébergement dédiés",
      "Accompagnement créatif",
    ],
  },
];

export default function Pro() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      <section className="relative bg-anthracite text-white overflow-hidden">
        <div className="grain" />
        <div className="max-w-7xl mx-auto px-6 lg:px-12 py-24 relative">
          <p className="eyebrow text-white/50">Abonnement</p>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl mt-4 max-w-3xl leading-tight">
            Les formules Pro arrivent <span className="text-accentblue italic">très prochainement.</span>
          </h1>
          <p className="mt-6 max-w-xl text-white/60 text-sm leading-relaxed">
            Nous finalisons nos passerelles de paiement Mobile Money (Orange, MTN) et PayPal. Inscrivez-vous en liste d'attente pour être prévenu au lancement.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link to="/inscription" className="btn-primary" data-testid="pro-waitlist-btn">
              Rejoindre la liste
              <ArrowRight size={16} weight="bold" />
            </Link>
            <Link to="/studio" className="bg-white/10 border border-white/20 text-white rounded-md px-6 py-3 text-sm font-medium hover:bg-white/20 transition-colors">
              Tester gratuitement
            </Link>
          </div>
        </div>
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-accentblue/20 rounded-full blur-3xl" />
      </section>

      <section className="max-w-7xl mx-auto px-6 lg:px-12 py-20 w-full">
        <div className="grid md:grid-cols-3 gap-6">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={`card-sharp p-8 flex flex-col transition-transform duration-300 hover:-translate-y-1 ${
                plan.featured ? "border-anthracite border-2 relative" : ""
              }`}
              data-testid={`pro-plan-${plan.name.toLowerCase()}`}
            >
              {plan.featured && (
                <span className="absolute -top-3 left-8 bg-accentblue text-white text-xs px-3 py-1 rounded-full">
                  Recommandé
                </span>
              )}
              <p className="font-display font-bold text-2xl text-anthracite">{plan.name}</p>
              <div className="mt-6 flex items-end gap-2">
                <span className="font-display text-5xl text-anthracite">{plan.price}</span>
                {plan.price !== "—" && <span className="text-mutedink mb-2">€</span>}
              </div>
              <p className="text-xs text-mutedink">{plan.period}</p>

              <ul className="mt-8 space-y-3 text-sm text-anthracite/80">
                {plan.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2">
                    <CheckCircle size={16} weight="duotone" className="text-accentblue mt-0.5" />
                    {h}
                  </li>
                ))}
              </ul>

              <button
                disabled
                className="mt-10 border border-surfaceborder text-mutedink rounded-md px-6 py-3 text-sm font-medium cursor-not-allowed"
                data-testid={`pro-plan-cta-${plan.name.toLowerCase()}`}
              >
                Bientôt disponible
              </button>
            </div>
          ))}
        </div>

        <div className="mt-16 border-t border-surfaceborder pt-10 text-center">
          <p className="text-sm text-mutedink max-w-xl mx-auto">
            En attendant, profitez de trois productions gratuites sur votre compte. Vos rendus restent accessibles même après le lancement des formules payantes.
          </p>
        </div>
      </section>

      <Footer />
    </div>
  );
}
